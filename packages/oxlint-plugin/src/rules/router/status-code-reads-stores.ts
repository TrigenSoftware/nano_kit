import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  topLevelFunction,
  walkOwnBody
} from '../../utils/ast.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * Collects the tokens a function injects in its own body, as `Post$` in `inject(Post$)`.
 * @param fn - The function.
 * @param imports - The kit imports of the file.
 * @returns The identifiers of the tokens by their names.
 */
function injectedTokens(fn: any, imports: KitImports): Map<string, any> {
  const tokens = new Map<string, any>()

  walkOwnBody(fn, (node) => {
    const token = node.type === 'CallExpression' ? node.arguments[0] : null

    if (
      token?.type === 'Identifier'
      && !tokens.has(token.name)
      && kitReference(node.callee, imports)?.name === 'inject'
    ) {
      tokens.set(token.name, token)
    }
  })

  return tokens
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reading in `StatusCode$` a store that `Stores$` of the same module does not return, which the renderer may not have loaded yet.',
      url: 'https://nano-kit.js.org/lint/router/status-code-reads-stores'
    },
    schema: []
  },
  create(context) {
    return {
      Program(program) {
        const statusCode = topLevelFunction(program, 'StatusCode$')
        const stores = topLevelFunction(program, 'Stores$')

        // A store of the `Stores$` of a layout is loaded as well, and the rule cannot see it from a page.
        // So the reads are checked only against the `Stores$` of this module, when it has one
        if (!statusCode || !stores) {
          return
        }

        const imports = collectKitImports(program, context)
        const loaded = injectedTokens(stores, imports)

        for (const [name, token] of injectedTokens(statusCode, imports)) {
          if (!loaded.has(name)) {
            context.report({
              node: token,
              message: `\`StatusCode$\` reads \`${name}\`, which \`Stores$\` of this module does not inject: the renderer calls \`StatusCode$\` after dehydration and waits only for the stores that \`Stores$\` returns, so \`${name}\` may not be loaded yet. Return its store from \`Stores$\`, unless the \`Stores$\` of a layout or of a block already does.`
            })
          }
        }
      }
    }
  }
} satisfies Rule
