import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  withTypeWrappers
} from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const QUERY = ['@nano_kit/query']
/**
 * The methods that take params, as their second argument. The methods come from a client and are not imported,
 * so they are known by their names.
 */
const PARAMS_TAKING = new Set(['query', 'infinite', 'operation'])

/**
 * Tells whether a node is the params argument of a method that takes params.
 * @param node - The node.
 * @returns Whether the node goes to the params.
 */
function isParams(node: any): boolean {
  const value = withTypeWrappers(node)
  const call = value.parent

  if (call?.type !== 'CallExpression' || call.arguments[1] !== value) {
    return false
  }

  const method = calleeName(call)

  return method !== null && PARAMS_TAKING.has(method)
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `required()` to be an element of the params of `query`, `infinite` or `operation`, the only place that understands it.',
      url: 'https://nano-kit.js.org/lint/query/required-in-params'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells whether an array is the params of a method: in place, or kept in a `const` of the file
     * that goes to the params.
     * @param array - An array expression.
     * @returns Whether the array goes to the params.
     */
    const goesToParams = (array: any): boolean => {
      if (isParams(array)) {
        return true
      }

      const declarator = withTypeWrappers(array).parent

      if (
        declarator?.type !== 'VariableDeclarator'
        || declarator.id.type !== 'Identifier'
        || declarator.parent.kind !== 'const'
      ) {
        return false
      }

      return context.sourceCode.getDeclaredVariables(declarator)[0].references.some(
        (reference: any) => isParams(reference.identifier)
      )
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const required = kitReference(node.callee, imports)

        // `required()` of `@nano_kit/form` is a validator of a field and has nothing to do here
        if (required?.name !== 'required' || !isFrom(required, QUERY)) {
          return
        }

        const array = withTypeWrappers(node).parent

        if (array?.type === 'ArrayExpression' && goesToParams(array)) {
          return
        }

        context.report({
          node,
          message: `\`${context.sourceCode.getText(node)}\` is used outside the params of a query: without a value it gives an internal mark instead of \`undefined\`, and comparisons, truthiness checks and \`??\` take the mark for a value. Put \`required()\` right into the params array of \`query\`, \`infinite\` or \`operation\`, and read the signal itself everywhere else.`
        })
      }
    }
  }
} satisfies Rule
