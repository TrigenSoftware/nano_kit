import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  firstAwait,
  isFunction,
  walk
} from '../../utils/ast.ts'
import { SIGNAL_NAME } from '../../utils/conventions.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * The methods of a promise whose callbacks run after it settles.
 */
const SETTLED = new Set<string | null>([
  'then',
  'catch',
  'finally'
])

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reading a signal in the callback of `resolved` after an `await` or in `.then()`, where the read is not tracked.',
      url: 'https://nano-kit.js.org/lint/store/resolved-reads-before-await'
    },
    schema: []
  },
  create(context) {
    /**
     * Finds from where the reads of a function inside the callback of `resolved` run suspended.
     * @param fn - The inner function.
     * @param after - Where the function around it suspends: an offset in the file, `-Infinity` if it runs suspended as a whole.
     * @param cause - What suspends the function around it.
     * @returns Where and why the inner function runs suspended, or null for a deliberate snapshot in `untracked`.
     */
    const suspension = (fn: any, after: number, cause: string): [after: number, cause: string] | null => {
      const call = fn.parent
      const callback = call.type === 'CallExpression' && call.arguments.includes(fn)

      if (callback && kitReference(call.callee, imports)?.name === 'untracked') {
        return null
      }

      // A callback of a promise runs once the promise settles
      if (callback && call.callee.type === 'MemberExpression' && SETTLED.has(calleeName(call))) {
        return [-Infinity, `.${calleeName(call)}()`]
      }

      // Declared after the suspension, the function runs after it too
      if (fn.range[0] >= after) {
        return [-Infinity, cause]
      }

      // Declared before, it runs as its own code says
      return [firstAwait(fn), 'await']
    }
    /**
     * Reports the reads of signals that a function makes after it suspends.
     * Nested functions are checked by where they are and how they are called.
     * @param fn - The callback of `resolved` or a function inside it.
     * @param after - Where the function suspends: an offset in the file, `-Infinity` if it runs suspended as a whole.
     * @param cause - What suspends it: `await`, or the method of a promise it is a callback of.
     */
    const check = (fn: any, after: number, cause: string) => {
      walk(fn.body, (node) => {
        if (isFunction(node)) {
          const inner = suspension(node, after, cause)

          if (inner) {
            check(node, ...inner)
          }

          return false
        }

        const name = node.type === 'CallExpression' && !node.arguments.length ? calleeName(node) : null

        // A read inside the expression under `await` runs before the suspension, so the end of the read is what counts
        if (!name || !SIGNAL_NAME.test(name) || node.range[1] <= after) {
          return
        }

        context.report({
          node,
          message: cause === 'await'
            ? `\`${name}()\` is read after an \`await\` inside \`resolved\`: only the signals read before the first \`await\` are tracked, so a change of \`${name}\` loads nothing. Read it into a \`const\` before the first \`await\`.`
            : `\`${name}()\` is read in \`${cause}\` inside \`resolved\`: the callback runs after the promise settles, when reads are no longer tracked, so a change of \`${name}\` loads nothing. Read it before the request, or derive the value from the result in a \`computed\`.`
        })
      })
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const [source] = node.arguments

        // A callback passed by name is not followed
        if (kitReference(node.callee, imports)?.name === 'resolved' && isFunction(source)) {
          check(source, firstAwait(source), 'await')
        }
      }
    }
  }
} satisfies Rule
