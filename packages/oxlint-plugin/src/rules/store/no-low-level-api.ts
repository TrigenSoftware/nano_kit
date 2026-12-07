import type {
  KitImport,
  KitImports
} from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  CORE,
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const HOOKS = 'Use `onMount` and return the cleanup from its callback, or `onMountEffect`: they clean up by themselves, and `onMount` delays the unmount, so a quick remount does not restart the work. What has to happen at once as the signal comes into use or goes out of it takes `onStart` or `onStop`.'
const SUBSCRIPTIONS = 'A subscription made by hand has to be removed by hand: use `effect` or `onMountEffect`, which track what they read and clean up by themselves.'
const MOUNTS = '`start` and `exec` are how a test mounts a store: in an app the views that read a store mount it.'
/**
 * The low-level exports of the kit, with what the code of an app uses in their place.
 */
const LOW_LEVEL = new Map<string, string>([
  ['onMounted', HOOKS],
  ['subscribe', SUBSCRIPTIONS],
  ['subscribeAny', SUBSCRIPTIONS],
  ['listen', SUBSCRIPTIONS],
  ['observe', SUBSCRIPTIONS],
  ['start', MOUNTS],
  ['exec', MOUNTS],
  ['readonly', 'A store returns its signals as they are: views only read signals and call actions.'],
  ['getContext', 'Take what a factory needs with `inject()` at its start and keep it in a constant.'],
  ['external', 'Use a `mountable` signal with `onMount` to connect the outside source while the signal is in use.'],
  ['stored', 'Use `localStored`, `sessionStored` or `cookieStored` from `@nano_kit/platform-web`.']
])

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow the low-level exports of the kit, made for adapters, framework bindings and tests, in the code of an app.',
      url: 'https://nano-kit.js.org/lint/store/no-low-level-api'
    },
    schema: []
  },
  create(context) {
    /**
     * Reports a low-level export of the kit.
     * @param node - The import specifier or the member of a namespace import.
     * @param kit - The kit export it refers to.
     */
    const check = (node: any, kit: KitImport | null | undefined) => {
      const instead = kit && isFrom(kit, CORE) ? LOW_LEVEL.get(kit.name) : null

      if (kit && instead) {
        context.report({
          node,
          message: `\`${kit.name}\` is a low-level export of the kit, made for adapters, framework bindings and tests: in the code of an app it does by hand what the kit does for you. ${instead} If this module is an adapter of the app, turn the rule off for it.`
        })
      }
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      ImportSpecifier(node) {
        check(node, imports.names.get(node.local.name))
      },
      MemberExpression(node) {
        // A named import is reported where it is imported, a namespace import where its member is used
        check(node, kitReference(node, imports))
      }
    }
  }
} satisfies Rule
