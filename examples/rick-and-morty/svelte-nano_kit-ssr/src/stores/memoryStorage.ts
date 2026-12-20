import type {
  CacheKey,
  CacheKeyId,
  CacheShardKey,
  PackedEntry,
  Storage
} from '@nano_kit/query'

interface StoredEntry {
  entry: PackedEntry
  expires: number
}

/**
 * In-memory adapter using a Map of Maps.
 * @returns In-memory storage implementation.
 */
/* @__NO_SIDE_EFFECTS__ */
export function memoryStorage(): Storage {
  const shards = new Map<string, Map<CacheKeyId, StoredEntry>>()

  return {
    get(key: CacheKey) {
      const shard = shards.get(key.shard)

      if (!shard) {
        return Promise.resolve(null)
      }

      const stored = shard.get(key.key)

      if (!stored) {
        return Promise.resolve(null)
      }

      if (stored.expires < Date.now()) {
        shard.delete(key.key)

        if (!shard.size) {
          shards.delete(key.shard)
        }

        return Promise.resolve(null)
      }

      return Promise.resolve(stored.entry)
    },
    set(cacheKey: CacheKey, entry: PackedEntry, lifetime: number) {
      let shard = shards.get(cacheKey.shard)

      if (!shard) {
        shard = new Map()
        shards.set(cacheKey.shard, shard)
      }

      shard.set(cacheKey.key, {
        entry,
        expires: Date.now() + lifetime
      })

      return Promise.resolve()
    },
    delete(cacheKey: CacheShardKey | CacheKey) {
      if (cacheKey.key === undefined) {
        shards.delete(cacheKey.shard)
      } else {
        const shard = shards.get(cacheKey.shard)

        if (shard) {
          shard.delete(cacheKey.key)

          if (!shard.size) {
            shards.delete(cacheKey.shard)
          }
        }
      }

      return Promise.resolve()
    },
    clear() {
      shards.clear()

      return Promise.resolve()
    }
  }
}
