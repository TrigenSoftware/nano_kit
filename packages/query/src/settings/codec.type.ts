import type {
  CacheKey,
  Entry
} from '../cache.type.js'

/**
 * An entry outside of the cache. A page or a storage can carry it as JSON,
 * which has neither an infinity nor `NaN` and gives `null` in place of both.
 * An entry in a storage or on its way to another client has a version, the one of its data format.
 */
export type PackedEntry = readonly [
  key: CacheKey,
  data: unknown,
  error: string | null,
  dedupedUntil: number | null,
  expiresAt: number | null,
  version?: number | string
]

/**
 * What the packing keeps in an entry.
 * @internal
 */
export interface KnownEntry extends Entry {
  /** known - Whether there has ever been data, an answer or, on a server, an error in it: only then it is packed when it is empty. */
  j?: boolean
}
