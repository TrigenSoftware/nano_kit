import type { Rule } from '../../utils/rule.ts'
import { TOKEN_NAME } from '../../utils/conventions.ts'

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow calling a token or constructing it with `new` instead of injecting it.',
      url: 'https://nano-kit.js.org/lint/store/no-token-call'
    },
    schema: []
  },
  create(context) {
    /**
     * Reports a token that is called or constructed directly.
     * @param node - A call or a `new` expression.
     */
    const check = (node: any) => {
      const { callee } = node

      // `Injectable$` is the base class of injectable classes, not a token
      if (callee.type !== 'Identifier' || !TOKEN_NAME.test(callee.name) || callee.name === 'Injectable$') {
        return
      }

      const token = callee.name
      const call = node.type === 'NewExpression' ? `new ${token}()` : `${token}()`

      context.report({
        node,
        message: `\`${call}\` makes a separate instance of the token, outside dependency injection: \`provide()\` cannot replace it, it shares no state with the rest of the app, and on the server it is not kept per request. Get it with \`inject(${token})\`, or with \`useInject(${token})\` in a React or Preact component and \`getInject(${token})\` in a Svelte one.`
      })
    }

    return {
      CallExpression: check,
      NewExpression: check
    }
  }
} satisfies Rule
