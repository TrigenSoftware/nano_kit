import type {
  Mountable,
  ReadableSignal
} from '@nano_kit/store'
import type { CacheKey } from '../cache.type.js'
import type { RequestPromise } from '../request.type.js'
import type { infinite } from './infinite.js'
import type { QueryContext } from './query.type.js'

/** The data of an infinite query: the loaded pages and what comes after them. */
export interface InfinitePages<P, C> {
  /** The loaded pages. */
  pages: P[]
  /** The cursor of the next page, `undefined` after the last one. */
  next: C | undefined
  /** Whether there is a next page. */
  more: boolean
}

/**
 * What an infinite query gives: the function that loads the next page, the data, the error and the loading state
 * of the list, the error and the loading state of the next page alone, and the cache key.
 */
export type InfiniteResult<P extends unknown[], C, R> = readonly [
  fetchNext: () => RequestPromise<InfinitePages<R, C>>,
  $data: Mountable<ReadableSignal<InfinitePages<R, C> | null>>,
  $error: ReadableSignal<string | null>,
  $loading: ReadableSignal<boolean>,
  $nextError: ReadableSignal<string | null>,
  $nextLoading: ReadableSignal<boolean>,
  $key: ReadableSignal<CacheKey<P, InfinitePages<R, C>>>
]

/** What `infinites()` adds to a client. */
export interface InfinitesExtension {
  /** Create an infinite query. */
  infinite: typeof infinite
}

/**
 * What an infinite query adds to the context of its requests.
 * @internal
 */
export interface PagesRequestMark {
  /** nextPage - Whether the request is for the next page alone. */
  n?: boolean
}

/**
 * The context of a request of an infinite query.
 * @internal
 */
export interface PagesQueryContext<P extends unknown[], R> extends QueryContext<P, R>, PagesRequestMark {}
