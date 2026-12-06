/**
 * Expressions of TypeScript that leave the value as it is: `as`, `satisfies` and `!`.
 */
const TYPE_WRAPPERS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression'])
/**
 * Methods of an array that call their callback right away, before they return.
 */
const SYNC_ARRAY_METHODS = new Set<string | null>([
  'map',
  'flatMap',
  'filter',
  'forEach',
  'reduce',
  'reduceRight',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'some',
  'every'
])

/**
 * Tells whether a node is a function of any form.
 * @param node - A node or nothing.
 * @returns Whether it is a function.
 */
export function isFunction(node: any): boolean {
  return node?.type === 'ArrowFunctionExpression'
    || node?.type === 'FunctionExpression'
    || node?.type === 'FunctionDeclaration'
}

/**
 * Visits a node and every node under it, in source order.
 * @param node - The node to start from.
 * @param visit - Called for each node; returns `false` to skip what is under it.
 */
export function walk(node: any, visit: (node: any) => boolean | void) {
  if (visit(node) === false) {
    return
  }

  for (const key in node) {
    if (key === 'parent') {
      continue
    }

    const value = node[key]

    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item?.type === 'string') {
          walk(item, visit)
        }
      }
    } else if (typeof value?.type === 'string') {
      walk(value, visit)
    }
  }
}

/**
 * Visits the own body of a function: every node in it, but not in the functions nested in it.
 * @param fn - The function.
 * @param visit - Called for each node.
 */
export function walkOwnBody(fn: any, visit: (node: any) => void) {
  walk(fn.body, (node) => {
    if (isFunction(node)) {
      return false
    }

    visit(node)
  })
}

/**
 * Finds the closest function around a node.
 * @param node - The node.
 * @returns The function, or null at the top level of the module.
 */
export function enclosingFunction(node: any): any {
  let current = node.parent

  while (current && !isFunction(current)) {
    current = current.parent
  }

  return current ?? null
}

/**
 * Finds the name a function is known by: its own, or the one of the variable it is assigned to.
 * @param fn - The function.
 * @returns The name, `default` for a default export, or null.
 */
export function functionName(fn: any): string | null {
  if (fn.id) {
    return fn.id.name
  }

  const { parent } = fn

  if (parent?.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
    return parent.id.name
  }

  if (parent?.type === 'ExportDefaultDeclaration') {
    return 'default'
  }

  return null
}

/**
 * Finds the name a call calls: an identifier, or the property of a member expression.
 * @param call - A call expression.
 * @returns The name, or null for a computed callee.
 */
export function calleeName(call: any): string | null {
  const { callee } = call

  if (callee.type === 'Identifier') {
    return callee.name
  }

  if (callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier') {
    return callee.property.name
  }

  return null
}

/**
 * Reads the name of a property key that is written out.
 * @param key - The key of a property.
 * @returns The name, or null for a computed key.
 */
export function propertyName(key: any): string | null {
  if (key.type === 'Identifier') {
    return key.name
  }

  if (key.type === 'Literal') {
    return String(key.value)
  }

  return null
}

/**
 * Finds where a function first suspends: the end of its earliest own `await`, or of the iterable of its earliest `for await`.
 * Nested functions are not its own.
 * @param fn - The function.
 * @returns The offset in the file, or `Infinity` if the function never suspends.
 */
export function firstAwait(fn: any): number {
  let offset = Infinity

  if (!fn.async) {
    return offset
  }

  walkOwnBody(fn, (node) => {
    if (node.type === 'AwaitExpression') {
      offset = Math.min(offset, node.range[1])
    }

    // `for await` suspends before each round, once its iterable is evaluated
    if (node.type === 'ForOfStatement' && node.await) {
      offset = Math.min(offset, node.right.range[1])
    }
  })

  return offset
}

/**
 * Finds the outermost expression that only wraps a node in types, as `as const` wraps the array in `[$id] as const`.
 * @param node - The node.
 * @returns The outermost wrapper, or the node itself.
 */
export function withTypeWrappers(node: any): any {
  let current = node

  while (TYPE_WRAPPERS.has(current.parent?.type)) {
    current = current.parent
  }

  return current
}

/**
 * Finds the expression under the type wrappers of a node, as the array under `as const` in `[$id] as const`.
 * @param node - The node.
 * @returns The wrapped expression, or the node itself.
 */
export function withoutTypeWrappers(node: any): any {
  let current = node

  while (TYPE_WRAPPERS.has(current.type)) {
    current = current.expression
  }

  return current
}

/**
 * Finds the variable a name refers to: the closest declaration up the chain of scopes.
 * @param scope - The scope the name is used in.
 * @param name - The name.
 * @returns The variable, or null for a global or a name declared out of sight.
 */
export function findVariable(scope: any, name: string): any {
  for (let current = scope; current; current = current.upper) {
    const variable = current.set.get(name)

    if (variable) {
      return variable
    }
  }

  return null
}

/**
 * Finds a function declared at the top level of a module: a function declaration, or a constant
 * that holds an arrow or a function expression, exported or not.
 * @param program - The program node.
 * @param name - The name of the function.
 * @returns The function, or null if the module has none by this name.
 */
export function topLevelFunction(program: any, name: string): any {
  for (const statement of program.body) {
    const node = statement.type === 'ExportNamedDeclaration' && statement.declaration
      ? statement.declaration
      : statement

    if (node.type === 'FunctionDeclaration' && node.id?.name === name) {
      return node
    }

    if (node.type === 'VariableDeclaration') {
      const declarator = node.declarations.find((item: any) => item.id.type === 'Identifier' && item.id.name === name)

      if (declarator && isFunction(declarator.init)) {
        return declarator.init
      }
    }
  }

  return null
}

/**
 * Tells whether a function is the callback of an array method that calls it right away, as in `items.map(item => …)`:
 * it runs as a part of the function around it.
 * @param fn - The function.
 * @returns Whether it is.
 */
export function isSyncArrayCallback(fn: any): boolean {
  const { parent } = fn

  return parent.type === 'CallExpression'
    && parent.arguments[0] === fn
    && parent.callee.type === 'MemberExpression'
    && SYNC_ARRAY_METHODS.has(calleeName(parent))
}
