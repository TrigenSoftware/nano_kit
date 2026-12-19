import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import { isFunction } from '../../utils/ast.ts'
import { isComponentFile } from '../../utils/conventions.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const SIGNAL = [
  'agera',
  'kida',
  '@nano_kit/store',
  'nanoviews/store'
]
const PLATFORM_WEB = ['@nano_kit/platform-web']
const FORM = ['@nano_kit/form']
const ROUTER = [
  '@nano_kit/router',
  '@nano_kit/react-router',
  '@nano_kit/preact-router',
  '@nano_kit/svelte-router',
  '@nano_kit/next-router'
]
/**
 * The functions of the kit that create state of their own, with the packages they come from.
 * Derived values, `computed` and `mountable`, are not here: they follow their sources. Neither are `mediaQuery`
 * and `permission`: nothing writes them, so on the server they hold the same fallback for every request.
 */
const CREATORS: Record<string, string[]> = {
  signal: SIGNAL,
  // `hydratable()` of the query only marks a client to be dehydrated
  hydratable: ['@nano_kit/store'],
  cookieStored: PLATFORM_WEB,
  syncedCookieStored: PLATFORM_WEB,
  localStored: PLATFORM_WEB,
  syncedLocalStored: PLATFORM_WEB,
  sessionStored: PLATFORM_WEB,
  syncedSessionStored: PLATFORM_WEB,
  broadcasted: PLATFORM_WEB,
  client: ['@nano_kit/query'],
  intl: ['@nano_kit/intl'],
  field: FORM,
  fieldset: FORM,
  form: FORM,
  browserNavigation: ROUTER,
  virtualNavigation: ROUTER
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow creating signals, clients, intl and forms at the top level of a module, where every request of the server shares them.',
      url: 'https://nano-kit.js.org/lint/ssr/no-module-store'
    },
    schema: []
  },
  create(context) {
    // oxlint hands a single file component to plugins one `<script>` at a time, without its tag,
    // so the code of each instance cannot be told from the code of the module
    if (isComponentFile(context.filename)) {
      return {}
    }

    /**
     * Finds the function of the kit a call creates state with.
     * @param call - A call expression.
     * @returns The name of the function in the kit, or null if the call creates no state.
     */
    const creatorName = (call: any): string | null => {
      const kitImport = kitReference(call.callee, imports)

      return kitImport && Object.hasOwn(CREATORS, kitImport.name) && isFrom(kitImport, CREATORS[kitImport.name])
        ? kitImport.name
        : null
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const name = creatorName(node)

        if (!name) {
          return
        }

        for (let current = node.parent; current; current = current.parent) {
          // A function runs on each call, and the initializer of an instance field for each instance
          if (isFunction(current) || (current.type === 'PropertyDefinition' && !current.static)) {
            return
          }

          // The call around this one creates the state, and it is the one reported
          if (current.type === 'CallExpression' && creatorName(current)) {
            return
          }
        }

        context.report({
          node,
          message: `\`${name}\` at the top level of the module creates state that every request of the server shares: the data of one user leaks into the page of another, and in tests into the next test. Create it in a function that runs for each request, such as a factory \`Name$\`.`
        })
      }
    }
  }
} satisfies Rule
