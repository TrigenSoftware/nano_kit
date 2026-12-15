'use client'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore
} from 'react'
import {
  type Signalish,
  noop,
  signal,
  toAccessor
} from '@nano_kit/store'
import {
  useSignal,
  signalHook,
  injectHook
} from '@nano_kit/react'
import {
  type Navigation,
  type Routes,
  Location$,
  Navigation$,
  Paths$,
  Title$,
  blocker
} from '@nano_kit/router'

/**
 * Subscribe to the current route location from the injection context.
 * @returns Current route location
 */
export const useLocation = /* @__PURE__ */ signalHook(injectHook(Location$))

/**
 * Get the navigation API from the injection context.
 * @returns Navigation API
 */
export const useNavigation = /* @__PURE__ */ injectHook(Navigation$)

/**
 * Get the paths object built from the routes from the injection context.
 * @returns Object with path generators for each route
 */
export const usePaths = /* @__PURE__ */ injectHook(Paths$)

// The snapshots below differ only between the server and the client, there is nothing to subscribe to
function subscribeToNothing() {
  return noop
}

/**
 * Subscribe to whether back navigation is possible from the injection context.
 * The server knows no history, so it is false there and while the page hydrates, as in the server markup, and updates right after.
 * @returns True if back navigation is possible, false otherwise.
 */
export function useCanGoBack() {
  const canGoBack = useSignal(useNavigation().$canGoBack)
  const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false)

  return canGoBack && hydrated
}

/**
 * Subscribe to the title of the current page from the injection context.
 * @returns Current page title, or an empty string while the head has none
 */
export const useTitle = /* @__PURE__ */ signalHook(injectHook(Title$))

/**
 * Block leaving the page: while the condition is met, a transition to another page is held until it is answered.
 * A transition within the same path, such as a change of the search params or the hash, is not held.
 * A held transition goes on by itself once the condition is not met anymore, so a form can be saved and left in one handler.
 * @param navigation - Router navigation object.
 * @param when - Condition to hold transitions, a value or a signal.
 * @returns Tuple of whether a transition is held, a function to go on with it and a function to stay on the page.
 */
export function useNavigationBlocker<R extends Routes = Routes>(
  navigation: Navigation<R>,
  when: Signalish<boolean>
): [
  blocked: boolean,
  proceed: () => void,
  cancel: () => void
] {
  const value = useSignal(useMemo(() => toAccessor(when), [when]))
  const $when = useMemo(() => signal(value), [])
  const [$blocked, proceed, cancel, listen] = useMemo(() => blocker(navigation, $when), [navigation])
  const blocked = useSignal($blocked)

  useEffect(() => $when(value), [value])
  // Stops along with the page: a passive effect would live on for a while and hold a redirect of the next one
  useLayoutEffect(listen, [listen])

  // A transition right after the condition changed, before this render, is held by the old value:
  // there is nothing to ask about, the effect above lets it go on
  return [blocked && value, proceed, cancel]
}

/**
 * Block leaving the page, see `useNavigationBlocker`.
 * Should be used inside injection context with navigation provided.
 * @param when - Condition to hold transitions, a value or a signal.
 * @returns Tuple of whether a transition is held, a function to go on with it and a function to stay on the page.
 */
export function useBlocker(when: Signalish<boolean>) {
  return useNavigationBlocker(useNavigation(), when)
}
