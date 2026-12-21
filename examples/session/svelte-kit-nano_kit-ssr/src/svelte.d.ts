// TypeScript itself knows only the default export of a component, `svelte-check` reads the rest
declare module '*.svelte' {
  import type { AnyAccessor } from '@nano_kit/store'

  export function Stores$(): AnyAccessor[]
}
