import type {
  PageModuleLoader,
  PageModuleRef,
  PageMatchRef,
  PageModule,
  MatchRef,
  LayoutMatchRef
} from '@nano_kit/router'
import type { PageComponent } from './types.js'

/**
 * Define a loadable view.
 * @param load - Function that loads the view module
 * @param fallback - Optional fallback view while loading
 * @returns Module reference object
 */
export declare function loadable(
  load: PageModuleLoader<PageComponent>,
  fallback?: PageComponent
): PageModuleRef<PageComponent>

/**
 * Define a page match reference for route matching.
 * @param expected - The expected route name to match
 * @param page - The page module ref to return when matched
 * @returns Page view reference object
 */
export declare function page<R extends string>(
  expected: R,
  page: PageModuleRef<PageComponent>
): PageMatchRef<R, PageComponent>

/**
 * Define a page match reference for route matching.
 * @param expected - The expected route name to match
 * @param page - The page module to return when matched
 * @returns Page view reference object
 */
export declare function page<R extends string>(
  expected: R,
  page: PageModule<PageComponent>
): PageMatchRef<R, PageComponent>

/**
 * Define a page match reference for route matching.
 * @param expected - The expected route name to match
 * @param page - The page component or value to return when matched
 * @returns Page view reference object
 */
export declare function page<R extends string>(
  expected: R,
  page: PageComponent
): PageMatchRef<R, PageComponent>

/**
 * Define a page match reference for not found handling.
 * @param page - The page module ref to return when not found
 * @returns Page view reference object
 */
export declare function notFound(
  page: PageModuleRef<PageComponent>
): PageMatchRef<null, PageComponent>

/**
 * Define a page match reference for not found handling.
 * @param page - The page module to return when not found
 * @returns Page view reference object
 */
export declare function notFound(
  page: PageModule<PageComponent>
): PageMatchRef<null, PageComponent>

/**
 * Define a page match reference for not found handling.
 * @param page - The page component or value to return when not found
 * @returns Page view reference object
 */
export declare function notFound(
  page: PageComponent
): PageMatchRef<null, PageComponent>

/**
 * Define a page match reference for failure handling.
 * The page is shown in place of a page that fails to load its code, or, while SSR, whose stores, head or view throw.
 * It goes at the top level of the pages only, outside of layouts.
 * @param page - The page module ref to show on a failure
 * @returns Page view reference object
 */
export declare function failed(
  page: PageModuleRef<PageComponent>
): PageMatchRef<undefined, PageComponent>

/**
 * Define a page match reference for failure handling.
 * The page is shown in place of a page that fails to load its code, or, while SSR, whose stores, head or view throw.
 * It goes at the top level of the pages only, outside of layouts.
 * @param page - The page module to show on a failure
 * @returns Page view reference object
 */
export declare function failed(
  page: PageModule<PageComponent>
): PageMatchRef<undefined, PageComponent>

/**
 * Define a page match reference for failure handling.
 * The page is shown in place of a page that fails to load its code, or, while SSR, whose stores, head or view throw.
 * It goes at the top level of the pages only, outside of layouts.
 * @param page - The page component or value to show on a failure
 * @returns Page view reference object
 */
export declare function failed(
  page: PageComponent
): PageMatchRef<undefined, PageComponent>

/**
 * Define a layout match reference for nested route matching.
 * @param layout - The layout module ref
 * @param pages - Array of page or nested layout match references
 * @returns Layout match reference object
 */
export declare function layout<R extends string | null>(
  layout: PageModuleRef<PageComponent>,
  pages: MatchRef<R, PageComponent, PageComponent>[]
): LayoutMatchRef<Exclude<R, null>, PageComponent, PageComponent>

/**
 * Define a layout match reference for nested route matching.
 * @param layout - The layout module
 * @param pages - Array of page or nested layout match references
 * @returns Layout match reference object
 */
export declare function layout<R extends string | null>(
  layout: PageModule<PageComponent>,
  pages: MatchRef<R, PageComponent, PageComponent>[]
): LayoutMatchRef<Exclude<R, null>, PageComponent, PageComponent>

/**
 * Define a layout match reference for nested route matching.
 * @param layout - The layout component or value
 * @param pages - Array of page or nested layout match references
 * @returns Layout match reference object
 */
export declare function layout<R extends string | null>(
  layout: PageComponent,
  pages: MatchRef<R, PageComponent, PageComponent>[]
): LayoutMatchRef<Exclude<R, null>, PageComponent, PageComponent>

// @ts-expect-error - Override types for better inference
export { loadable, layout, page, notFound, failed } from '@nano_kit/router' // oxlint-disable-line trigen/named-export-order
