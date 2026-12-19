import type {
  Mountable,
  ReadableSignal
} from '@nano_kit/store'
import type { CacheKey } from '../cache.type.js'
import type { RequestContext } from '../request.type.js'

/** The context of a request of a query. It is the cache key of the request as well. */
export interface QueryContext<P extends unknown[] = unknown[], R = unknown> extends RequestContext<R>, CacheKey<P, R> {}

/** What a query gives: its data, error, loading state and cache key. */
export type QueryResult<P extends unknown[], R> = readonly [
  $data: Mountable<ReadableSignal<R | null>>,
  $error: ReadableSignal<string | null>,
  $loading: ReadableSignal<boolean>,
  $key: ReadableSignal<CacheKey<P, R>>
]
