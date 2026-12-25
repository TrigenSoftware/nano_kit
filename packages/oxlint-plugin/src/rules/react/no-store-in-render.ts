import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  enclosingFunction
} from '../../utils/ast.ts'
import {
  COMPONENT_NAME,
  HOOK_NAME,
  SIGNAL_NAME,
  isJsxFile,
  isReactModule
} from '../../utils/conventions.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

/**
 * The functions of the kit that make something new on every call: a store with its own state,
 * a store derived from others, or an effect.
 */
const CREATES: Record<string, 'state' | 'derived' | 'effect'> = {
  signal: 'state',
  mountable: 'state',
  hydratable: 'state',
  record: 'state',
  deepRecord: 'state',
  paced: 'state',
  interval: 'state',
  // Computeds with a memory of their own, which starts over as the state of a signal does
  latest: 'state',
  previous: 'state',
  external: 'state',
  stored: 'state',
  resolved: 'state',
  localStored: 'state',
  sessionStored: 'state',
  cookieStored: 'state',
  syncedLocalStored: 'state',
  syncedSessionStored: 'state',
  syncedCookieStored: 'state',
  mediaQuery: 'state',
  fileUrl: 'state',
  broadcasted: 'state',
  permission: 'state',
  field: 'state',
  fieldset: 'state',
  form: 'state',
  client: 'state',
  intl: 'state',
  browserNavigation: 'state',
  virtualNavigation: 'state',
  computed: 'derived',
  selector: 'derived',
  // Each read of a form makes a computed
  values: 'derived',
  changes: 'derived',
  dirty: 'derived',
  valid: 'derived',
  passed: 'derived',
  invalid: 'derived',
  errors: 'derived',
  failures: 'derived',
  effect: 'effect',
  deferEffect: 'effect',
  effectScope: 'effect',
  onMount: 'effect',
  onMountEffect: 'effect',
  onMountEffectScope: 'effect',
  subscribe: 'effect',
  subscribeAny: 'effect',
  listen: 'effect',
  observe: 'effect'
}
/**
 * The names in `CREATES` that another package of the kit exports for a function that makes nothing,
 * with the packages they make something in: `previous(ctx)` and `hydratable()` of the query do not.
 */
const CREATES_ONLY_FROM: Record<string, string[]> = {
  previous: ['@nano_kit/store'],
  hydratable: ['@nano_kit/store']
}
/**
 * What a call that makes something breaks in the body of a component or a hook, and the fix.
 */
const CREATION_PROBLEMS = {
  state: 'creates a new store on every render, which starts over each time. Create it in a store and take it with `useInject`',
  derived: 'creates a new store and a new subscription on every render. Derive it in a store, or read a value that depends on props with `useSignal(() => …)`',
  effect: 'starts a new effect on every render, and none of them is ever stopped. Move it to a store'
}
/**
 * The server exports of the adapters, with the package of each. A module that imports one and is not
 * marked `'use client'` renders on the server: once and with no hooks, so a read of a signal is the way to get its value there.
 */
const SERVER_EXPORTS: Record<string, string> = {
  Dehydration: '@nano_kit/react',
  StaticDehydration: '@nano_kit/react',
  FlightDetector: '@nano_kit/react',
  dehydrate: '@nano_kit/react',
  getDehydrationContext: '@nano_kit/react',
  setDehydrationContext: '@nano_kit/react',
  getServerContext: '@nano_kit/react',
  NextNavigation: '@nano_kit/next-router',
  nextServerNavigation: '@nano_kit/next-router'
}
/**
 * Functions that wrap a component and leave its name to the variable: `const Row = memo(() => …)`.
 */
const WRAPPERS = new Set<string | null>(['memo', 'forwardRef'])

/**
 * Finds what a function is known by: its own name, or the name of the variable it is assigned to,
 * directly or wrapped in `memo(…)` or `forwardRef(…)`.
 * @param fn - A function.
 * @returns The name, or null, and whether the function is declared
 * at the top level of the module rather than inside another function.
 */
function describeFunction(fn: any): {
  name: string | null
  top: boolean
} {
  let outer = fn

  while (
    outer.parent?.type === 'CallExpression'
    && outer.parent.arguments[0] === outer
    && WRAPPERS.has(calleeName(outer.parent))
  ) {
    outer = outer.parent
  }

  const variable = outer.parent?.type === 'VariableDeclarator' && outer.parent.id.type === 'Identifier'
    ? outer.parent.id.name
    : null

  return {
    name: fn.id?.name ?? variable,
    top: !enclosingFunction(outer)
  }
}

/**
 * Tells whether a module imports a server export of an adapter.
 * @param imports - The kit imports of the module.
 * @returns Whether it imports one.
 */
function importsServerExport(imports: KitImports): boolean {
  for (const kitImport of imports.names.values()) {
    if (Object.hasOwn(SERVER_EXPORTS, kitImport.name) && isFrom(kitImport, [SERVER_EXPORTS[kitImport.name]])) {
      return true
    }
  }

  return false
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow creating, writing and reading signals in the body of a React or Preact component or hook.',
      url: 'https://nano-kit.js.org/lint/react/no-store-in-render'
    },
    schema: []
  },
  create(context) {
    const jsx = isJsxFile(context.filename)
    /**
     * Names of the selectors the file declares, which take a key to read.
     */
    const selectors = new Set<string>()
    /**
     * Tells what a function renders as: a component, a hook, or neither. Server components are neither:
     * an `async` one, and every one in a module that renders on the server.
     * @param fn - A function.
     * @returns The component or the hook as messages name it, or null.
     */
    const ownerOf = (fn: any): string | null => {
      if (server || fn.async) {
        return null
      }

      const { name, top } = describeFunction(fn)

      if (!name || !top) {
        return null
      }

      if (jsx && COMPONENT_NAME.test(name)) {
        return `the component \`${name}\``
      }

      if (react && HOOK_NAME.test(name)) {
        return `the hook \`${name}\``
      }

      return null
    }
    let imports: KitImports
    let react = false
    let server = false

    return {
      Program(program) {
        imports = collectKitImports(program, context)
        react = isReactModule(program, context.filename)
        server = !program.body.some((statement: any) => statement.directive === 'use client') && importsServerExport(imports)
      },
      VariableDeclarator(node) {
        if (
          node.id.type === 'Identifier'
          && node.init?.type === 'CallExpression'
          && kitReference(node.init.callee, imports)?.name === 'selector'
        ) {
          selectors.add(node.id.name)
        }
      },
      CallExpression(node) {
        const fn = enclosingFunction(node)
        const owner = fn && ownerOf(fn)

        if (!owner) {
          return
        }

        const kitImport = kitReference(node.callee, imports)
        const kitFunction = kitImport?.name
        const callee = context.sourceCode.getText(node.callee)

        if (
          kitFunction
          && Object.hasOwn(CREATES, kitFunction)
          && (!CREATES_ONLY_FROM[kitFunction] || isFrom(kitImport, CREATES_ONLY_FROM[kitFunction]))
        ) {
          context.report({
            node,
            message: `\`${callee}()\` in the body of ${owner} ${CREATION_PROBLEMS[CREATES[kitFunction]]}.`
          })

          return
        }

        const name = kitFunction === '$get' ? kitFunction : calleeName(node)

        if (!name || !SIGNAL_NAME.test(name)) {
          return
        }

        // A call of a signal without arguments reads it and with them writes it, but a selector and `$get` read by their arguments
        if (!node.arguments.length) {
          context.report({
            node,
            message: `\`${callee}()\` in the body of ${owner} reads the signal without subscribing to it, so the value on screen does not update. Read it with \`useSignal(${callee})\`.`
          })
        } else if (kitFunction === '$get' || selectors.has(name)) {
          context.report({
            node,
            message: `\`${callee}(…)\` in the body of ${owner} reads ${kitFunction === '$get' ? 'a signal' : 'the selector by key'} without subscribing to it, so the value on screen does not update. Read it with \`useSignal(() => ${callee}(…))\`.`
          })
        } else {
          context.report({
            node,
            message: `\`${callee}(…)\` in the body of ${owner} writes the signal during render, which causes another render or a loop. Write it in an event handler or in an action of a store. If \`${callee}\` is a selector, the call reads it by key without subscribing: read it with \`useSignal(() => ${callee}(…))\`.`
          })
        }
      }
    }
  }
} satisfies Rule
