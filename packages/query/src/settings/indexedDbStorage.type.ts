import type { StorageEntry } from './persistence.type.js'

/**
 * What the database holds under `[shard, key]`.
 * @internal
 */
export interface StoredRecord {
  /** The entry. */
  entry: StorageEntry
  /** When the lifetime of the entry passes. */
  expires: number
}
