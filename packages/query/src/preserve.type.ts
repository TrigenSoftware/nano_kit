import type { ReadableSignal } from '@nano_kit/store'
import type { CacheKey } from './cache.type.js'

/** What `preserve()` gives: the shown data, the key of the shown data and whether the data is preserved. */
export type PreserveResult<T, P extends unknown[], R> = readonly [
  $preservedData: ReadableSignal<T | null>,
  $preservedKey: ReadableSignal<CacheKey<P, R>>,
  $preserved: ReadableSignal<boolean>
]
