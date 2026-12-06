import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  isFunction,
  walkOwnBody
} from '../../utils/ast.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * Methods that chain a promise.
 */
const PROMISE_CHAIN = new Set([
  'then',
  'catch',
  'finally'
])

/**
 * Tells whether a call makes a promise by its callee: `fetch()`, a method of `Promise`
 * or a link of a chain, `.then()`, `.catch()` or `.finally()`.
 * @param callee - The callee of a call.
 * @returns Whether the call makes a promise.
 */
function callsPromise(callee: any): boolean {
  if (callee.type === 'Identifier') {
    return callee.name === 'fetch'
  }

  return callee.type === 'MemberExpression'
    && !callee.computed
    && (
      (callee.object.type === 'Identifier' && callee.object.name === 'Promise')
      || PROMISE_CHAIN.has(callee.property.name)
    )
}

/**
 * Tells whether an expression is surely a promise without types: a chain of `.then()`, `.catch()` or `.finally()`,
 * `new Promise()`, a method of `Promise` or `fetch()`, also behind a type assertion or optional chaining
 * and in a branch of a condition.
 * @param node - The expression.
 * @returns Whether it is a visible promise.
 */
function isVisiblePromise(node: any): boolean {
  switch (node.type) {
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
    case 'TSTypeAssertion':
    case 'ChainExpression':
      return isVisiblePromise(node.expression)
    case 'ConditionalExpression':
      return isVisiblePromise(node.consequent) || isVisiblePromise(node.alternate)
    case 'LogicalExpression':
      return isVisiblePromise(node.left) || isVisiblePromise(node.right)
    case 'NewExpression':
      return node.callee.type === 'Identifier' && node.callee.name === 'Promise'
    case 'CallExpression':
      return callsPromise(node.callee)
    default:
      return false
  }
}

/**
 * Collects what a function returns from its own body, not from the functions nested in it.
 * @param fn - The function.
 * @returns The returned expressions.
 */
function returnedValues(fn: any): any[] {
  if (fn.body.type !== 'BlockStatement') {
    return [fn.body]
  }

  const values: any[] = []

  walkOwnBody(fn, (node) => {
    if (node.type === 'ReturnStatement' && node.argument) {
      values.push(node.argument)
    }
  })

  return values
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow an `async` callback of `computed()` and one that returns a promise: use `resolved()` for an async value.',
      url: 'https://nano-kit.js.org/lint/store/no-async-computed'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells whether an expression is passed to `resolved()` of the kit as its source.
     * @param node - The expression.
     * @returns Whether it is the source of `resolved()`.
     */
    const isResolvedSource = (node: any): boolean => node.parent.type === 'CallExpression'
      && node.parent.arguments[0] === node
      && kitReference(node.parent.callee, imports)?.name === 'resolved'
    /**
     * Tells whether a `computed()` goes to `resolved()`: right away, or through a variable of this file.
     * @param call - The call of `computed()`.
     * @returns Whether it goes to `resolved()`.
     */
    const goesToResolved = (call: any): boolean => {
      if (isResolvedSource(call)) {
        return true
      }

      const { parent } = call

      return parent.type === 'VariableDeclarator'
        && parent.id.type === 'Identifier'
        && context.sourceCode.getDeclaredVariables(parent)[0].references.some((reference: any) => isResolvedSource(reference.identifier))
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const callback = node.arguments[0]

        // Only `computed()`: the callback of `resolved()` may be async, and what it reads after `await`
        // is the concern of `nano_kit/store-resolved-reads-before-await`
        if (kitReference(node.callee, imports)?.name !== 'computed' || !isFunction(callback)) {
          return
        }

        if (!callback.async && !returnedValues(callback).some(isVisiblePromise)) {
          return
        }

        const computed = `${context.sourceCode.getText(node.callee)}()`
        const useResolved = 'Use `resolved()` for an async value: it keeps the result, the error and the pending state in signals, takes only the latest promise, and the server waits for it.'

        context.report({
          node: callback,
          message: goesToResolved(node)
            ? `A \`${computed}\` over a promise passed to \`resolved()\` is an extra node: \`resolved()\` wraps a callback in a computed itself. Pass the callback itself to \`resolved()\`.`
            : callback.async
              ? `The callback of \`${computed}\` is \`async\`: the computed caches a promise instead of the data, and a signal read after the first \`await\` is no dependency, so its change recomputes nothing. ${useResolved}`
              : `The callback of \`${computed}\` returns a promise: the computed caches the promise instead of the data. ${useResolved}`
        })
      }
    }
  }
} satisfies Rule
