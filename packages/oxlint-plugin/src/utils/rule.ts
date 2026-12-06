/**
 * What a rule is and where its docs are.
 */
export interface RuleMeta {
  /**
   * A mistake that breaks the app, or a convention of the kit.
   */
  type: 'problem' | 'suggestion'
  /**
   * One sentence on the rule, and the address of its page.
   */
  docs: {
    description: string
    url: string
  }
  /**
   * The rules take no options.
   */
  schema: []
}

/**
 * A lint rule, in the shape oxlint takes.
 */
export interface Rule {
  /**
   * What the rule is and where its docs are.
   */
  meta: RuleMeta
  /**
   * Makes the visitors for a file.
   */
  create: (context: any) => Partial<Record<string, (node: any) => void>>
}
