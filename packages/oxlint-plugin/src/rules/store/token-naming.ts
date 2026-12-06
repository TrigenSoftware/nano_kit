import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import { findVariable } from '../../utils/ast.ts'
import { TOKEN_NAME } from '../../utils/conventions.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * Functions of the kit that take a token, with how many of their first arguments are tokens:
 * `provideAs` takes a token and its alias, which DI creates as well.
 */
const DI_CALLS = new Map<string, number>([
  ['inject', 1],
  ['useInject', 1],
  ['injectHook', 1],
  ['getInject', 1],
  ['provide', 1],
  ['provideAs', 2]
])
/**
 * Declarations that give a token its own name, which can be renamed: an import, a function, a class
 * and a variable.
 */
const OWN_NAMES = new Set(['ImportBinding', 'FunctionName', 'ClassName', 'Variable'])
/**
 * What a token without `$` breaks.
 */
const UNNAMED = 'but it is not named like one, `Name$`: readers and the lint rules of the kit, like `nano_kit/store-no-token-call`, know a token by its name and miss a direct call or `new` that skips DI'

/**
 * Builds the name a token should have: with a capital letter at the start and `$` at the end.
 * @param name - The current name.
 * @returns The name of a token.
 */
function tokenName(name: string): string {
  return `${name[0].toUpperCase()}${name.slice(1).replace(/\$$/, '')}$`
}

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require a token of dependency injection to be named with a capital letter at the start and `$` at the end.',
      url: 'https://nano-kit.js.org/lint/store/token-naming'
    },
    schema: []
  },
  create(context) {
    /**
     * Tells whether a name that goes to DI is declared as a token of its own. A parameter of a helper,
     * a loop variable and a global hold a token named elsewhere.
     * @param identifier - The identifier.
     * @returns Whether its declaration can be renamed to the name of a token.
     */
    const isOwnToken = (identifier: any): boolean => {
      const definition = findVariable(context.sourceCode.getScope(identifier), identifier.name)?.defs[0]

      // A loop variable is declared without a value of its own
      return OWN_NAMES.has(definition?.type)
        && (definition.type !== 'Variable' || Boolean(definition.node.init))
    }
    /**
     * Checks the name of a class that extends `Injectable$`, which is only ever a token.
     * @param node - A class declaration or expression.
     */
    const checkClass = (node: any) => {
      if (!node.superClass || kitReference(node.superClass, imports)?.name !== 'Injectable$') {
        return
      }

      const id = node.id ?? (node.parent.type === 'VariableDeclarator' && node.parent.id.type === 'Identifier' ? node.parent.id : null)

      if (id && !TOKEN_NAME.test(id.name)) {
        context.report({
          node: id,
          message: `\`${id.name}\` extends \`Injectable$\`, so it is a token, ${UNNAMED}. Name it \`${tokenName(id.name)}\`.`
        })
      }
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      ClassDeclaration: checkClass,
      ClassExpression: checkClass,
      CallExpression(node) {
        const kit = kitReference(node.callee, imports)
        const count = kit && DI_CALLS.get(kit.name)

        if (!count) {
          return
        }

        node.arguments.slice(0, count).forEach((argument: any, index: number) => {
          // An inline function or a value has no declaration to rename
          if (argument.type !== 'Identifier' || TOKEN_NAME.test(argument.name) || !isOwnToken(argument)) {
            return
          }

          context.report({
            node: argument,
            message: index === 0
              ? `\`${argument.name}\` goes to \`${kit.name}()\` as a token, ${UNNAMED}. Name it \`${tokenName(argument.name)}\`.`
              : `\`${argument.name}\` goes to \`provideAs()\` as an alias, which DI creates, so it is a token, ${UNNAMED}. Name it \`${tokenName(argument.name)}\`.`
          })
        })
      }
    }
  }
} satisfies Rule
