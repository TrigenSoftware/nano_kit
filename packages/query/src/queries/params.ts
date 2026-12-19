import type { Accessor } from '@nano_kit/store'
import type { RequiredParam } from './params.type.js'

/**
 * The mark a required parameter gives while it has no value.
 * @internal
 */
export const SKIP = {} as never

/**
 * Mark a query parameter as required: while it is `undefined` or `null`, the query is skipped.
 * It neither fetches nor creates a cache entry, and its fetcher receives the parameter as non-nullable.
 * @param $param - The parameter signal.
 * @returns The required parameter, which gives an internal mark instead of a missing value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function required<T>($param: Accessor<T>): RequiredParam<NonNullable<T>> {
  return () => $param() ?? SKIP
}
