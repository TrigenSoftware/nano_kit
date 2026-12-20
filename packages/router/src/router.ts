import {
  type Accessor,
  type WritableSignal,
  isFunction,
  computed,
  signal
} from '@nano_kit/store'
import type { Routes } from './types.js'
import type {
  RouteLocation,
  RouteLocationRecord
} from './navigation.types.js'
import type {
  PageMatchRef,
  LayoutMatchRef,
  MatchRef,
  PageModuleLoader,
  PageModuleRef,
  PageRef,
  PageRefGetter,
  UnknownLayoutMatchRef,
  UnknownPageMatchRef,
  UnknownMatchRef,
  UnknownComposer,
  PageModule,
  ComposedPageRef
} from './router.types.js'

export type * from './router.types.js'

/**
 * Define a loadable view.
 * @param load - Function that loads the view module
 * @param fallback - Optional fallback view while loading
 * @returns Module reference object
 */
/* @__NO_SIDE_EFFECTS__ */
export function loadable<const V>(
  load: PageModuleLoader<V>,
  fallback?: V
): PageModuleRef<V> {
  const $ref = signal<PageRef<V>>({
    default: fallback,
    loading: true
  })
  let promise: Promise<void> | undefined

  return {
    load(tasks) {
      promise ??= load().then(
        module => $ref({
          ...module,
          loading: false
        }),
        (error: unknown) => {
          $ref({
            error
          } as PageRef<V>)
          // Rethrown for the load to keep failing: the SSR renderer does not start with a page that fails,
          // and in the browser the unhandled rejection reaches error monitoring
          throw error
        }
      )
      tasks?.push(promise)

      return $ref()
    }
  }
}

/* @__NO_SIDE_EFFECTS__ */
function createGetter<C>(
  page: C | PageModule<C> | PageModuleRef<C>,
  defaults?: Pick<PageModule<C>, 'statusCode'>
): PageRefGetter<C> {
  if (isFunction((page as PageModuleRef<C> | undefined)?.load)) {
    const { load } = page as PageModuleRef<C>

    return defaults
      ? tasks => ({
        ...defaults,
        ...load(tasks)
      })
      : load
  }

  const ref = {
    ...defaults,
    ...(page as PageModule<C> | undefined)?.default === undefined
      ? {
        default: page as C
      }
      : page as PageModule<C>
  }

  return () => ref
}

/**
 * Define a page match reference for route matching.
 * @param expected - The expected route name to match
 * @param page - The page module ref to return when matched
 * @returns Page view reference object
 */
export function page<R extends string, const P>(
  expected: R,
  page: PageModuleRef<P>
): PageMatchRef<R, P>

/**
 * Define a page match reference for route matching.
 * @param expected - The expected route name to match
 * @param page - The page module to return when matched
 * @returns Page view reference object
 */
export function page<R extends string, const P>(
  expected: R,
  page: PageModule<P>
): PageMatchRef<R, P>

/**
 * Define a page match reference for route matching.
 * @param expected - The expected route name to match
 * @param page - The page component or value to return when matched
 * @returns Page view reference object
 */
export function page<R extends string, const P>(
  expected: R,
  page: P
): PageMatchRef<R, P>

/* @__NO_SIDE_EFFECTS__ */
export function page<R extends string, const P>(
  expected: R,
  page: P | PageModuleRef<P>
): PageMatchRef<R, P> {
  return {
    expected,
    page: createGetter(page)
  }
}

/**
 * Define a page match reference for not found handling.
 * The page is shown for a path that no route matches and for a route without a page.
 * @param page - The page module ref to return when not found
 * @returns Page view reference object
 */
export function notFound<const P>(
  page: PageModuleRef<P>
): PageMatchRef<null, P>

/**
 * Define a page match reference for not found handling.
 * The page is shown for a path that no route matches and for a route without a page.
 * @param page - The page module to return when not found
 * @returns Page view reference object
 */
export function notFound<const P>(
  page: PageModule<P>
): PageMatchRef<null, P>

/**
 * Define a page match reference for not found handling.
 * The page is shown for a path that no route matches and for a route without a page.
 * @param page - The page component or value to return when not found
 * @returns Page view reference object
 */
export function notFound<const P>(
  page: P
): PageMatchRef<null, P>

/* @__NO_SIDE_EFFECTS__ */
export function notFound<const P>(
  page: P | PageModuleRef<P>
): PageMatchRef<null, P> {
  return {
    expected: null,
    page: createGetter(page, {
      statusCode: 404
    })
  }
}

/**
 * Define a page match reference for failure handling.
 * The page is shown in place of a page that fails to load its code or whose view throws, and, while SSR, whose stores or head throw too.
 * It goes at the top level of the pages only, outside of layouts.
 * @param page - The page module ref to show on a failure
 * @returns Page view reference object
 */
export function failed<const P>(
  page: PageModuleRef<P>
): PageMatchRef<undefined, P>

/**
 * Define a page match reference for failure handling.
 * The page is shown in place of a page that fails to load its code or whose view throws, and, while SSR, whose stores or head throw too.
 * It goes at the top level of the pages only, outside of layouts.
 * @param page - The page module to show on a failure
 * @returns Page view reference object
 */
export function failed<const P>(
  page: PageModule<P>
): PageMatchRef<undefined, P>

/**
 * Define a page match reference for failure handling.
 * The page is shown in place of a page that fails to load its code or whose view throws, and, while SSR, whose stores or head throw too.
 * It goes at the top level of the pages only, outside of layouts.
 * @param page - The page component or value to show on a failure
 * @returns Page view reference object
 */
export function failed<const P>(
  page: P
): PageMatchRef<undefined, P>

/* @__NO_SIDE_EFFECTS__ */
export function failed<const P>(
  page: P | PageModuleRef<P>
): PageMatchRef<undefined, P> {
  return {
    expected: undefined,
    page: createGetter(page, {
      statusCode: 500
    })
  }
}

// `R` takes the `null` of a not found page, or it would not be inferred and would widen to `string`;
// the returned layer drops it, as a not found page adds no route names.

/**
 * Define a layout match reference for nested route matching.
 * @param layout - The layout module ref
 * @param pages - Array of page or nested layout match references
 * @returns Layout match reference object
 */
export function layout<R extends string | null, P, const L>(
  layout: PageModuleRef<L>,
  pages: MatchRef<R, P, L>[]
): LayoutMatchRef<Exclude<R, null>, P, L>

/**
 * Define a layout match reference for nested route matching.
 * @param layout - The layout module
 * @param pages - Array of page or nested layout match references
 * @returns Layout match reference object
 */
export function layout<R extends string | null, P, const L>(
  layout: PageModule<L>,
  pages: MatchRef<R, P, L>[]
): LayoutMatchRef<Exclude<R, null>, P, L>

/**
 * Define a layout match reference for nested route matching.
 * @param layout - The layout component or value
 * @param pages - Array of page or nested layout match references
 * @returns Layout match reference object
 */
export function layout<R extends string | null, P, const L>(
  layout: L,
  pages: MatchRef<R, P, L>[]
): LayoutMatchRef<Exclude<R, null>, P, L>

/* @__NO_SIDE_EFFECTS__ */
export function layout(
  layout: unknown,
  pages: UnknownMatchRef[]
) {
  return {
    layout: createGetter(layout),
    pages
  }
}

/**
 * Creates a computed signal that matches the current route against page definitions.
 * @param $location - Route match signal containing route and parameters
 * @param pages - Array of page match references
 * @returns Accessor with matched page or null.
 */
export function router<R extends Routes, K extends keyof R & string, P>(
  $location: RouteLocationRecord<R>,
  pages: (
    | PageMatchRef<NoInfer<K>, P>
    | PageMatchRef<null, P>
    | PageMatchRef<undefined, P>
  )[]
): Accessor<PageRef<P> | null>

/**
 * Creates a computed signal that matches the current route against page and layout definitions.
 * Supports nested layouts with composition function for combining layouts with outlet content.
 * @param $location - Route match signal containing route and parameters
 * @param pages - Array of page and layout match references
 * @param compose - Function to compose layouts with outlet content
 * @returns Accessor with matched page or null.
 */
export function router<
  R extends Routes,
  K extends keyof R & string,
  // Without a page outside of layouts there is nothing to infer it from
  P = never,
  N = unknown,
  L = unknown,
  C = unknown
>(
  $location: RouteLocationRecord<R>,
  pages: (
    | PageMatchRef<NoInfer<K>, P>
    | PageMatchRef<null, P>
    | PageMatchRef<undefined, P>
    | LayoutMatchRef<NoInfer<K>, N, L>
  )[],
  compose: ($outlet: Accessor<N | null>, layout: L) => C
): Accessor<PageRef<P | C> | null>

/* @__NO_SIDE_EFFECTS__ */
export function router(
  $location: RouteLocationRecord<Routes>,
  pages: UnknownMatchRef[],
  compose?: UnknownComposer
): Accessor<PageRef<unknown> | null> {
  const { $route } = $location
  // What a layout shows, for the layouts that have been shown: its view and the page in it
  const views = new Map<UnknownMatchRef, [view: unknown, $outlet: WritableSignal<unknown>]>()
  const failedRef = pages.find((ref): ref is UnknownPageMatchRef => 'expected' in ref && ref.expected === undefined)
  // Where the view of the page threw: the failed page stands there until the next navigation
  const $failedAt = signal<RouteLocation<Routes>>()
  const fail = (error: Error) => {
    // Left unhandled to reach error monitoring, as the error of a page that fails to load is
    void Promise.reject(error)
    $failedAt($location())
  }
  const $match = (
    refs: UnknownMatchRef[],
    route: string | null
  ): PageRef<unknown> | null => {
    for (const ref of refs) {
      const page = 'expected' in ref
        ? ref.expected === route && ref.page()
        : $wrap(ref, $match(ref.pages, route))

      if (page) {
        return page
      }
    }

    return null
  }
  const $wrap = (
    ref: UnknownLayoutMatchRef,
    page: PageRef<unknown> | null
  ): ComposedPageRef<unknown> | null => {
    // A page that failed to load goes up as it is, for the failed page to take its place
    if (!page || page.error) {
      return page
    }

    const layout = ref.layout()

    if (layout.loading || !layout.default) {
      return layout
    }

    let view = views.get(ref)

    if (view) {
      view[1](() => page.default)
    } else {
      const $outlet = signal(page.default)

      views.set(ref, view = [compose!($outlet, layout.default), $outlet])
    }

    // A loaded layout is loading as long as the page in it is
    return {
      ...layout,
      default: view[0],
      loading: page.loading,
      r: page
    }
  }

  return computed(() => {
    const page = $match(pages, $route()) || $match(pages, null)

    if (!page || !failedRef) {
      return page
    }

    // Until a view throws, the location is not read: a new query string gives no new page
    return page.error || ($failedAt() && $failedAt() === $location())
      ? failedRef.page()
      : {
        ...page,
        fail
      }
  })
}
