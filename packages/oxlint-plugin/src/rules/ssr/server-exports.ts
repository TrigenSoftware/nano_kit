import type { Rule } from '../../utils/rule.ts'
import {
  COMPONENT_NAME,
  isComponentFile
} from '../../utils/conventions.ts'

/**
 * The exports of a page that run only on the server. The SSR plugin strips them from the client build,
 * but only in a module with a default export.
 */
const SERVER_EXPORTS = new Set(['Stores$', 'StatusCode$', 'Cache$'])
/**
 * The kinds of bindings that may hold a component: not a type, an enum or a namespace.
 */
const VALUE_DEFINITIONS = new Set([
  'FunctionName',
  'ClassName',
  'Variable',
  'ImportBinding'
])

/**
 * A name a module exports.
 */
interface NamedExport {
  /**
   * The name it is exported under.
   */
  name: string
  /**
   * The node that names it.
   */
  node: any
  /**
   * Whether it is a function, a class or a variable, which may be a component.
   */
  value: boolean
}

/**
 * Lists what a module exports by name: the functions, classes and variables it declares in exports,
 * and the names of `export { … }`. Declared types, enums and namespaces are left out, and so is `export *`,
 * whose names are not in sight.
 * @param program - The program node.
 * @param isValue - Tells whether `export { name }` exports a function, a class or a variable of the module.
 * @returns The named exports, or null if the module has a default export.
 */
function namedExports(program: any, isValue: (specifier: any) => boolean): NamedExport[] | null {
  const found: NamedExport[] = []

  for (const statement of program.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      return null
    }

    if (statement.type !== 'ExportNamedDeclaration' || statement.exportKind === 'type') {
      continue
    }

    const { declaration } = statement

    if (declaration) {
      if (declaration.type === 'VariableDeclaration') {
        for (const { id } of declaration.declarations) {
          if (id.type === 'Identifier') {
            found.push({
              name: id.name,
              node: id,
              value: true
            })
          }
        }
      } else if (declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration') {
        found.push({
          name: declaration.id.name,
          node: declaration.id,
          value: true
        })
      }

      continue
    }

    for (const specifier of statement.specifiers) {
      const name = specifier.exported.name ?? specifier.exported.value

      if (name === 'default') {
        return null
      }

      if (specifier.exportKind !== 'type') {
        found.push({
          name,
          node: specifier,
          // What another module exports is out of sight, and may be a value
          value: Boolean(statement.source) || isValue(specifier)
        })
      }
    }
  }

  return found
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require a default export in a page module that exports `Stores$`, `StatusCode$` or `Cache$` beside its component, so that the SSR plugin strips them from the client build.',
      url: 'https://nano-kit.js.org/lint/ssr/server-exports'
    },
    schema: []
  },
  create(context) {
    // oxlint hands a single file component to plugins one `<script>` at a time, without its tag,
    // and the default export of a page there is the component itself, which no script declares
    if (isComponentFile(context.filename)) {
      return {}
    }

    /**
     * Tells whether `export { name }` exports a function, a class or a variable of the module,
     * or an import, and not a type, an enum or a namespace.
     * @param specifier - The export specifier.
     * @returns Whether it may be a component.
     */
    const isValue = (specifier: any): boolean => {
      const variable = context.sourceCode.getScope(specifier).set.get(specifier.local.name)

      return !variable || variable.defs.some((definition: any) => VALUE_DEFINITIONS.has(definition.type))
    }

    return {
      Program(program) {
        const named = namedExports(program, isValue)
        // A module that exports no component by name is not a page: a module of stores, a store named `Cache$`
        const component = named?.find(item => item.value && COMPONENT_NAME.test(item.name))

        if (!named || !component) {
          return
        }

        for (const { name, node } of named) {
          if (SERVER_EXPORTS.has(name)) {
            context.report({
              node,
              message: `\`${name}\` ships to the browser with everything it imports: the SSR plugin strips server exports only from a page module with a default export, and this module exports its component \`${component.name}\` by name. Export \`${component.name}\` as the default of this module.`
            })
          }
        }
      }
    }
  }
} satisfies Rule
