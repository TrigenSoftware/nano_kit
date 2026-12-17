import type {
  CacheDataFacade,
  CacheErrorFacade,
  CacheKey,
  CacheShardKey
} from './cache.type.js'
import type { ClientExtension } from './context.type.js'
import type { query } from './queries/query.js'

/** A query client: it creates queries over one cache, and gives access to that cache. */
export interface QueryClient {
  /** Create a query. */
  query: typeof query
  /** Read or write cached data. */
  $data: CacheDataFacade
  /** Read or write cached errors. */
  $error: CacheErrorFacade
  /** Read a cached loading state. */
  $loading(key: CacheKey): boolean
  /** Remove cached entries: their data is gone at once, and the queries on screen ask again. */
  invalidate(key: CacheShardKey | CacheKey): void
  /** Mark cached entries as stale: the queries on screen ask again, the data stays meanwhile. */
  revalidate(key: CacheShardKey | CacheKey): void
}

type Prettify<T> = { [K in keyof T]: T[K] } & {}

/** A client with the members its extensions add. A setting adds none. */
export type ExtendedClient<T, S extends unknown[]> = S extends [infer First, ...infer Rest]
  ? ExtendedClient<First extends ClientExtension<infer E> ? T & E : T, Rest>
  : Prettify<T>
