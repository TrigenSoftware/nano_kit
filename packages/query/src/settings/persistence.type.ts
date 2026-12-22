import type {
  CacheKey,
  CacheShardKey,
  Entry
} from '../cache.type.js'
import type { PackedEntry } from './codec.type.js'

/**
 * An entry in a storage: a packed one and the time it was stored at, which the earlier versions of the package left out.
 */
export type StorageEntry = readonly [...PackedEntry, storedAt?: number]

/**
 * Where `persistence()` keeps the cache. It stores the entries as they are, without looking inside.
 * The calls take effect in the order they are made in: an entry is not found after it was deleted.
 */
export interface Storage {
  /** Find the entry of a key. Gives `null` when there is none or its lifetime has passed. */
  get(key: CacheKey): Promise<StorageEntry | null>
  /** Store the entry of a key for a lifetime in milliseconds. */
  set(key: CacheKey, entry: StorageEntry, lifetime: number): Promise<unknown>
  /** Delete the entry of a key, or every entry of a shard when the key is the one of a shard. */
  delete(key: CacheShardKey | CacheKey): Promise<unknown>
  /** Delete every entry, whatever its key. The promise resolves once they are gone, and rejects when they could not be deleted. */
  clear(): Promise<unknown>
}

/**
 * What `persistence()` keeps in an entry.
 * @internal
 */
export interface PersistedEntry extends Entry {
  /** lookedUp - Whether the entry was looked for in the storage. */
  l?: boolean
  /** missed - Whether an update has found no data in the entry, so the stored data lacks that update. */
  m?: boolean
}
