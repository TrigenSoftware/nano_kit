import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  enclosingFunction,
  isFunction,
  withTypeWrappers
} from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const QUERY = ['@nano_kit/query']
const FORM = ['@nano_kit/form']
/**
 * The methods whose tuple starts with a function that never rejects: its call resolves to a `[data, error]` pair,
 * or to `undefined` if no request was made. The methods come from a client and are not imported, so they are known
 * by their names.
 */
const MUTATING = new Set(['mutation', 'operation'])

/**
 * Writes the message for a call that something around it expects to reject.
 * @param subject - How the message names the call: its name and the method that made it.
 * @param what - What waits for the rejection.
 * @returns The message.
 */
function neverRuns(subject: string, what: string): string {
  return `${subject} never rejects: it resolves to a \`[data, error]\` pair, or to \`undefined\` when no request was made, so ${what} never runs. Read the error from the pair, or wrap the call in \`unwrap()\` to make it reject.`
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow catching a call of a mutation, which never rejects, and handing it to a form without `unwrap()`.',
      url: 'https://nano-kit.js.org/lint/query/mutate-never-rejects'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells whether a callee is a function of the kit from one of the given packages.
     * @param callee - The callee of a call.
     * @param name - The name of the function in the kit.
     * @param packages - The packages it comes from.
     * @returns Whether the callee is that function.
     */
    const isKit = (callee: any, name: string, packages: string[]): boolean => {
      const reference = kitReference(callee, imports)

      return reference?.name === name && isFrom(reference, packages)
    }
    /**
     * Tells whether the handler of a form throws the error of an awaited call itself, as in
     * `const [, error] = await signIn(values) ?? []` and then `throw error`.
     * @param awaited - The `await` of the call.
     * @param handler - The handler of the form.
     * @returns Whether the handler throws the error from the pair.
     */
    const throwsError = (awaited: any, handler: any): boolean => {
      let value = withTypeWrappers(awaited)

      // `await signIn(values) ?? []`, for a call that made no request
      if (value.parent.type === 'LogicalExpression' && value.parent.left === value) {
        value = withTypeWrappers(value.parent)
      }

      const declarator = value.parent
      const error = declarator.type === 'VariableDeclarator' && declarator.init === value && declarator.id.type === 'ArrayPattern'
        ? declarator.id.elements[1]
        : null

      if (error?.type !== 'Identifier') {
        return false
      }

      const variable = context.sourceCode.getDeclaredVariables(declarator).find((item: any) => item.name === error.name)

      // A throw in a callback inside the handler does not reach the form
      return variable.references.some(
        ({ identifier }: any) => identifier.parent.type === 'ThrowStatement' && enclosingFunction(identifier) === handler
      )
    }
    /**
     * Finds what around a call of a mutation expects it to reject.
     * @param call - The call.
     * @param subject - How the message names the call.
     * @returns The message, or null if nothing expects a rejection.
     */
    const findMistake = (call: any, subject: string): string | null => {
      const value = withTypeWrappers(call)
      const { parent } = value

      // `unwrap()` gives the call a promise that rejects
      if (parent.type === 'CallExpression' && parent.arguments[0] === value && isKit(parent.callee, 'unwrap', QUERY)) {
        return null
      }

      // `.catch()` or `.then()` hung on the call itself
      if (parent.type === 'MemberExpression' && parent.object === value && parent.parent.callee === parent) {
        const method = calleeName(parent.parent)

        if (method === 'catch') {
          return neverRuns(subject, 'its `.catch()`')
        }

        if (method === 'then' && parent.parent.arguments.length > 1) {
          return neverRuns(subject, 'the second callback of its `.then()`')
        }
      }

      let child = value
      let current = parent

      // A `try` around the call, up to the function it runs in. Its `catch` and `finally` are not caught by it,
      // nor are callbacks inside it, which run on their own
      while (current && !isFunction(current)) {
        if (current.type === 'TryStatement' && current.handler && current.block === child) {
          return neverRuns(subject, 'the `catch` around it')
        }

        child = current
        current = current.parent
      }

      // The handler of a form, its last argument, which tells a failure by throwing
      const handler = current
      const form = handler?.parent

      if (
        form?.type === 'CallExpression'
        && form.arguments.length > 1
        && form.arguments.at(-1) === handler
        && isKit(form.callee, 'form', FORM)
        && (handler.body === value || parent.type === 'ReturnStatement' || (parent.type === 'AwaitExpression' && !throwsError(parent, handler)))
      ) {
        return `${subject} is returned or awaited by the handler of \`form()\` without \`unwrap()\`: the call never rejects, so the form takes a failed attempt for a passed one. Wrap the call in \`unwrap()\`, which rejects with the error, the way a form handler tells a failure.`
      }

      return null
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      VariableDeclarator(node) {
        const method = node.init?.type === 'CallExpression' ? calleeName(node.init) : null
        const first = node.id.type === 'ArrayPattern' ? node.id.elements[0] : null

        if (method === null || !MUTATING.has(method) || first?.type !== 'Identifier') {
          return
        }

        const subject = `\`${first.name}()\`, the call of ${method === 'mutation' ? 'a mutation' : 'an operation'},`
        const mutate = context.sourceCode.getDeclaredVariables(node).find((variable: any) => variable.name === first.name)

        // Every call in the file, before the declaration too, as in an action declared above the mutation
        for (const { identifier } of mutate.references) {
          const call = identifier.parent
          const message = call.type === 'CallExpression' && call.callee === identifier ? findMistake(call, subject) : null

          if (message) {
            context.report({
              node: call,
              message
            })
          }
        }
      }
    }
  }
} satisfies Rule
