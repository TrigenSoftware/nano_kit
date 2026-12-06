import type { Rule } from '../../utils/rule.ts'
import {
  topLevelFunction,
  walkOwnBody
} from '../../utils/ast.ts'

/**
 * Collects the expressions an expression may give as its value: both branches of a condition,
 * both sides of `||`, `??` and `&&`, and what is under parentheses and type assertions.
 * @param node - The expression.
 * @param [found] - Where to collect them.
 * @returns The expressions.
 */
function possibleValues(node: any, found: any[] = []): any[] {
  if (node.type === 'ConditionalExpression') {
    possibleValues(node.consequent, found)
    possibleValues(node.alternate, found)
  } else if (node.type === 'LogicalExpression') {
    possibleValues(node.left, found)
    possibleValues(node.right, found)
  } else if (
    node.type === 'ParenthesizedExpression'
    || node.type === 'TSAsExpression'
    || node.type === 'TSSatisfiesExpression'
  ) {
    possibleValues(node.expression, found)
  } else {
    found.push(node)
  }

  return found
}

/**
 * Collects the values a module may give to `export const statusCode = …`.
 * @param program - The program node.
 * @returns The expressions.
 */
function staticStatusCodes(program: any): any[] {
  return program.body.flatMap((statement: any) => {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : null

    if (declaration?.type !== 'VariableDeclaration') {
      return []
    }

    return declaration.declarations
      .filter(({ id, init }: any) => id.type === 'Identifier' && id.name === 'statusCode' && init)
      .flatMap(({ init }: any) => possibleValues(init))
  })
}

/**
 * Collects the values a function may return from its own body, or give by the expression of an arrow.
 * @param fn - The function.
 * @returns The expressions.
 */
function returnedValues(fn: any): any[] {
  const found: any[] = fn.body.type === 'BlockStatement' ? [] : possibleValues(fn.body)

  walkOwnBody(fn, (node) => {
    if (node.type === 'ReturnStatement' && node.argument) {
      possibleValues(node.argument, found)
    }
  })

  return found
}

/**
 * Tells whether an expression is the literal `200`.
 * @param node - The expression.
 * @returns Whether it is `200`.
 */
function isOk(node: any): boolean {
  return node.type === 'Literal' && node.value === 200
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow answering `200` from `StatusCode$` or `statusCode` of a page or a layout, which overrides the status of the layouts.',
      url: 'https://nano-kit.js.org/lint/router/status-code'
    },
    schema: []
  },
  create(context) {
    return {
      Program(program) {
        const statusCode = topLevelFunction(program, 'StatusCode$')

        for (const value of staticStatusCodes(program).filter(isOk)) {
          context.report({
            node: value,
            message: '`statusCode = 200` overrides the status of the layouts, such as the `404` of a blog that does not exist, and without it the page answers `200` anyway. Remove this export.'
          })
        }

        if (!statusCode) {
          return
        }

        for (const value of returnedValues(statusCode).filter(isOk)) {
          context.report({
            node: value,
            message: '`StatusCode$` returns `200`: that is an answer, not silence, so it overrides `statusCode` of this module and the status of the layouts, such as the `404` of a blog that does not exist. Return `undefined` when the page has nothing to say.'
          })
        }
      }
    }
  }
} satisfies Rule
