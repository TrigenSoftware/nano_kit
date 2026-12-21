import {
  calleeName,
  functionName
} from './ast.ts'

/**
 * The name of a token: a factory function or an injectable class, with a capital letter at the start
 * and `$` at the end, as `Session$` or `API_URL$`.
 */
export const TOKEN_NAME = /^[A-Z]\w*\$$/
/**
 * The name of a signal or of an accessor that tracks: `$` and a name.
 */
export const SIGNAL_NAME = /^\$[A-Za-z_]/
/**
 * The name of a component: PascalCase without `$`.
 */
export const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*$/
/**
 * The name of a hook of React, Preact or nanoviews.
 */
export const HOOK_NAME = /^use[A-Z]/

/**
 * Modules of React and Preact and the kit's adapters to them.
 */
const REACT_SOURCE = /^(?:react|react-dom|preact)(?:\/|$)|^@nano_kit\/(?:react|preact)(?:-[a-z]+)?$|^@nano_kit\/next-router$/

/**
 * Tells whether a file is a single file component, which oxlint hands to plugins one `<script>` at a time,
 * with no markup and no way to tell the module script from the one of an instance.
 * @param filename - The file name.
 * @returns Whether it is a `.svelte` or `.vue` file.
 */
export function isComponentFile(filename: string): boolean {
  return /\.(?:svelte|vue)$/.test(filename)
}

/**
 * Tells whether a file is written in JSX, where a function in PascalCase is a component of React or Preact.
 * @param filename - The file name.
 * @returns Whether it is a `.jsx` or `.tsx` file.
 */
export function isJsxFile(filename: string): boolean {
  return /\.[jt]sx$/.test(filename)
}

/**
 * Tells whether a module is one of React or Preact, where a function named `use…` is a hook of theirs:
 * a JSX file, or one that imports React, Preact or the kit's adapters to them.
 * @param program - The program node.
 * @param filename - The file name.
 * @returns Whether it is.
 */
export function isReactModule(program: any, filename: string): boolean {
  return isJsxFile(filename)
    || program.body.some((statement: any) => statement.type === 'ImportDeclaration' && REACT_SOURCE.test(statement.source.value))
}

/**
 * The functions that wrap a component: `component$` of nanoviews, and `memo` and `forwardRef` of React and Preact.
 */
const COMPONENT_WRAPPERS = new Set([
  'component$',
  'memo',
  'forwardRef'
])

/**
 * Finds the function that wraps another as a component, as `memo` in `memo(() => …)`.
 * @param fn - The function.
 * @returns The name of the wrapper, or null.
 */
function wrapperName(fn: any): string | null {
  const name = fn.parent.type === 'CallExpression' ? calleeName(fn.parent) : null

  return name && COMPONENT_WRAPPERS.has(name) ? name : null
}

/**
 * Finds the name a function is known by, also for a component that a wrapper puts in a constant,
 * as `Badge` in `const Badge = memo(() => …)`.
 * @param fn - The function.
 * @returns The name, or null.
 */
export function renderName(fn: any): string | null {
  const declarator = wrapperName(fn) ? fn.parent.parent : null
  const constant = declarator?.type === 'VariableDeclarator' && declarator.id.type === 'Identifier'
    ? declarator.id.name
    : null

  return functionName(fn) ?? constant
}

/**
 * Tells whether a function renders: a component, a hook, or the render function of `component$`
 * in nanoviews. A component is a function in PascalCase in a `.jsx` or `.tsx` file.
 * @param fn - The function.
 * @param jsx - Whether the file is written in JSX.
 * @returns Whether it renders.
 */
export function isRender(fn: any, jsx: boolean): boolean {
  const name = renderName(fn)

  return wrapperName(fn) === 'component$'
    || (name !== null && (HOOK_NAME.test(name) || (jsx && COMPONENT_NAME.test(name))))
}
