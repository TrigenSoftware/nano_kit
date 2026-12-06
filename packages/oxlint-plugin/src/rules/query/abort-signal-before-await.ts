import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  enclosingFunction,
  firstAwait,
  isFunction,
  walk
} from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

/**
 * When the own code of a function runs, as to the moment `abortable()` looks for the controller of the call:
 * the fetcher's first suspension.
 */
interface Timing {
  /**
   * The offset in the file from which the code runs after that moment:
   * `Infinity` if it never does, `-Infinity` if it always does.
   */
  bound: number
  /**
   * The method of a promise whose callback the code is in, or null if only
   * an `await` makes it late.
   */
  later: string | null
  /**
   * Whether the call has taken its signal before that moment.
   */
  taken: boolean
}

const QUERY = ['@nano_kit/query']
/**
 * The methods of a promise whose callbacks run once the function that set them has returned.
 */
const LATER = new Set(['then', 'catch', 'finally'])
/**
 * The timing of the code of a module, which runs before any call.
 */
const MODULE: Timing = {
  bound: Infinity,
  later: null,
  taken: false
}

/**
 * Finds the method of a promise a function is a callback of, as `then` in `token().then(t => …)`.
 * @param fn - A function.
 * @returns The method, or null if the function is not such a callback.
 */
function promiseMethod(fn: any): string | null {
  const call = fn.parent
  const method = call?.type === 'CallExpression'
    && call.callee.type === 'MemberExpression'
    && call.arguments.includes(fn)
    ? calleeName(call)
    : null

  return method && LATER.has(method) ? method : null
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `abortSignal(ctx)` to be taken before the first `await` of its function, while `abortable()` can still tie it to the call.',
      url: 'https://nano-kit.js.org/lint/query/abort-signal-before-await'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells whether a node is a call of `abortSignal`.
     * @param node - A node.
     * @returns Whether it takes the signal.
     */
    const isTake = (node: any): boolean => {
      const abortSignal = node.type === 'CallExpression' ? kitReference(node.callee, imports) : null

      return abortSignal?.name === 'abortSignal' && isFrom(abortSignal, QUERY)
    }
    /**
     * Tells whether the own code of a function, not the functions in it, takes the signal before an offset.
     * @param fn - A function.
     * @param offset - The offset in the file.
     * @returns Whether the signal is taken before it.
     */
    const takesBefore = (fn: any, offset: number): boolean => {
      let found = false

      walk(fn, (node) => {
        if (found || (node !== fn && isFunction(node))) {
          return false
        }

        if (isTake(node) && node.range[1] <= offset) {
          found = true
        }
      })

      return found
    }
    /**
     * Tells when the own code of a function runs. Code after the first `await` of a function runs after the moment,
     * and so does a callback of `.then()` and a function made after that `await`. Any other function is judged
     * by its own first `await`.
     * @param fn - A function.
     * @returns When the code of the function runs.
     */
    const timing = (fn: any): Timing => {
      const outer = enclosingFunction(fn)
      const parent = outer ? timing(outer) : MODULE
      const later = promiseMethod(fn)
      let own: Omit<Timing, 'taken'>

      if (later) {
        own = {
          bound: -Infinity,
          later
        }
      } else if (fn.range[0] >= parent.bound) {
        // Made after the moment, the function runs after it too
        own = parent
      } else {
        own = {
          bound: firstAwait(fn),
          later: null
        }
      }

      return {
        ...own,
        // A signal taken before the moment is the call's, so taking it again later is fine
        taken: parent.taken || takesBefore(fn, own.bound)
      }
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const fn = isTake(node) ? enclosingFunction(node) : null
        const when = fn && timing(fn)

        if (!when || when.taken || node.range[1] <= when.bound) {
          return
        }

        const take = context.sourceCode.getText(node)

        context.report({
          node,
          message: when.later
            ? `\`${take}\` is taken in a callback of \`.${when.later}()\`, which runs once the fetcher has returned. By then \`abortable()\` has looked for the controller of the call and found none, so \`abort()\` of the call cancels nothing, and a request cut off by \`abortPrevious()\` reaches \`onEveryError\` as an \`AbortError\`. Take the signal before the promise chain and pass it on.`
            : `\`${take}\` is taken after an \`await\`. By then \`abortable()\` has looked for the controller of the call and found none, so \`abort()\` of the call cancels nothing, and a request cut off by \`abortPrevious()\` reaches \`onEveryError\` as an \`AbortError\`. Take the signal before the first \`await\` and pass it on.`
        })
      }
    }
  }
} satisfies Rule
