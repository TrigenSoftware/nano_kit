import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  enclosingFunction,
  functionName,
  isFunction
} from '../../utils/ast.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

/**
 * The packages of the router: the core, the adapters that re-export it, and the router of nanoviews.
 */
const ROUTERS = [
  '@nano_kit/router',
  '@nano_kit/react-router',
  '@nano_kit/preact-router',
  '@nano_kit/svelte-router',
  '@nano_kit/next-router',
  '@nanoviews/router'
]
/**
 * What a second descriptor of the same kind in one `Head$` breaks. The router merges a page with its layouts,
 * but applies every descriptor of one `Head$`.
 */
const PROBLEMS: Record<string, string> = {
  title: 'the server and the tab show the last title, while `useTitle()`, `Title$` and the announcer take the first, so a screen reader announces a title the tab does not show',
  lang: 'the server and the tab take the last one, the first is extra, and a reactive one overrides the other whenever its value changes',
  dir: 'the server and the tab take the last one, the first is extra, and a reactive one overrides the other whenever its value changes'
}

/**
 * Finds the function an array is the result of: one that returns it, or an arrow with the array for a body.
 * @param array - An array expression.
 * @returns The function, or null if the array is not returned.
 */
function returnedBy(array: any): any {
  const { parent } = array

  if (parent.type === 'ReturnStatement') {
    return enclosingFunction(parent)
  }

  return isFunction(parent) && parent.body === array ? parent : null
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow more than one `title`, `lang` or `dir` of the router in the array `Head$` returns.',
      url: 'https://nano-kit.js.org/lint/router/head-unique'
    },
    schema: []
  },
  create(context) {
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      ArrayExpression(node) {
        const head = returnedBy(node)

        if (!head || functionName(head) !== 'Head$' || enclosingFunction(head)) {
          return
        }

        const seen = new Set<string>()

        // Only direct elements count: a ternary with `title` in both branches is one element
        for (const element of node.elements) {
          const descriptor = element?.type === 'CallExpression' ? kitReference(element.callee, imports) : null

          if (!descriptor || !Object.hasOwn(PROBLEMS, descriptor.name) || !isFrom(descriptor, ROUTERS)) {
            continue
          }

          if (seen.has(descriptor.name)) {
            const callee = context.sourceCode.getText(element.callee)

            context.report({
              node: element,
              message: `\`${callee}()\` is declared again in \`Head$\`: ${PROBLEMS[descriptor.name]}. Keep one \`${callee}()\`, with a function for a value that changes: \`${callee}(() => …)\`.`
            })
          }

          seen.add(descriptor.name)
        }
      }
    }
  }
} satisfies Rule
