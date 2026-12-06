import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  isFunction,
  walk
} from '../../utils/ast.ts'
import { SIGNAL_NAME } from '../../utils/conventions.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const QUERY = ['@nano_kit/query']
/**
 * The methods of a client that change the cache. A client's methods are not imported, so they are known by their names.
 */
const CACHE_CHANGES = new Set(['revalidate', 'invalidate'])
/**
 * The functions `entities()` takes, by their positions: what each one is and when it runs, and how to do without
 * a read or a write in it.
 */
const FUNCTIONS = [
  {
    what: 'the mapper of `entities()`, which runs on every write of the query\'s data and inside its computed on every read',
    fix: 'Keep the mapper to the fetched data and `capture`.'
  },
  {
    what: 'the id function of `entities()`, which runs inside the computed of the query\'s data until the query has data of its own',
    fix: 'Take the id from the params the function gets.'
  }
]

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reads of signals and of the cache, writes, changes of the cache and `inject` in the mapper and the id function of `entities()`.',
      url: 'https://nano-kit.js.org/lint/query/pure-entities'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells what goes wrong with a call in a function of `entities()`: a call of a signal, as a read, a write
     * or `$data(key)`, `$get`, `revalidate`, `invalidate` or `inject`.
     * @param call - A call expression.
     * @param fn - The function of `entities()` the call is in.
     * @returns The problem and its fix, or null if the call is fine there.
     */
    const findProblem = (call: any, fn: typeof FUNCTIONS[number]): string | null => {
      const kitName = kitReference(call.callee, imports)?.name
      const name = calleeName(call)

      if (kitName === 'inject') {
        return 'there is no injection context there, so `inject` throws. Take the dependency in a constant at the start of the factory.'
      }

      if (kitName === '$get' || (name !== null && (SIGNAL_NAME.test(name) || CACHE_CHANGES.has(name)))) {
        return `a read there makes the query's data follow another signal or cache entry, and a write or a change of the cache is repeated on each read. ${fn.fix}`
      }

      return null
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const entities = kitReference(node.callee, imports)

        if (entities?.name !== 'entities' || !isFrom(entities, QUERY)) {
          return
        }

        for (const [index, fn] of FUNCTIONS.entries()) {
          const argument = node.arguments[index]

          if (!isFunction(argument)) {
            continue
          }

          // Nested functions count: a callback of `.map()` runs while the mapper runs
          walk(argument.body, (inner) => {
            const problem = inner.type === 'CallExpression' ? findProblem(inner, fn) : null

            if (problem) {
              context.report({
                node: inner,
                message: `\`${context.sourceCode.getText(inner.callee)}(${inner.arguments.length > 0 ? '…' : ''})\` is called in ${fn.what}: ${problem}`
              })
            }
          })
        }
      }
    }
  }
} satisfies Rule
