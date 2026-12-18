import { $get } from '@nano_kit/store'
import type { Nullish } from './utils.type.js'

/**
 * Read the values of a call.
 * @internal
 * @param values - Value, signal or accessor, or a plain object of them. A date or another instance is a value itself.
 * @returns What the signals and accessors hold. An undefined value is left out, so that it overrides no option.
 */
export function $read(values: unknown): unknown {
  if ((values as object | Nullish)?.constructor !== Object) {
    return $get(values)
  }

  const result: Record<string, unknown> = {}

  for (const key in values as object) {
    const value = $get((values as Record<string, unknown>)[key])

    if (value !== undefined) {
      result[key] = value
    }
  }

  return result
}

const LIMIT = 500

/**
 * Get a value from a cache, or make it. Keys can come from data, like the options or the text of a call,
 * so nothing else bounds their number: a full cache starts anew.
 * @internal
 * @param cache - Values by keys.
 * @param key - Key of the value.
 * @param create - Function that makes the value.
 * @returns The value.
 */
export function cached<T>(cache: Map<string, T>, key: string, create: () => T) {
  let value = cache.get(key)

  if (!value) {
    if (cache.size >= LIMIT) {
      cache.clear()
    }

    cache.set(key, value = create())
  }

  return value
}
