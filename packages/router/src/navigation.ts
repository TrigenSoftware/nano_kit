import {
  action,
  computed,
  mountable,
  onMount,
  readonly,
  record,
  signal
} from '@nano_kit/store'
import type {
  HistoryAction,
  Location,
  Routes,
  UrlUpdate
} from './types.js'
import type {
  Navigation,
  RouteLocation,
  RouteLocationRecord
} from './navigation.types.js'
import {
  PopHistoryAction,
  PushHistoryAction,
  ReplaceHistoryAction,
  PermanentReplaceHistoryAction
} from './constants.js'
import {
  createLocation,
  parseInitialHref,
  updateLocation
} from './utils.js'
import { createRouteMatcher } from './matcher.js'

export type * from './navigation.types.js'

/**
 * Info of a traversal that has come through the transition already, so blockers do not ask about it again.
 * @internal
 */
export const PassedTraversalInfo = 'passed'

/**
 * Goes back to the previous entry of the browser history if it is at the given href and belongs to the current document.
 * Relies on the Navigation API and does nothing where it is missing.
 * @internal
 * @param href - The href to go back to.
 * @returns Truthy if the history goes back, falsy otherwise.
 */
export function goBackTo(href: string): unknown {
  const { navigation } = window
  const entry = navigation?.entries()[navigation.currentEntry!.index - 1]

  // Unlike `history.back()`, it goes to the entry by its key,
  // so a repeated call does not go further back while the traversal is under way
  return entry?.sameDocument && createLocation(new URL(entry.url!)).href === href && navigation.back({
    info: PassedTraversalInfo
  })
}

function transition<R extends Routes>(
  fn: (nextLocation: RouteLocation<R> | null) => void,
  nextLocation: RouteLocation<R> | null
) {
  fn(nextLocation)
}

/**
 * Creates a browser navigation instance with route matching.
 * @param routes - Routes object defining path patterns.
 * @returns Tuple of current location signal and navigation methods object.
 */
/* @__NO_SIDE_EFFECTS__ */
export function browserNavigation<const R extends Routes = {}>(
  routes: R = {} as R
): [RouteLocationRecord<R>, Navigation<R>] {
  const match = createRouteMatcher(routes)
  const $location = mountable(signal(match(createLocation(location))))
  const commit = (nextLocation: RouteLocation<R> | null) => {
    if (nextLocation) {
      const {
        action,
        href
      } = nextLocation

      // A link to the anchor that the page is at adds no entry, as in a browser
      if (href !== $location().href) {
        if (action === PushHistoryAction) {
          history.pushState(null, '', href)
        } else if (action === ReplaceHistoryAction) {
          // Back to the same page right before, rather than a copy of it in place of the current one:
          // the location then comes with the traversal
          if (goBackTo(href)) {
            return
          }

          history.replaceState(null, '', href)
        }
      }

      $location(nextLocation)
    }
  }
  const update = action((
    nextLocation: Location,
    run: Navigation<R>['transition']
  ) => {
    const prevLocation = $location()

    // Always update if there is a hash (to allow scrolling to anchors on the same page)
    if (prevLocation.href !== nextLocation.href || nextLocation.hash) {
      run(commit, match(nextLocation), prevLocation)
    }
  })
  const navigation: Navigation<R> = {
    routes,
    transition,
    $canGoBack: computed(() => {
      // The Navigation API is not reactive: the location comes with every change of the history
      $location()

      return Boolean(window.navigation?.canGoBack)
    }),
    back: action(() => navigation.transition(() => history.back(), null, $location())),
    forward: action(() => navigation.transition(() => history.forward(), null, $location())),
    push: to => update(updateLocation(location, to, PushHistoryAction), navigation.transition),
    replace: to => update(updateLocation(location, to, ReplaceHistoryAction), navigation.transition),
    reload() {
      location.reload()
    }
  }

  onMount($location, () => {
    // What has already happened in the browser is not asked about
    const sync = (event?: unknown) => update(createLocation(location, event ? PopHistoryAction : null), transition)

    sync()

    window.addEventListener('popstate', sync)

    return () => {
      window.removeEventListener('popstate', sync)
    }
  })

  return [record(readonly($location)), navigation]
}

/**
 * Creates a virtual navigation instance with route matching.
 * @param initialPath - Initial path for the virtual navigation (default: '/').
 * @param routes - Routes object defining path patterns.
 * @returns Tuple of current location signal and navigation methods object.
 */
/* @__NO_SIDE_EFFECTS__ */
export function virtualNavigation<const R extends Routes = {}>(
  initialPath = '/',
  routes: R = {} as R
): [RouteLocationRecord<R>, Navigation<R>] {
  const match = createRouteMatcher(routes)
  const history = [match(createLocation(parseInitialHref(initialPath)))]
  const $location = mountable(signal(history[0]))
  let index = 0
  const go = (steps: number) => {
    const location = history[index + steps]

    if (location) {
      index += steps
      $location({
        ...location,
        action: PopHistoryAction
      })
    }
  }
  const back = () => go(-1)
  const forward = () => go(1)
  const commit = (nextLocation: RouteLocation<R> | null) => {
    if (nextLocation) {
      const { href } = nextLocation

      // As in the browser navigation, a link to the anchor that the page is at adds no entry
      if (nextLocation.action === PushHistoryAction && href !== $location().href) {
        history.length = ++index
      } else if (history[index - 1]?.href === href) {
        // Back to the same page right before, as the browser navigation does
        return back()
      }

      $location(history[index] = nextLocation)
    }
  }
  const update = action((
    to: string | UrlUpdate,
    action: HistoryAction
  ) => {
    const prevLocation = $location()
    const nextLocation = updateLocation(prevLocation, to, action)

    // Always update if there is a hash (to allow scrolling to anchors on the same page)
    if (prevLocation.href !== nextLocation.href || nextLocation.hash) {
      navigation.transition(commit, match(nextLocation), prevLocation)
    }
  })
  const navigation: Navigation<R> = {
    routes,
    transition,
    $canGoBack: computed(() => {
      // The history is not reactive: the location comes with every change of it
      $location()

      return index > 0
    }),
    back: action(() => navigation.transition(back, null, $location())),
    forward: action(() => navigation.transition(forward, null, $location())),
    push: to => update(to, PushHistoryAction),
    replace: (to, permanent) => update(to, permanent ? PermanentReplaceHistoryAction : ReplaceHistoryAction),
    reload() { /* No document to load again */ }
  }

  return [record(readonly($location)), navigation]
}
