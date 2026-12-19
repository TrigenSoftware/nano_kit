import type {
  CacheKey,
  CacheShardKey
} from '../cache.type.js'

/** What `keys()` adds to a client. */
export interface KeysExtension {
  /**
   * Call back with every cached key of a cache key builder, in one batch.
   * A key carries its parameters, so the callback can pick keys by them.
   * @param key - The cache key builder.
   * @param callback - The callback, called with a key that was in the cache by the time of the call.
   */
  eachKey<P extends unknown[], R>(
    key: CacheShardKey<P, R>,
    callback: (key: CacheKey<P, R>) => void
  ): void
}
