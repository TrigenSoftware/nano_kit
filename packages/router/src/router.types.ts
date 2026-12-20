import type {
  Accessor,
  AnyAccessor
} from '@nano_kit/store'
import type { HeadDescriptor } from './head.types.js'

export type Stores = AnyAccessor[]

export type StoresFactory = () => Stores

export type Head = HeadDescriptor[]

export type HeadFactory = () => Head

export interface CacheConditionDescriptor {
  /**
   * A string or an array of strings representing the cache key(s) for the view.
   * Current location href is always included as a cache key by default, so it is not necessary to include it in the returned keys.
   * If not provided, the cache key will be the current location href.
   */
  key?: string | string[]
  /**
   * Expiration time in seconds for the cache entry. If not provided, the cache entry will not expire.
   */
  expires?: number
}

export type CacheCondition = CacheConditionDescriptor | boolean

export type CacheFactory = () => CacheCondition

export type StatusCodeFactory = () => number | undefined

export interface PageModule<V> {
  /**
   * Factory function to get stores to dehydrate for the view while SSR.
   */
  Stores$?: StoresFactory
  /**
   * Factory function to get head elements for the view.
   */
  Head$?: HeadFactory
  /**
   * Factory function to get cache conditions for the view. If it returns a falsy value, the view will not be cached.
   */
  Cache$?: CacheFactory
  /**
   * Factory function to get the response status code for the view while SSR, by the data of its stores.
   * It is called once the stores are dehydrated. If it returns `undefined`, `statusCode` is used.
   */
  StatusCode$?: StatusCodeFactory
  /**
   * Chunk names attached by plugin for SSR.
   */
  __chunks?: string[]
  /**
   * Response status code for the view. If not provided, the status code will be determined by the presence of the page component (200 if present, 404 if not).
   */
  statusCode?: number
  /**
   * View component.
   */
  default: V | undefined
}

export interface PageRef<V> extends PageModule<V> {
  /**
   * Indicates if the view is loading.
   */
  loading?: boolean
  /**
   * The error that the view failed with: the error of its import for a lazy view,
   * or, while SSR, the error that the failed page is rendered for.
   */
  error?: unknown
  /**
   * Shows the failed page in place of this one until the next navigation, for a view that threw in the browser.
   * The router gives it when the pages have the failed page.
   * @param error - The error of the view.
   */
  fail?(error: unknown): void
}

export interface ComposedPageRef<V> extends PageRef<V> {
  r?: ComposedPageRef<unknown>
}

export type PageRefGetter<V> = (tasks?: Promise<unknown>[]) => PageRef<V>

export interface PageMatchRef<R extends string | null | undefined, P> {
  /**
   * The expected route name to match.
   */
  expected: R
  /**
   * Function to get the view reference for the matched page.
   */
  page: PageRefGetter<P>
}

export interface LayoutMatchRef<R extends string | null, P, L> {
  /**
   * Function to get the view reference for the layout.
   */
  layout: PageRefGetter<L>
  /**
   * Children match references for nested routes.
   */
  pages: MatchRef<R, P, L>[]
}

export type MatchRef<R extends string | null, P, L> =
  | PageMatchRef<R, P>
  | PageMatchRef<null, P>
  | LayoutMatchRef<R, P, L>

/**
 * A match reference at the top level of the pages: a page, a layout, or the failed page, which goes at the top level only.
 */
export type RootMatchRef<R extends string | null, P, L> =
  | MatchRef<R, P, L>
  | PageMatchRef<undefined, P>

export type PageModuleLoader<P> = () => Promise<PageModule<P>>

export interface PageModuleRef<P> {
  /**
   * Function to load the view module.
   */
  load: PageRefGetter<P>
}

export type UnknownPageMatchRef =
  | PageMatchRef<string, unknown>
  | PageMatchRef<null, unknown>
  | PageMatchRef<undefined, unknown>

export type UnknownLayoutMatchRef = LayoutMatchRef<string, unknown, unknown>

export type UnknownMatchRef = RootMatchRef<string, unknown, unknown>

export type UnknownComposer<T = unknown> = ($outlet: Accessor<T>, layout: T) => T
