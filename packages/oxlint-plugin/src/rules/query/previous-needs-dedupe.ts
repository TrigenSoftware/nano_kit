import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  isFunction
} from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const QUERY = ['@nano_kit/query']
/**
 * Where the fetcher and the settings go in a call of a client method. The methods come
 * from a client and are not imported, so they are known by their names.
 */
const ARGUMENTS: Record<string, [fetcher: number, settings: number]> = {
  mutation: [0, 1],
  operation: [2, 3],
  query: [2, 3],
  infinite: [3, 4]
}
/**
 * The methods that drop a call made while a request is in flight.
 */
const DROPPING = new Set(['mutation', 'operation'])

/**
 * Finds the fetcher a node is in: the closest function passed as the fetcher of a client method.
 * @param node - The node.
 * @returns The method and its call, or null outside a fetcher.
 */
function findFetcher(node: any): {
  method: string
  call: any
} | null {
  for (let current = node.parent; current; current = current.parent) {
    const call = current.parent

    if (isFunction(current) && call?.type === 'CallExpression') {
      const method = calleeName(call)

      if (method && Object.hasOwn(ARGUMENTS, method) && call.arguments[ARGUMENTS[method][0]] === current) {
        return {
          method,
          call
        }
      }
    }
  }

  return null
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `dedupe(false)` for a mutation or an operation whose fetcher waits for `previous(ctx)`.',
      url: 'https://nano-kit.js.org/lint/query/previous-needs-dedupe'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells whether the settings turn deduplication off, or are out of sight.
     * @param settings - The settings argument of a method.
     * @returns Whether `dedupe(false)` is there or may be there.
     */
    const mayQueue = (settings: any): boolean => {
      // Settings passed by reference or with a spread are not seen
      if (settings && (settings.type !== 'ArrayExpression' || settings.elements.some((item: any) => item?.type === 'SpreadElement'))) {
        return true
      }

      return settings?.elements.some((item: any) => {
        const dedupe = item?.type === 'CallExpression' ? kitReference(item.callee, imports) : null

        return dedupe?.name === 'dedupe'
          && isFrom(dedupe, QUERY)
          && item.arguments[0]?.type === 'Literal'
          && item.arguments[0].value === false
      }) ?? false
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const previous = kitReference(node.callee, imports)

        if (previous?.name !== 'previous' || !isFrom(previous, QUERY)) {
          return
        }

        const fetcher = findFetcher(node)

        if (!fetcher || !DROPPING.has(fetcher.method) || mayQueue(fetcher.call.arguments[ARGUMENTS[fetcher.method][1]])) {
          return
        }

        context.report({
          node,
          message: `\`previous(ctx)\` in the fetcher of \`${fetcher.method}\` without \`dedupe(false)\`: a call made while another is in flight is dropped before it can wait, and the user's last change is lost. Add \`dedupe(false)\` to the settings of \`${fetcher.method}\` to queue the call.`
        })
      }
    }
  }
} satisfies Rule
