import type { CacheKeyBuilder } from '../cache.type.js'
import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import { forkContext } from '../context.js'
import type { SignalishParams } from './params.type.js'
import type {
  QueryContext,
  QueryResult
} from './query.type.js'
import { createSource } from './source.js'

/**
 * Create a query that automatically fetches data when parameters change with cache management.
 * @param key - The cache key builder.
 * @param params - The signal parameters for the query.
 * @param fn - The fetcher function that returns a promise of the data.
 * @param settings - Optional settings for the query.
 * @returns A tuple containing signals for data, error, loading state, and the cache key.
 */
export function query<P extends unknown[], R>(
  key: CacheKeyBuilder<P, R>,
  params: SignalishParams<P>,
  fn: (...args: [...P, queryCtx: QueryContext<P, R>]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, R>>[]
): QueryResult<P, R>

/**
 * Create a query that automatically fetches data when parameters change with cache management.
 * @param key - The cache key builder.
 * @param params - The signal parameters for the query.
 * @param fn - The fetcher function that returns a promise of the data.
 * @param settings - Optional settings for the query.
 * @returns A tuple containing signals for data, error, loading state, and the cache key.
 */
export function query<P extends unknown[], R>(
  key: CacheKeyBuilder<P, R>,
  params: SignalishParams<P>,
  fn: (...args: P) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, R>>[]
): QueryResult<P, R>

/* @__NO_SIDE_EFFECTS__ */
export function query<P extends unknown[], R>(
  this: QueryClientContext,
  buildKey: CacheKeyBuilder<P, R>,
  params: SignalishParams<P>,
  fn: (...args: [...P, queryCtx: QueryContext<P, R>]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, R>>[]
): QueryResult<P, R> {
  return createSource<P, [], R>(forkContext(this, settings), buildKey, params, fn)[0]
}
