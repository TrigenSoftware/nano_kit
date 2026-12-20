import {
  type Accessor,
  InjectionContext,
  Hydrator$,
  StaticHydrator,
  effect,
  provide
} from '@nano_kit/store'
import {
  type PageRef,
  type RootMatchRef,
  type RouteLocationRecord,
  type Routes,
  LocationNavigation$,
  Page$,
  Pages$,
  browserNavigation,
  loadPage
} from '@nano_kit/router'
import { ROOT_ID } from '../constants.js'

export * from '../constants.js'

export interface ReadyOptions {
  routes: Routes
  pages: RootMatchRef<string, any, any>[]
  router(
    $location: RouteLocationRecord<Routes>,
    pages: RootMatchRef<string, any, any>[],
    $reloading: Accessor<boolean>
  ): Accessor<PageRef<any> | null>
}

declare global {
  interface Window {
    __DEHYDRATED__: [string, unknown][]
  }
}

/**
 * Retrieves the dehydrated state from the global window object and returns its hydrator.
 * @returns A data hydrator.
 */
export function hydrator() {
  return new StaticHydrator(window.__DEHYDRATED__ || [])
}

/**
 * Prepares the client-side context for the application by loading the necessary data and returning an InjectionContext.
 * When the code of the page fails to load, the failed page is shown in its place, if the pages have it.
 * On a later navigation, the document is loaded anew instead, as a deploy may have replaced the code since.
 * @returns An InjectionContext containing the dehydrated state, location, navigation and router.
 */
export async function ready(options: ReadyOptions) {
  const {
    routes,
    pages,
    router
  } = options
  const locationNavigation = browserNavigation(routes)
  const [$location, navigation] = locationNavigation
  // The page that the document came with has no action and is never loaded anew, so a page that keeps failing does not reload for good
  const $reloading = () => Boolean($location.$action()) && navigator.onLine
  const $page = router($location, pages, $reloading)
  const context = new InjectionContext([
    provide(Hydrator$, hydrator()),
    provide(LocationNavigation$, locationNavigation),
    provide(Page$, $page),
    provide(Pages$, pages)
  ])

  try {
    await loadPage(pages, $location().route)
  } catch (cause) {
    const error = cause as Error

    // The error is still there only when the pages have no failed page to show instead
    if ($page()!.error) {
      throw error
    }

    // Left unhandled to reach error monitoring, as a load that fails on a later navigation is
    void Promise.reject(error)
    // The HTML is of the page that failed, so the failed page must not be hydrated over it
    document.getElementById(ROOT_ID)!.replaceChildren()
  }

  effect(() => {
    if ($page()?.error && $reloading()) {
      navigation.reload()
    }
  })

  return context
}
