import type { WritableSignal } from '@nano_kit/store'
import type { AnyRequestContext } from './request.type.js'

/** What finds an entry in its shard: the serialized parameters, or the identifier of an entity. It is never empty. */
export type CacheKeyId = number | string

/** A key of one entry. */
export interface CacheKey<
  P extends unknown[] = unknown[],
  R = unknown
> {
  /** The name of the cache shard. */
  shard: string
  /** The key of the entry in its shard. */
  key: CacheKeyId
  /** The parameters the key is built from. */
  params: P
  /** Result - The type of the data. It exists only in types. */
  R: R
}

/** A key of a whole shard: what a cache key builder is when it is passed in place of a key. */
export interface CacheShardKey<
  P extends unknown[] = unknown[],
  R = unknown
> {
  /** The name of the cache shard. */
  shard: string
  /** Never set: it tells a key of a whole shard from a key of one entry. */
  key?: undefined
  /** Params - The type of the parameters. It exists only in types. */
  P: P
  /** Result - The type of the data. It exists only in types. */
  R: R
}

/** Builds a key of one entry from its parameters. In place of a key it is the key of the whole shard. */
export type CacheKeyBuilder<P extends unknown[], R> = (
  (...params: Partial<P>) => CacheKey<P, R>
) & CacheShardKey<P, R>

/** A new value, or a function that makes it of the current one. */
export type NewData<P extends readonly unknown[], R> = R | ((data: R, params: P) => R)

/** Makes the value to revert to of the current one and of the one before the write. */
export type RevertData<R> = (current: R, prev: R) => R

/** Reads and writes cached data. A write gives the function that reverts it. */
export interface CacheDataFacade {
  <P extends unknown[], R>(key: CacheKey<P, R>): R | null
  <P extends unknown[], R>(
    key: CacheShardKey<P, R> | CacheKey<P, R>,
    value: NewData<P, R | null>,
    undo?: RevertData<R | null>
  ): () => void
}

/** Reads and writes cached errors. A write gives the function that reverts it. */
export interface CacheErrorFacade {
  (key: CacheKey): string | null
  <P extends unknown[]>(key: CacheShardKey<P> | CacheKey<P>, value: NewData<P, string | null>): () => void
}

/**
 * A cache entry. A signal is the most expensive part of it, and every cached key pays for it, so there are two.
 * Data is a signal of its own: a write of data wakes the readers of data alone. The error and the loading state
 * are plain fields behind the other one, their version, which is made when somebody first needs it.
 * @internal
 */
export interface Entry {
  /** key - The key of the entry. The entry of a skipped query has none. */
  k?: CacheKey
  /** $data - What the last successful request has brought, or what was written by hand. `null` while there is none. */
  d: WritableSignal<unknown>
  /** error - The message of the last error, `null` while there is none. */
  e: string | null
  /** pendingRequest - The last request while it is in flight: the entry is loading while there is one. */
  p: AnyRequestContext | undefined
  /**
   * dedupedUntil - Whether to ask again: until when the answer is deduped, or the last request while it has brought none.
   * A request is no time in a comparison, so nothing is deduped by time then. Zero for a stale entry: a query
   * that shows it asks at once, and the answer to the request it was asked with does not change that.
   */
  t: AnyRequestContext | number
  /** expiresAt - Until when the data is valid, `NaN` when it never expires. */
  x: number
  /** $statusVersion - The version of the error and the loading state, made when somebody first needs it. */
  s?: WritableSignal<unknown>
  /** evicted - Whether the entry is out of the cache. */
  z?: boolean
  /** mark - What a setting has to tell of the data. It goes along with the data to other clients. */
  o?: unknown
}

/**
 * Reads a value of an entry, or updates it with a function of the current one. A write tells its key, a revert has none.
 * Only a read gives the value, so the result is typed by the facades.
 * @internal
 */
export type EntryAccessor<T> = (entry: Entry, update?: (current: T) => T, key?: CacheKey | CacheShardKey) => unknown

/**
 * The entries of a shard by their keys. Its own signal tells the queries on screen
 * that some of the entries are to be asked again.
 * @internal
 */
export interface Shard extends Map<CacheKeyId, Entry> {
  /** $revalidation - The revalidation signal: the queries on screen look whether to ask again when it moves. */
  s: WritableSignal<unknown>
  forEach(fn: (entry: Entry, key: CacheKeyId, shard: Shard) => void): void
}

/**
 * The cache of a client: the shards by their names.
 * @internal
 */
export type Cache = Map<string, Shard>
