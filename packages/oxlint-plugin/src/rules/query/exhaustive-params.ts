import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  enclosingFunction,
  walk
} from '../../utils/ast.ts'
import { SIGNAL_NAME } from '../../utils/conventions.ts'

/**
 * The functions each method that fetches by a cache key gets right after its params, in their order.
 * `infinite` calls `next` in the same request as its fetcher, once a page has loaded, to make the cursor of the next page.
 * The methods come from a client and are not imported, so they are known by their names.
 */
const FUNCTIONS: Record<string, string[]> = {
  query: ['fetcher'],
  operation: ['fetcher'],
  infinite: ['next', 'fetcher']
}

/**
 * Finds the method a function is given to as one of the functions it runs for its params.
 * @param fn - A function.
 * @returns The method, the role of the function, which is `fetcher` or `next`,
 * and the params argument, or null if the function is not one of them.
 */
function findMethod(fn: any): {
  method: string
  role: string
  params: any
} | null {
  const call = fn.parent

  if (call?.type !== 'CallExpression') {
    return null
  }

  const method = calleeName(call)

  if (!method || !Object.hasOwn(FUNCTIONS, method)) {
    return null
  }

  const [, params, ...functions] = call.arguments
  const index = functions.indexOf(fn)
  const role = index !== -1 ? FUNCTIONS[method][index] : null

  return role
    ? {
      method,
      role,
      params
    }
    : null
}

/**
 * Tells whether params mention a name, as `[$page, required($id)]` mentions `$page` and `$id`.
 * @param params - The params.
 * @param name - The name.
 * @returns Whether the name is in the params.
 */
function mentions(params: any, name: string): boolean {
  let found = false

  walk(params, (node) => {
    if (node.type === 'Identifier' && node.name === name) {
      found = true
    }
  })

  return found
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reading a signal in the fetcher of `query`, `infinite` or `operation` past the params that make its cache key.',
      url: 'https://nano-kit.js.org/lint/query/exhaustive-params'
    },
    schema: []
  },
  create(context) {
    /**
     * Finds the params a params argument stands for: the argument itself, or the value of a `const` of the file it names.
     * @param params - The params argument.
     * @returns The params.
     */
    const resolveParams = (params: any): any => {
      const variable = params.type === 'Identifier'
        ? context.sourceCode.getScope(params).references.find((reference: any) => reference.identifier === params)?.resolved
        : null
      const declarator = variable?.defs[0]?.node

      return declarator?.type === 'VariableDeclarator' && declarator.parent.kind === 'const' && declarator.init
        ? declarator.init
        : params
    }

    return {
      CallExpression(node) {
        const name = calleeName(node)

        // A signal is read by a call without arguments
        if (!name || !SIGNAL_NAME.test(name) || node.arguments.length > 0) {
          return
        }

        // Only the function's own code: a nested callback, like the one of `onError(ctx, …)`, runs later
        // and may check the current state on purpose
        const fn = enclosingFunction(node)
        const found = fn && findMethod(fn)

        if (!found) {
          return
        }

        const signal = context.sourceCode.getText(node.callee)
        const where = found.role === 'next'
          ? `\`next\` of \`${found.method}\``
          : `the fetcher of \`${found.method}\``
        // `next` gets the last page alone, so what it needs of the params comes with the page
        const fix = found.role === 'next'
          ? 'make the cursor from the page alone: the fetcher gets the value as an argument and can put what `next` needs into the page'
          : 'take the value from the arguments of the fetcher'

        context.report({
          node,
          message: mentions(resolveParams(found.params), name)
            ? `\`${signal}()\` is read in ${where}, though \`${signal}\` is in its params: after an \`await\` the signal may have moved on from the cache key, and the data of one value lands under the key of another. Instead, ${fix}.`
            : `\`${signal}()\` is read in ${where} but is not in its params: the cache key does not follow it, so a new value neither refetches nor gets a cache entry of its own. Add \`${signal}\` to the params and ${fix}.`
        })
      }
    }
  }
} satisfies Rule
