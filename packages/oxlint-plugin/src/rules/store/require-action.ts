import type { Rule } from '../../utils/rule.ts'
import {
  enclosingFunction,
  functionName,
  isFunction
} from '../../utils/ast.ts'
import { TOKEN_NAME } from '../../utils/conventions.ts'

/**
 * Factories of the router that return the stores, the head and the status code of a page: what they return is not a store.
 */
const NOT_STORES = new Set(['Stores$', 'Head$', 'StatusCode$'])

/**
 * Collects the functions a factory declares in its own body: a variable that holds a function literal,
 * or a function declaration.
 * @param factory - The factory function.
 * @returns The names of the functions.
 */
function declaredFunctions(factory: any): Set<string> {
  const names = new Set<string>()

  for (const statement of factory.body.body) {
    if (statement.type === 'FunctionDeclaration') {
      names.add(statement.id.name)
    } else if (statement.type === 'VariableDeclaration') {
      for (const { id, init } of statement.declarations) {
        if (id.type === 'Identifier' && isFunction(init)) {
          names.add(id.name)
        }
      }
    }
  }

  return names
}

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require a store to wrap the functions it returns in `action()`.',
      url: 'https://nano-kit.js.org/lint/store/require-action'
    },
    schema: []
  },
  create(context) {
    return {
      ReturnStatement(node) {
        const factory = enclosingFunction(node)
        const name = factory && functionName(factory)

        if (!name || !TOKEN_NAME.test(name) || NOT_STORES.has(name) || node.argument?.type !== 'ObjectExpression') {
          return
        }

        const functions = declaredFunctions(factory)

        for (const property of node.argument.properties) {
          // Only a reference to a function of the factory: a function written right in the object, as services do, is left alone
          const local = property.type === 'Property' && property.value.type === 'Identifier' ? property.value.name : null

          if (local && !local.startsWith('$') && functions.has(local)) {
            context.report({
              node: property,
              message: `\`${local}\` is returned from \`${name}\` as a plain function: an effect that calls it subscribes to every signal it reads and reruns when any of them changes. Wrap an action in \`action()\`, or, if it gives a value derived from signals, make it a \`computed\` or an accessor named \`$${local}\`.`
            })
          }
        }
      }
    }
  }
} satisfies Rule
