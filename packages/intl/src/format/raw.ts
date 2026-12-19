import type { Nullish } from '../utils.type.js'
import type { Format } from './format.type.js'

/**
 * Create a format that gives a value as it is.
 * @returns Format that gives the value, or `undefined` for `null`.
 */
/* @__NO_SIDE_EFFECTS__ */
export function raw<T>(): Format<T, T> {
  return ((value: T | Nullish) => value ?? undefined) as Format<T, T>
}
