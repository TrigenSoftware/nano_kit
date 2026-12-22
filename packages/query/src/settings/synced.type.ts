import type {
  CacheKey,
  Entry
} from '../cache.type.js'
import type { PackedEntry } from './codec.type.js'

/**
 * A reset of the entry of a key, or of every entry of a shard when there is no `key.key`.
 * `drop` tells whether the data is gone at once, as on `invalidate()`, or stays until the new one, as on `revalidate()`.
 * Without `key.shard` as well it drops the whole cache, as `clear()` does.
 */
export type CacheReset = readonly [
  key: Pick<CacheKey, 'shard'> & Partial<Pick<CacheKey, 'key'>>,
  drop: boolean
] | readonly [
  key: {
    shard?: undefined
    key?: undefined
  },
  drop: true
]

/** A change of the cache as the clients of `synced()` tell each other about it: an entry with its new data, or a reset. */
export type CacheChange = PackedEntry | CacheReset

/**
 * What `synced()` keeps in an entry.
 * @internal
 */
export interface SyncedEntry extends Entry {
  /** known - Whether it has ever had data or an answer, here or from another client: only then the others hear that it has none. */
  j?: boolean
}
