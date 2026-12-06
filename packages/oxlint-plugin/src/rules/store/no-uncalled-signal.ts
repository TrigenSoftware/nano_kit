import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import { findVariable } from '../../utils/ast.ts'
import { SIGNAL_NAME } from '../../utils/conventions.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * What a signal left without a call gives as the left operand of a logical operator.
 */
const LOGICAL: Record<string, string> = {
  '&&': 'a signal is a function and always truthy, so the right operand is always taken',
  '||': 'a signal is a function and always truthy, so the expression always gives the signal itself',
  '??': 'a signal is a function and never nullish, so the expression always gives the signal itself'
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow using a signal without a call where its value is meant: `!$x`, `Boolean($x)`, `$x && …`, a template literal and `$x.length`.',
      url: 'https://nano-kit.js.org/lint/store/no-uncalled-signal'
    },
    schema: []
  },
  create(context) {
    const { sourceCode } = context
    /**
     * Tells whether an expression is a signal declared in this file, which is never optional:
     * a `const` from a call of the kit, such as `signal()`, `inject()` or `useInject()`,
     * an element of a tuple from any call, or an arrow function.
     * Parameters, props and imports are left alone: there a signal may be missing.
     * @param node - An expression or nothing.
     * @returns Whether it is such a signal.
     */
    const isDeclaredSignal = (node: any): boolean => {
      if (node?.type !== 'Identifier' || !SIGNAL_NAME.test(node.name)) {
        return false
      }

      const definition = findVariable(sourceCode.getScope(node), node.name)?.defs[0]

      if (definition?.type !== 'Variable' || definition.parent.kind !== 'const') {
        return false
      }

      const { id, init } = definition.node

      if (init?.type === 'ArrowFunctionExpression') {
        return id.type === 'Identifier'
      }

      return init?.type === 'CallExpression'
        && (id.type === 'ArrayPattern' || kitReference(init.callee, imports) !== null)
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      UnaryExpression(node) {
        const signal = node.argument

        if (node.operator === '!' && isDeclaredSignal(signal)) {
          context.report({
            node: signal,
            message: `\`${signal.name}\` is negated without a call: a signal is a function, so \`!${signal.name}\` is always \`false\`. Call it: \`!${signal.name}()\`.`
          })
        }
      },
      CallExpression(node) {
        const [signal] = node.arguments

        if (node.callee.type === 'Identifier' && node.callee.name === 'Boolean' && isDeclaredSignal(signal)) {
          context.report({
            node: signal,
            message: `\`${signal.name}\` is passed to \`Boolean()\` without a call: a signal is a function, so the result is always \`true\`. Call it: \`Boolean(${signal.name}())\`.`
          })
        }
      },
      LogicalExpression(node) {
        const signal = node.left

        if (isDeclaredSignal(signal)) {
          context.report({
            node: signal,
            message: `\`${signal.name}\` is the left operand of \`${node.operator}\` without a call: ${LOGICAL[node.operator]}. Call it: \`${signal.name}() ${node.operator} …\`.`
          })
        }
      },
      TemplateLiteral(node) {
        // A tag gets the values as they are, and `text` of the kit tracks the signals among them
        if (node.parent.type === 'TaggedTemplateExpression') {
          return
        }

        for (const signal of node.expressions) {
          if (isDeclaredSignal(signal)) {
            context.report({
              node: signal,
              message: `\`${signal.name}\` is put into a template literal without a call: the text gets the source code of the signal function instead of its value. Call it: \`\${${signal.name}()}\`.`
            })
          }
        }
      },
      MemberExpression(node) {
        const signal = node.object

        if (!node.computed && node.property.name === 'length' && isDeclaredSignal(signal)) {
          context.report({
            node,
            message: `\`${signal.name}.length\` is the number of parameters of the signal function, not the length of its value. Call it: \`${signal.name}().length\`.`
          })
        }
      }
    }
  }
} satisfies Rule
