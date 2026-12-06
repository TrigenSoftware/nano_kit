import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  isFunction,
  isSyncArrayCallback,
  walk,
  withoutTypeWrappers
} from '../../utils/ast.ts'
import { SIGNAL_NAME } from '../../utils/conventions.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * The methods that change an array, a map or a set in place.
 */
const MUTATORS = new Set([
  'push',
  'pop',
  'shift',
  'unshift',
  'splice',
  'sort',
  'reverse',
  'fill',
  'copyWithin',
  'set',
  'add',
  'delete',
  'clear'
])
/**
 * What gives a new value in place of a mutating method, where there is a direct way:
 * a helper of the kit, or a method that returns a changed copy.
 */
const REPLACEMENTS: Record<string, (signal: string) => string> = {
  push: signal => `\`push(${signal}, …)\` of the kit, which writes a new array`,
  pop: signal => `\`pop(${signal})\` of the kit, which writes a new array`,
  shift: signal => `\`shift(${signal})\` of the kit, which writes a new array`,
  unshift: signal => `\`unshift(${signal}, …)\` of the kit, which writes a new array`,
  splice: () => '`toSpliced()`, which returns a new array',
  sort: () => '`toSorted()`, which returns a new array',
  reverse: () => '`toReversed()`, which returns a new array'
}
/**
 * How the messages name a change of the value, by its kind, after what it is made on.
 */
const CHANGES: Record<string, (target: string, method?: string) => string> = {
  call: (target, method) => `\`${target}.${method}()\``,
  write: target => `A write to a field of \`${target}\``,
  delete: target => `A \`delete\` of a field of \`${target}\``,
  assign: target => `\`Object.assign(${target}, …)\``
}

/**
 * Finds the signal whose value an expression reads: a call of `$x` or `obj.$x` without arguments.
 * @param node - The expression.
 * @returns The callee of the call, that is the signal, or null if the expression is no read of a signal.
 */
function readSignal(node: any): any {
  const value = withoutTypeWrappers(node)
  const name = value.type === 'CallExpression' && !value.arguments.length ? calleeName(value) : null

  return name && SIGNAL_NAME.test(name) ? value.callee : null
}

/**
 * Finds the signal behind an expression: the one it reads, or the one whose value holds it as a field
 * at any depth, as `$user` behind `$user().address`.
 * @param node - The expression.
 * @returns The callee of the read, that is the signal, or null if no signal is behind the expression.
 */
function signalBehind(node: any): any {
  let value = withoutTypeWrappers(node)

  while (value.type === 'MemberExpression') {
    value = withoutTypeWrappers(value.object)
  }

  return readSignal(value)
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow changing the value of a signal in place, which notifies nobody.',
      url: 'https://nano-kit.js.org/lint/store/no-mutate-value'
    },
    schema: []
  },
  create(context) {
    const { sourceCode } = context
    /**
     * Writes an expression from the read of a signal up the way the messages name it, without the wrappers
     * of types: `$items()` or `$user().address`.
     * @param node - The expression.
     * @returns The text.
     */
    const path = (node: any): string => {
      const value = withoutTypeWrappers(node)

      if (value.type !== 'MemberExpression') {
        return `${sourceCode.getText(value.callee)}()`
      }

      const property = sourceCode.getText(value.property)

      return value.computed ? `${path(value.object)}[${property}]` : `${path(value.object)}.${property}`
    }
    /**
     * Tells whether a node is a call of `trigger` of the kit.
     * @param node - A node or nothing.
     * @returns Whether it is.
     */
    const isTrigger = (node: any): boolean => node?.type === 'CallExpression' && kitReference(node.callee, imports)?.name === 'trigger'
    /**
     * Tells whether a function reads a signal: calls it without arguments anywhere in its body.
     * @param fn - The function.
     * @param signal - The source text of the signal.
     * @returns Whether the function reads the signal.
     */
    const readsSignal = (fn: any, signal: string): boolean => {
      let reads = false

      walk(fn.body, (node) => {
        const callee = node.type === 'CallExpression' ? readSignal(node) : null

        if (callee && sourceCode.getText(callee) === signal) {
          reads = true
        }
      })

      return reads
    }
    /**
     * Tells whether a statement calls `trigger` of the kit for a signal anywhere in it, as in `if (changed) trigger($x)`:
     * with the signal among its arguments, or with a callback that reads it, as in `trigger(() => { $x(); $y() })`.
     * A function in the statement runs at another time, so its own calls do not count.
     * @param statement - A statement.
     * @param signal - The source text of the signal.
     * @returns Whether the statement triggers the signal.
     */
    const triggers = (statement: any, signal: string): boolean => {
      let found = false

      walk(statement, (node) => {
        if (found || isFunction(node)) {
          return false
        }

        found = isTrigger(node) && node.arguments.some(
          (argument: any) => sourceCode.getText(argument) === signal || (isFunction(argument) && readsSignal(argument, signal))
        )
      })

      return found
    }
    /**
     * Tells whether `trigger` of the kit notifies about a mutation, which makes the mutation deliberate:
     * the mutation is inside a callback of `trigger`, or a later statement of its block triggers the signal.
     * A statement counts as the mutation's own wherever the mutation sits in it, so a loop of mutations is covered too.
     * The search stops at the function the mutation runs in: a `trigger` around a callback that runs later,
     * as the one of `action()`, runs at another time. Only a callback of an array method, as in `forEach`, runs right away.
     * @param mutation - The mutating expression.
     * @param signal - The source text of the signal.
     * @returns Whether `trigger` notifies about the mutation.
     */
    const isTriggered = (mutation: any, signal: string): boolean => {
      for (let node = mutation; node.parent; node = node.parent) {
        const { parent } = node

        if (isFunction(node)) {
          if (isTrigger(parent) && parent.arguments.includes(node)) {
            return true
          }

          if (!isSyncArrayCallback(node)) {
            return false
          }
        }

        const statements = parent.type === 'SwitchCase' ? parent.consequent : parent.body

        if (Array.isArray(statements) && statements.slice(statements.indexOf(node) + 1).some(statement => triggers(statement, signal))) {
          return true
        }
      }

      return false
    }
    /**
     * Reports a change of the value of a signal in place, unless `trigger` notifies about it.
     * @param mutation - The changing expression.
     * @param target - The expression the change is made on: the read of a signal, or a field of its value.
     * @param kind - The kind of the change.
     * @param [method] - The mutating method of a call.
     */
    const check = (mutation: any, target: any, kind: keyof typeof CHANGES, method?: string) => {
      const callee = signalBehind(target)
      const signal = callee && sourceCode.getText(callee)

      if (!signal || isTriggered(mutation, signal)) {
        return
      }

      // A helper of the kit or a copying method replaces the whole value, not a field deep in it
      const replacement = method && withoutTypeWrappers(target).type === 'CallExpression'
        ? REPLACEMENTS[method]?.(signal)
        : null
      const fix = replacement ? `Use ${replacement}` : 'Write a new value to the signal'

      context.report({
        node: mutation,
        message: `${CHANGES[kind](path(target), method)} changes the value of \`${signal}\` in place: the signal keeps the same reference, so nothing that depends on it is notified, and the change shows up only with some later update. ${fix}, or call \`trigger(${signal})\` after a deliberate mutation.`
      })
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const { callee } = node
        const method = callee.type === 'MemberExpression' ? calleeName(node) : null

        // `Object.assign($x(), …)` writes into its first argument
        if (method === 'assign' && callee.object.type === 'Identifier' && callee.object.name === 'Object') {
          if (node.arguments[0]) {
            check(node, node.arguments[0], 'assign')
          }
        } else if (method && MUTATORS.has(method)) {
          check(node, callee.object, 'call', method)
        }
      },
      AssignmentExpression(node) {
        if (node.left.type === 'MemberExpression') {
          check(node, node.left.object, 'write')
        }
      },
      UpdateExpression(node) {
        if (node.argument.type === 'MemberExpression') {
          check(node, node.argument.object, 'write')
        }
      },
      UnaryExpression(node) {
        if (node.operator === 'delete' && node.argument.type === 'MemberExpression') {
          check(node, node.argument.object, 'delete')
        }
      }
    }
  }
} satisfies Rule
