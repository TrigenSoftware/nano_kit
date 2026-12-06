import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import { enclosingFunction } from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const DEVTOOLS = ['@nano_kit/devtools']
/**
 * The variables of the mode a bundler builds in, which a condition compares with `'development'` or `'production'`.
 */
const MODES = new Set<string | null>(['import.meta.env.MODE', 'process.env.NODE_ENV'])
const EQUALITY = new Set(['===', '==', '!==', '!='])

/**
 * Reads an expression of names joined with dots, as `import.meta.env.DEV` or `process.env.NODE_ENV`.
 * @param node - An expression.
 * @returns The names with dots, or null if the expression is not of this form.
 */
function dottedName(node: any): string | null {
  if (node.type === 'Identifier') {
    return node.name
  }

  if (node.type === 'MetaProperty') {
    return `${node.meta.name}.${node.property.name}`
  }

  if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    const object = dottedName(node.object)

    return object && `${object}.${node.property.name}`
  }

  return null
}

/**
 * Tells which branch of a condition runs in a development build alone, so a bundler drops it from a production one.
 * An extra condition keeps the flag when the branch needs both conditions: joined with `&&` to the flag,
 * or with `||` to a check for production, as `!import.meta.env.DEV || !enabled`. Otherwise it drops the flag:
 * the branch can run in production.
 * @param test - The condition.
 * @returns The branch, or null if the condition is not a development flag.
 */
function developmentBranch(test: any): 'then' | 'else' | null {
  const name = dottedName(test)

  if (name === 'import.meta.env.DEV') {
    return 'then'
  }

  if (name === 'import.meta.env.PROD') {
    return 'else'
  }

  if (test.type === 'UnaryExpression' && test.operator === '!') {
    const branch = developmentBranch(test.argument)

    return branch && (branch === 'then' ? 'else' : 'then')
  }

  // The `then` of `a && b` runs only when both hold, and the `else` of `a || b` only when both fail
  if (test.type === 'LogicalExpression' && test.operator !== '??') {
    const branch = test.operator === '&&' ? 'then' : 'else'

    return developmentBranch(test.left) === branch || developmentBranch(test.right) === branch ? branch : null
  }

  if (test.type === 'BinaryExpression' && EQUALITY.has(test.operator)) {
    const [mode, value] = MODES.has(dottedName(test.left)) ? [test.left, test.right] : [test.right, test.left]
    const equal = test.operator === '===' || test.operator === '=='

    if (!MODES.has(dottedName(mode)) || value.type !== 'Literal') {
      return null
    }

    if (value.value === 'development') {
      return equal ? 'then' : 'else'
    }

    if (value.value === 'production') {
      return equal ? 'else' : 'then'
    }
  }

  return null
}

/**
 * Tells whether a statement ends the function in a production build: `if (!import.meta.env.DEV) return`,
 * with the flag in any of its forms and `throw` as well as `return`. A bundler drops what follows it.
 * @param statement - A statement.
 * @returns Whether it ends the function in production.
 */
function exitsInProduction(statement: any): boolean {
  if (statement.type !== 'IfStatement' || developmentBranch(statement.test) !== 'else') {
    return false
  }

  const exit = statement.consequent.type === 'BlockStatement'
    ? statement.consequent.body.at(-1)
    : statement.consequent

  return exit?.type === 'ReturnStatement' || exit?.type === 'ThrowStatement'
}

/**
 * Tells whether a node is under a development flag on the way up to the module: in the development branch
 * of an `if`, a ternary or a `&&`, or after an `if` that ends the function in production.
 * @param node - The node.
 * @returns Whether it is under the flag.
 */
function underDevelopmentFlag(node: any): boolean {
  for (let child = node, current = node.parent; current; child = current, current = current.parent) {
    // The statements after an end in production run in development alone, and so do the functions they make
    if (current.type === 'BlockStatement') {
      for (const statement of current.body) {
        if (statement === child) {
          break
        }

        if (exitsInProduction(statement)) {
          return true
        }
      }
    }

    if (current.type === 'IfStatement' || current.type === 'ConditionalExpression') {
      const branch = developmentBranch(current.test)

      if ((branch === 'then' && current.consequent === child) || (branch === 'else' && current.alternate === child)) {
        return true
      }
    }

    if (
      current.type === 'LogicalExpression'
      && current.operator === '&&'
      && current.right === child
      && developmentBranch(current.left) === 'then'
    ) {
      return true
    }
  }

  return false
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require a call of `devtools()` to be under the development flag of the bundler.',
      url: 'https://nano-kit.js.org/lint/devtools/dev-only'
    },
    schema: []
  },
  create(context) {
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const devtools = kitReference(node.callee, imports)

        if (devtools?.name !== 'devtools' || !isFrom(devtools, DEVTOOLS) || underDevelopmentFlag(node)) {
          return
        }

        const call = `${context.sourceCode.getText(node.callee)}()`
        // The calls of a function may be in other modules, so a flag around them is out of sight
        const fix = enclosingFunction(node)
          ? 'Call it inside `if (import.meta.env.DEV)`, or after `if (!import.meta.env.DEV) return`, in this function: a flag around a call of the function does not count.'
          : 'Call it inside `if (import.meta.env.DEV)`.'

        context.report({
          node,
          message: `\`${call}\` without the development flag of the bundler puts the whole panel into the production bundle, where it only warns and never opens. ${fix}`
        })
      }
    }
  }
} satisfies Rule
