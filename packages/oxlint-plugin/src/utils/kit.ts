/**
 * Modules that export the kit under its own names: every `@nano_kit/*` package,
 * the cores `agera` and `kida`, and the re-exports of nanoviews, `nanoviews/store` and `@nanoviews/router`.
 */
const KIT_SOURCE = /^(?:@nano_kit\/|(?:agera|kida|nanoviews\/store|@nanoviews\/router)$)/

/**
 * Modules that export the core of the kit, its signals and dependency injection: the cores themselves,
 * and the stores of Nano Kit and of nanoviews, which re-export them.
 */
export const CORE = ['agera', 'kida', '@nano_kit/store', 'nanoviews/store']

/**
 * Modules that export a few kit functions under other names.
 */
const RENAMED: Record<string, Record<string, string>> = {
  nanoviews: {
    effect$: 'deferEffect'
  }
}
/**
 * Names that mean different things in different packages of the kit, as `required` of the form and of query.
 * Behind a re-export of the app there is no telling which package such a name comes from.
 */
const AMBIGUOUS = new Set(['hydratable', 'previous', 'required', 'text'])

/**
 * An export of the kit that a file imports.
 */
export interface KitImport {
  /**
   * The name of the export in the kit.
   */
  name: string
  /**
   * The module it is imported from.
   */
  source: string
  /**
   * Whether the module is one of the app's own re-exports of the kit, from the `sources` setting.
   */
  custom: boolean
}

/**
 * What a file imports from the kit.
 */
export interface KitImports {
  /**
   * Kit exports by their local names.
   */
  names: Map<string, KitImport>
  /**
   * Namespace imports of the kit by their local names.
   */
  namespaces: Map<string, Omit<KitImport, 'name'>>
}

/**
 * Collects what a file imports from the kit: named imports under any alias, and namespace imports.
 * Modules of the app that re-export the kit are listed in `settings.nano_kit.sources`.
 * @param program - The program node.
 * @param context - The rule context.
 * @returns The kit imports of the file.
 */
export function collectKitImports(program: any, context: any): KitImports {
  const customSources = new Set<string>(context.settings?.nano_kit?.sources)
  const imports: KitImports = {
    names: new Map(),
    namespaces: new Map()
  }

  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || statement.importKind === 'type') {
      continue
    }

    const source = statement.source.value
    const custom = customSources.has(source)
    const renamed = RENAMED[source]

    if (!custom && !renamed && !KIT_SOURCE.test(source)) {
      continue
    }

    for (const specifier of statement.specifiers) {
      if (specifier.type === 'ImportSpecifier' && specifier.importKind !== 'type') {
        const imported = specifier.imported.name ?? specifier.imported.value
        const name = renamed ? renamed[imported] : imported

        if (name) {
          imports.names.set(specifier.local.name, {
            name,
            source,
            custom
          })
        }
      } else if (specifier.type === 'ImportNamespaceSpecifier' && !renamed) {
        imports.namespaces.set(specifier.local.name, {
          source,
          custom
        })
      }
    }
  }

  return imports
}

/**
 * Finds the kit export a node refers to: an imported name, or a member of a namespace import.
 * @param node - An identifier or a member expression, such as a callee.
 * @param imports - The kit imports of the file.
 * @returns The kit export, or null if the node is not one.
 */
export function kitReference(node: any, imports: KitImports): KitImport | null {
  if (node.type === 'Identifier') {
    return imports.names.get(node.name) ?? null
  }

  if (
    node.type === 'MemberExpression'
    && !node.computed
    && node.object.type === 'Identifier'
    && node.property.type === 'Identifier'
  ) {
    const namespace = imports.namespaces.get(node.object.name)

    if (namespace) {
      return {
        name: node.property.name,
        ...namespace
      }
    }
  }

  return null
}

/**
 * Tells whether a kit export comes from one of the given packages. An app's own re-export of the kit
 * may hold any of them, so it counts as each, but a name that means different things in different packages
 * counts as none: the rules would rather stay silent than guess.
 * @param kitImport - The kit export.
 * @param packages - Names of the packages.
 * @returns Whether it comes from one of them.
 */
export function isFrom(kitImport: KitImport, packages: string[]): boolean {
  return kitImport.custom
    ? !AMBIGUOUS.has(kitImport.name)
    : packages.includes(kitImport.source)
}
