import type { Rule } from '../../utils/rule.ts'
import { isFunction } from '../../utils/ast.ts'
import {
  TOKEN_NAME,
  isJsxFile,
  isRender,
  renderName
} from '../../utils/conventions.ts'

/**
 * The browser state the kit keeps in stores, by the global or the property of a global that holds it,
 * with what to use instead.
 */
const STATE: Record<string, string> = {
  'document.title': '`useTitle()` or `inject(Title$)` of the router to read the title, and `title()` in `Head$` to set it',
  'document.cookie': '`cookieStored` of `@nano_kit/platform-web` on `inject(CookieStore$)`',
  location: '`$location` and the navigation of the router, from `inject(Location$)` and `inject(Navigation$)`',
  localStorage: '`localStored` of `@nano_kit/platform-web`',
  sessionStorage: '`sessionStored` of `@nano_kit/platform-web`',
  'navigator.language': '`Locales$` and `browserLocale` of `@nano_kit/platform-web`',
  'navigator.languages': '`Locales$` and `browserLocale` of `@nano_kit/platform-web`',
  'navigator.userAgent': '`UserAgent$` of `@nano_kit/platform-web`',
  matchMedia: '`mediaQuery` of `@nano_kit/platform-web`',
  innerWidth: '`$innerWidth` of `@nano_kit/platform-web`',
  innerHeight: '`$innerHeight` of `@nano_kit/platform-web`',
  outerWidth: '`$outerWidth` of `@nano_kit/platform-web`',
  outerHeight: '`$outerHeight` of `@nano_kit/platform-web`',
  scrollX: '`$scrollX` of `@nano_kit/platform-web`',
  scrollY: '`$scrollY` of `@nano_kit/platform-web`',
  screenLeft: '`$screenLeft` of `@nano_kit/platform-web`',
  screenTop: '`$screenTop` of `@nano_kit/platform-web`',
  devicePixelRatio: '`$devicePixelRatio` of `@nano_kit/platform-web`',
  'navigator.onLine': '`$networkOnline` of `@nano_kit/platform-web`',
  'document.visibilityState': '`$pageVisible` of `@nano_kit/platform-web`',
  'document.hidden': '`$pageVisible` of `@nano_kit/platform-web`',
  'document.fullscreenElement': '`$fullscreen` of `@nano_kit/platform-web`',
  'screen.orientation': '`$screenOrientation` of `@nano_kit/platform-web`',
  'navigator.geolocation': '`$geolocation` of `@nano_kit/platform-web`',
  'navigator.permissions': '`permission` of `@nano_kit/platform-web`',
  BroadcastChannel: '`broadcasted` of `@nano_kit/platform-web`'
}
/**
 * The globals that hold browser state in their properties.
 */
const HOLDERS = new Set([
  'document',
  'navigator',
  'screen'
])

/**
 * Tells whether a node is the object of a member expression with a written property name, as in `node.name`.
 * @param node - The node.
 * @returns Whether a property is read from it by name.
 */
function hasProperty(node: any): boolean {
  const { parent } = node

  return parent.type === 'MemberExpression' && parent.object === node && !parent.computed
}

/**
 * Finds the browser state a reference to a global reaches: `localStorage` or `window.localStorage`,
 * `document.title` or `window.document.title`.
 * @param identifier - The identifier of the reference.
 * @returns The key of the state and the node that reaches it, or null.
 */
function reachedState(identifier: any): {
  key: string
  node: any
} | null {
  let node = identifier
  let key = identifier.name

  // `window.localStorage` is the same global as `localStorage`
  if (key === 'window' && hasProperty(node)) {
    node = node.parent
    key = node.property.name
  }

  if (HOLDERS.has(key) && hasProperty(node)) {
    node = node.parent
    key = `${key}.${node.property.name}`
  }

  return Object.hasOwn(STATE, key)
    ? {
      key,
      node
    }
    : null
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow browser globals such as `localStorage` or `matchMedia` where code runs on the server or must be reactive, in place of the stores of the kit for them.',
      url: 'https://nano-kit.js.org/lint/ssr/no-raw-browser-state'
    },
    schema: []
  },
  create(context) {
    const jsx = isJsxFile(context.filename)
    /**
     * Describes where code runs on the server or must be reactive: at the top level of the module,
     * anywhere in a factory `Name$`, or right in the body of a component or a hook.
     * @param node - The node of the code.
     * @returns The place, to be named in a message, or null for code that runs only in the browser.
     */
    const placeOf = (node: any): string | null => {
      const functions: any[] = []

      for (let current = node.parent; current; current = current.parent) {
        // A class is a service, made to hold the APIs of the platform
        if (current.type === 'ClassBody') {
          return null
        }

        if (isFunction(current)) {
          functions.push(current)
        }
      }

      if (!functions.length) {
        return 'at the top level of the module'
      }

      const outermost = functions[functions.length - 1]
      const name = renderName(outermost)

      // The server runs a factory and mounts the stores it waits for, so all of it runs there: `computed`, effects, actions
      if (name && TOKEN_NAME.test(name)) {
        return `in the factory \`${name}\``
      }

      // Handlers and effects nested in a render run only in the browser
      if (functions.length === 1 && isRender(outermost, jsx)) {
        return name ? `in the body of \`${name}\`` : 'in the body of a `component$`'
      }

      return null
    }

    return {
      Program() {
        const { globalScope } = context.sourceCode.scopeManager
        // A name declared nowhere in the file is a global: one of the configured globals resolves
        // to a variable without a definition, any other to nothing
        const references = [
          ...globalScope.through,
          ...globalScope.variables.flatMap((variable: any) => (variable.defs.length ? [] : variable.references))
        ]

        for (const reference of references) {
          // A type, such as `BroadcastChannel` in an annotation, reads nothing
          const state = reference.isValueReference ? reachedState(reference.identifier) : null

          if (!state) {
            continue
          }

          const { key, node } = state

          // A write of the title fights the head of the router wherever it stands
          if (key === 'document.title' && node.parent.type === 'AssignmentExpression' && node.parent.left === node) {
            context.report({
              node,
              message: 'A write of `document.title` fights the router for the title: `syncHead` sets the title from `Head$` and overwrites this one, and `useTitle()`, `Title$` and the announcer of navigation never see it. Set the title with `title()` in `Head$` of the router.'
            })
            continue
          }

          const place = placeOf(node)

          if (place) {
            context.report({
              node,
              message: `\`${key}\` ${place} runs on the server, which has no browser, and is not reactive, so it never follows changes. The stores of the kit are reactive, hold a fallback on the server and are replaced in tests: use ${STATE[key]}.`
            })
          }
        }
      }
    }
  }
} satisfies Rule
