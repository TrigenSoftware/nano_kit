import type { PackedEntry } from './codec.type.js'

/**
 * What the database holds under `[shard, key]`.
 * @internal
 */
export interface StoredRecord {
  /** The entry. */
  entry: PackedEntry
  /** When the lifetime of the entry passes. */
  expires: number
}
