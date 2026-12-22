import type { CacheKey } from '../cache.type.js'
import type { PackedEntry } from './codec.type.js'

/** The key of an entry, or of a whole shard when there is no `key`. */
type ChangedKey = Pick<CacheKey, 'shard'> & Partial<Pick<CacheKey, 'key'>>

/**
 * A reset of the entry of a key, or of every entry of a shard when there is no `key.key`.
 * `drop` tells whether the data is gone at once, as on `invalidate()`, or stays until the new one, as on `revalidate()`.
 * Without `key.shard` as well it drops the whole cache, as `clear()` does.
 */
export type CacheReset = readonly [key: ChangedKey, drop: boolean] | readonly [
  key: {
    shard?: undefined
    key?: undefined
  },
  drop: true
]

/**
 * A change of the cache as the clients of `synced()` tell each other about it: an entry with its new data, a reset,
 * or the key alone of what a client has updated without having loaded it.
 * `mark` is what a setting has to tell of the data.
 */
export type CacheChange = readonly [...PackedEntry, mark?: unknown] | CacheReset | readonly [key: ChangedKey]
