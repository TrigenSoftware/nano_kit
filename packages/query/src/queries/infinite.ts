import {
  type FalsyValue,
  action,
  computed
} from '@nano_kit/store'
import type { CacheKeyBuilder } from '../cache.type.js'
import type {
  ClientExtension,
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import type { AnyRequestContext } from '../request.type.js'
import { $status } from '../cache.js'
import { forkContext } from '../context.js'
import type {
  InfinitePages,
  InfiniteResult,
  InfinitesExtension,
  PagesQueryContext,
  PagesRequestMark
} from './infinite.type.js'
import type { SignalishParams } from './params.type.js'
import type { QueryContext } from './query.type.js'
import { createSource } from './source.js'

/**
 * Create an infinite query that fetches paginated data with cache management.
 * @param key - The cache key builder.
 * @param params - The signal parameters for the query.
 * @param next - A function to determine the next cursor from the last page, or a falsy value, like `undefined`, `null` or `false`, when there is no next page.
 * @param fn - The fetcher function that returns a promise of a page.
 * @param settings - Optional settings for the query.
 * @returns A tuple containing the fetchNext function and signals for data, error, loading state,
 * error and loading state of the next page alone, and the cache key.
 */
export function infinite<P extends unknown[], C, R>(
  key: CacheKeyBuilder<P, InfinitePages<R, C>>,
  params: SignalishParams<P>,
  next: (lastPage: R) => C | FalsyValue,
  fn: (...args: [...P, cursor: C | undefined, queryCtx: QueryContext<P, InfinitePages<R, C>>]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, InfinitePages<R, C>>>[]
): InfiniteResult<P, C, R>

/**
 * Create an infinite query that fetches paginated data with cache management.
 * @param key - The cache key builder.
 * @param params - The signal parameters for the query.
 * @param next - A function to determine the next cursor from the last page, or a falsy value, like `undefined`, `null` or `false`, when there is no next page.
 * @param fn - The fetcher function that returns a promise of a page.
 * @param settings - Optional settings for the query.
 * @returns A tuple containing the fetchNext function and signals for data, error, loading state,
 * error and loading state of the next page alone, and the cache key.
 */
export function infinite<P extends unknown[], C, R>(
  key: CacheKeyBuilder<P, InfinitePages<R, C>>,
  params: SignalishParams<P>,
  next: (lastPage: R) => C | FalsyValue,
  fn: (...args: [...P, cursor: C | undefined]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, InfinitePages<R, C>>>[]
): InfiniteResult<P, C, R>

/* @__NO_SIDE_EFFECTS__ */
export function infinite<P extends unknown[], C, R>(
  this: QueryClientContext,
  key: CacheKeyBuilder<P, InfinitePages<R, C>>,
  params: SignalishParams<P>,
  next: (lastPage: R) => C | FalsyValue,
  fn: (...args: [...P, cursor: C | undefined, queryCtx: QueryContext<P, InfinitePages<R, C>>]) => Promise<R>,
  settings?: ClientSetting<QueryClientContext<P, InfinitePages<R, C>>>[]
): InfiniteResult<P, C, R> {
  type Pages = InfinitePages<R, C>

  const [[$data, $error, $loading, $key], request, $entry] = createSource<P, [cursor?: C], Pages>(
    forkContext(this, settings),
    key,
    params,
    async (...args): Promise<Pages> => {
      const req = args.pop() as PagesQueryContext<P, Pages>
      // The query asks for the list by itself, with no cursor
      let cursor = args[req.params.length] as C | undefined
      // The entry of the request: the query may show another one by the time a page comes
      const entry = $entry()
      // The loaded pages as they are by the time of the call: what is written while a page loads stays
      const $getLoaded = () => (entry.d() as Pages | null)?.pages || []
      const pages: R[] = []
      let first: typeof req | undefined

      req.n = !!cursor

      // From the first page, as many pages as are loaded: a list asked again keeps its length
      do {
        try {
          pages.push(await fn(...req.params, cursor, req))
        } finally {
          // One request, one set of callbacks: they stay as the first page has left them
          first ||= {
            ...req
          }
          req.s = first.s
          req.e = first.e
          req.t = first.t
        }

        cursor = next(pages.at(-1)!) || undefined
      } while (cursor && !req.n && pages.length < $getLoaded().length)

      return {
        pages: req.n ? [...$getLoaded(), ...pages] : pages,
        next: cursor,
        more: !!cursor
      }
    }
  )

  return [
    action(() => {
      const cursor = $data()?.next

      // The age of the loaded pages means nothing for the next one, so there is no time to compare it with
      return cursor && request(NaN, cursor) || Promise.resolve(undefined)
    }),
    $data,
    $error,
    $loading,
    // After a failure the entry still holds its request
    computed(() => (($status($entry()).t as PagesRequestMark).n ? $error() : null)),
    computed(() => !!($status($entry()).p as PagesRequestMark | undefined)?.n),
    $key
  ]
}

/**
 * Get what a request itself has brought: only the new page when it was for the next one,
 * as the pages loaded before come along with it in the data of an infinite query.
 * @internal
 * @param req - The context of the request of any query or mutation.
 * @param data - The data the request has succeeded with.
 * @returns The new part of the data.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getNewData(req: AnyRequestContext, data: unknown) {
  return (req as PagesRequestMark).n
    ? {
      ...data as InfinitePages<unknown, unknown>,
      pages: (data as InfinitePages<unknown, unknown>).pages.slice(-1)
    }
    : data
}

/**
 * Extend the client with infinite queries.
 * @returns The client extension.
 */
/* @__NO_SIDE_EFFECTS__ */
export function infinites(): ClientExtension<InfinitesExtension> {
  return (ctx, client) => {
    client.infinite = infinite.bind(ctx)
  }
}
