import type { CacheKeyBuilder } from '../cache.type.js'
import type { RequestPromise } from '../request.type.js'
import type { operation } from './operation.js'
import type { QueryResult } from './query.type.js'

/**
 * Builds a key of one entry of an operation, and carries the types of the parameters that a call takes on top of the key.
 * A cache key builder of a query is one as well: its calls take none.
 */
export type ExtrasCacheKeyBuilder<
  P extends unknown[],
  E extends unknown[],
  R
> = CacheKeyBuilder<P, R> & {
  /** ExtraParams - The type of the extra parameters. It exists only in types. */
  E?: E
}

/** What an operation gives: the function that calls it, and the data, the error, the loading state and the cache key. */
export type OperationResult<P extends unknown[], E extends unknown[], R> = readonly [
  fetch: (...extraParams: E) => RequestPromise<R>,
  ...QueryResult<P, R>
]

/** What `operations()` adds to a client. */
export interface OperationsExtension {
  /** Create an operation. */
  operation: typeof operation
}
