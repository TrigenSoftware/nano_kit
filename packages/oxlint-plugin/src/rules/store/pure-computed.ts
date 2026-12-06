import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  findVariable,
  isFunction
} from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const FORM = ['@nano_kit/form']
const STORE = ['@nano_kit/store']
/**
 * Kit functions whose names are common or taken by another package of the kit too, by the packages they come from.
 */
const PACKAGES = new Map<string, string[]>([
  ['field', FORM],
  ['fieldset', FORM],
  ['form', FORM],
  ['values', FORM],
  ['changes', FORM],
  ['dirty', FORM],
  ['valid', FORM],
  ['passed', FORM],
  ['invalid', FORM],
  ['errors', FORM],
  ['failures', FORM],
  // The `hydratable()` of the query package is a setting of a client and takes no signal
  ['hydratable', STORE]
])
/**
 * Kit functions that make a writable signal.
 */
const WRITABLE = new Set<string | null>([
  'signal',
  'field',
  'stored',
  'syncedStored',
  'localStored',
  'syncedLocalStored',
  'sessionStored',
  'syncedSessionStored',
  'cookieStored',
  'syncedCookieStored'
])
/**
 * Kit functions that make reads of a form: each call is a new computed over the fields.
 */
const FORM_READS = new Set([
  'values',
  'changes',
  'dirty',
  'valid',
  'passed',
  'invalid',
  'errors',
  'failures'
])
/**
 * Kit functions that make a reactive node: a signal, a computed, an effect, a mode of a signal and the parts and reads of a form.
 */
const CREATORS = new Set([
  ...WRITABLE,
  ...FORM_READS,
  'computed',
  'effect',
  'deferEffect',
  'effectScope',
  'onMount',
  'onMountEffect',
  'onMountEffectScope',
  'mountable',
  'hydratable',
  'fieldset',
  'form'
])
/**
 * Kit functions that call their callbacks after the computation.
 * `effect$` of nanoviews is the kit's `deferEffect`.
 */
const DEFERRING = new Set<string | null>([
  'action',
  'effect',
  'deferEffect',
  'onMount',
  'onMountEffect',
  'onMountEffectScope',
  'subscribe',
  'listen',
  'observe'
])
/**
 * Timers, promises and event targets, which call their callbacks after the computation.
 */
const DEFERRING_CALLS = new Set<string | null>([
  'setTimeout',
  'setInterval',
  'queueMicrotask',
  'requestAnimationFrame',
  'then',
  'catch',
  'finally',
  'addEventListener'
])

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow writing signals and creating signals, computeds, effects and reads of a form in the callback of `computed()`.',
      url: 'https://nano-kit.js.org/lint/store/pure-computed'
    },
    schema: []
  },
  create(context) {
    /**
     * Finds the kit function a callee refers to, if it comes from the package of that name.
     * @param callee - The callee of a call.
     * @returns The name of the kit function, or null.
     */
    const kitFunction = (callee: any): string | null => {
      const kit = kitReference(callee, imports)
      const packages = kit && PACKAGES.get(kit.name)

      return kit && (!packages || isFrom(kit, packages)) ? kit.name : null
    }
    /**
     * Finds the call of `computed()` whose callback a node runs in: the callback itself and the functions
     * it passes to other calls, like the callback of `.map()`, but not callbacks that run after the computation,
     * and not functions it only creates, like a handler in the value it computes.
     * @param node - The node.
     * @returns The call of `computed()`, or null outside of its computation.
     */
    const computedAround = (node: any): any => {
      for (let current = node.parent; current; current = current.parent) {
        if (isFunction(current)) {
          const call = current.parent

          if (call.type !== 'CallExpression' || !call.arguments.includes(current)) {
            return null
          }

          const kit = kitFunction(call.callee)

          if (kit === 'computed' && call.arguments[0] === current) {
            return call
          }

          if (DEFERRING.has(kit) || DEFERRING_CALLS.has(calleeName(call))) {
            return null
          }
        }
      }

      return null
    }
    /**
     * Tells whether an expression makes a writable signal: a call of a writable factory of the kit,
     * maybe marked with `mountable()` or `hydratable()`.
     * @param init - The expression.
     * @returns Whether it makes a writable signal.
     */
    const makesWritable = (init: any): boolean => {
      let current = init

      while (current?.type === 'CallExpression') {
        const kit = kitFunction(current.callee)

        if (kit === 'mountable') {
          current = current.arguments[0]
        } else if (kit === 'hydratable') {
          current = current.arguments[1]
        } else {
          return WRITABLE.has(kit)
        }
      }

      return false
    }
    /**
     * Tells whether a callee is a writable signal declared in this file. The kind of a signal
     * from elsewhere, as from `inject()` or another module, is not known without types.
     * @param callee - The callee of a call.
     * @returns Whether it is a writable signal of this file.
     */
    const isLocalWritable = (callee: any): boolean => {
      if (callee.type !== 'Identifier') {
        return false
      }

      const definition = findVariable(context.sourceCode.getScope(callee), callee.name)?.defs[0]

      return definition?.type === 'Variable'
        && definition.node.id.type === 'Identifier'
        && makesWritable(definition.node.init)
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const kit = kitFunction(node.callee)
        const creates = kit !== null && CREATORS.has(kit)

        // A write is a call with an argument
        if (!creates && (node.callee.type !== 'Identifier' || node.arguments.length === 0)) {
          return
        }

        const computed = computedAround(node)

        if (!computed) {
          return
        }

        const name = context.sourceCode.getText(node.callee)
        const where = `the callback of \`${context.sourceCode.getText(computed.callee)}()\``

        if (creates) {
          context.report({
            node,
            message: FORM_READS.has(kit)
              ? `\`${name}()\` in ${where} makes a new read of the form on every recompute. Create it once next to the fields, as \`const $${kit} = ${kit}(fields)\`, and read that signal in the callback.`
              : `\`${name}()\` in ${where} makes a new one on every recompute, and a computed recomputes any number of times. Create it once, next to the computed.`
          })
        } else if (isLocalWritable(node.callee)) {
          context.report({
            node,
            message: `\`${name}(…)\` writes a signal in ${where}: the write runs on every recompute, and a computed recomputes any number of times, whenever it is read after a change. Write signals in an \`action()\` or an effect, and keep the callback of a computed a pure function of what it reads.`
          })
        }
      }
    }
  }
} satisfies Rule
