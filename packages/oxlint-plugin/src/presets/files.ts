/**
 * Specs, tests, stories and the config of Storybook, such as its preview, which runs
 * in the browser alone: they call token factories, use the low-level API
 * and keep state at the top level of a module on purpose.
 */
export const testFiles = [
  '**/*.spec.*',
  '**/*.test.*',
  '**/*.stories.*',
  '**/.storybook/**'
]
