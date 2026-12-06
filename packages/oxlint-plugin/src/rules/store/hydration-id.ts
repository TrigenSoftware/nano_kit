import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  functionName,
  isFunction
} from '../../utils/ast.ts'
import { TOKEN_NAME } from '../../utils/conventions.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

/**
 * The module of `hydratable(id, $signal)`. The one of `@nano_kit/query` takes no id.
 */
const STORE = ['@nano_kit/store']
/**
 * A hydration id: the prefix of its store, a dot and a name, `'user.profile'`.
 */
const HYDRATION_ID = /^[^.\s]+\.\S+$/
/**
 * A name without a prefix: no dot and no spaces.
 */
const BARE_NAME = /^[^.\s]+$/

/**
 * Reads a string written out in the code: a string literal, or a template literal without expressions.
 * @param node - An expression.
 * @returns The string, or null if it is not written out.
 */
function literalString(node: any): string | null {
  if (node.type === 'Literal' && typeof node.value === 'string') {
    return node.value
  }

  if (node.type === 'TemplateLiteral' && !node.expressions.length) {
    return node.quasis[0].value.cooked
  }

  return null
}

/**
 * Makes a prefix for the ids of the store a node is in, from the closest function or class named as a token:
 * `user` in `User$`. It is only an example for a message: the rule does not require the prefix to match the store.
 * @param node - The node.
 * @returns The prefix, or `store` outside of a store.
 */
function storePrefix(node: any): string {
  for (let current = node.parent; current; current = current.parent) {
    const name = isFunction(current)
      ? functionName(current)
      : current.type === 'ClassDeclaration' || current.type === 'ClassExpression'
        ? current.id?.name
        : null

    if (name && TOKEN_NAME.test(name)) {
      return name[0].toLowerCase() + name.slice(1, -1)
    }
  }

  return 'store'
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require each hydration id of `hydratable` to be a string literal with the prefix of its store, used once in a file.',
      url: 'https://nano-kit.js.org/lint/store/hydration-id'
    },
    schema: []
  },
  create(context) {
    /**
     * The ids met in the file so far.
     */
    const seen = new Set<string>()
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      CallExpression(node) {
        const hydratable = kitReference(node.callee, imports)
        const [argument] = node.arguments

        // A call without arguments is `hydratable()` of query, re-exported by a module of the app:
        // the one of the store always takes an id
        if (hydratable?.name !== 'hydratable' || !isFrom(hydratable, STORE) || !argument) {
          return
        }

        const id = literalString(argument)

        if (id === null) {
          context.report({
            node: argument,
            message: `The hydration id is not a string literal: ids are global to the whole snapshot of the page, and an id built at run time may collide with another one unseen, so that one value overwrites the other. Write it as a string literal with the prefix of its store, such as \`'${storePrefix(node)}.name'\`.`
          })
        } else if (seen.has(id)) {
          context.report({
            node: argument,
            message: `The hydration id \`'${id}'\` is used twice in this file: ids are global to the whole snapshot of the page, so one value overwrites the other. Give each signal its own id.`
          })
        } else {
          seen.add(id)

          if (!HYDRATION_ID.test(id)) {
            // A bare name goes into the example as it is, anything else is replaced
            const name = BARE_NAME.test(id) ? id : 'name'

            context.report({
              node: argument,
              message: `The hydration id \`'${id}'\` has no prefix of its store: ids are global to the whole snapshot of the page, so a bare name collides with the same name in another store, and one value overwrites the other. Prefix it with the store and a dot, such as \`'${storePrefix(node)}.${name}'\`.`
            })
          }
        }
      }
    }
  }
} satisfies Rule
