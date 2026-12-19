import type {
  ClientExtension,
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import { queryKey } from '../cache.js'
import { forkContext } from '../context.js'
import type {
  ExtrasCacheKeyBuilder,
  OperationResult,
  OperationsExtension
} from './operation.type.js'
import type { SignalishParams } from './params.type.js'
import type { QueryContext } from './query.type.js'
import { createSource } from './source.js'

/**
 * Create a cache key builder of an operation, whose calls take extra parameters on top of the ones of the key.
 * The extra parameters are no part of the key and exist only in types, so it is the function of a query key.
 * @param name - The cache shard name.
 * @param filter - Optional filter to process parameters before building the key.
 * @returns The cache key builder.
 */
export const operationKey: <P extends unknown[], E extends unknown[], R>(
  name: string,
  filter?: (params: Partial<P>) => unknown[]
) => ExtrasCacheKeyBuilder<P, E, R> = queryKey

/**
 * Create an operation that does requests on demand with cache management.
 * @param key - The cache key builder.
 * @param params - The signal parameters for the operation.
 * @param fn - The fetcher function that returns a promise of the data.
 * @param settings - Optional settings for the operation.
 * @returns A tuple containing the fetch function and signals for data, error, loading state, and the cache key.
 */
export function operation<P extends unknown[], E extends unknown[] = [], R = unknown>(
  key: ExtrasCacheKeyBuilder<P, E, R>,
  params: SignalishParams<P>,
  fn: (...args: [...P, ...E, queryCtx: QueryContext<P, R>]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, R>>[]
): OperationResult<P, E, R>

/**
 * Create an operation that does requests on demand with cache management.
 * @param key - The cache key builder.
 * @param params - The signal parameters for the operation.
 * @param fn - The fetcher function that returns a promise of the data.
 * @param settings - Optional settings for the operation.
 * @returns A tuple containing the fetch function and signals for data, error, loading state, and the cache key.
 */
export function operation<P extends unknown[], E extends unknown[] = [], R = unknown>(
  key: ExtrasCacheKeyBuilder<P, E, R>,
  params: SignalishParams<P>,
  fn: (...args: [...P, ...E]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, R>>[]
): OperationResult<P, E, R>

/* @__NO_SIDE_EFFECTS__ */
export function operation<P extends unknown[], E extends unknown[] = [], R = unknown>(
  this: QueryClientContext,
  key: ExtrasCacheKeyBuilder<P, E, R>,
  params: SignalishParams<P>,
  fn: (...args: [...P, ...E, queryCtx: QueryContext<P, R>]) => Promise<R>,
  settings: ClientSetting<QueryClientContext<P, R>>[] = []
): OperationResult<P, E, R> {
  const [signals, request] = createSource(
    forkContext(this, [
      (ctx: QueryClientContext) => {
        ctx.a = true
        // An answer does not dedupe the next call, unless the settings of the operation say so
        ctx.t = true
      },
      ...settings
    ]),
    key,
    params,
    fn
  )

  return [
    (...extraParams) => request(Date.now(), ...extraParams) || Promise.resolve(undefined),
    ...signals
  ]
}

/**
 * Extend the client with operations.
 * @returns The client extension.
 */
/* @__NO_SIDE_EFFECTS__ */
export function operations(): ClientExtension<OperationsExtension> {
  return (ctx, client) => {
    client.operation = operation.bind(ctx)
  }
}
