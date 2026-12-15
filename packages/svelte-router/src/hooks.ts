import { onMount } from 'svelte'
import {
  type Accessor,
  type ReadableSignal,
  computed,
  signal
} from '@nano_kit/store'
import { getInject } from '@nano_kit/svelte'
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
 * Get the current route location from the injection context.
 * @returns Current route location signal.
 */
export function getLocation() {
  return getInject(Location$)
}

/**
 * Get the navigation API from the injection context.
 * @returns Navigation API.
 */
export function getNavigation() {
  return getInject(Navigation$)
}

/**
 * Get the paths object built from the routes from the injection context.
 * @returns Object with path generators for each route.
 */
export function getPaths() {
  return getInject(Paths$)
}

/**
 * Get the "can go back" signal from the injection context.
 * The server knows no history, so it is false there and until the component mounts, as in the server markup, and updates right after.
 * @returns Signal that returns true if back navigation is possible, false otherwise.
 */
export function getCanGoBack() {
  const { $canGoBack } = getNavigation()
  const $mounted = signal(false)

  onMount(() => $mounted(true))

  return computed(() => $canGoBack() && $mounted())
}

/**
 * Get the title signal of the current page from the injection context.
 * @returns Signal containing the current page title, or an empty string while the head has none.
 */
export function getTitle() {
  return getInject(Title$)
}

/**
 * Block leaving the page: while the condition is met, a transition to another page is held until it is answered.
 * A transition within the same path, such as a change of the search params or the hash, is not held.
 * A held transition goes on by itself once the condition, a signal, is not met anymore, so a form can be saved and left in one handler.
 * @param navigation - Router navigation object.
 * @param $when - Condition to hold transitions, a signal or a getter of a rune.
 * @returns Tuple of the signal whether a transition is held, a function to go on with it and a function to stay on the page.
 */
export function getNavigationBlocker<R extends Routes = Routes>(
  navigation: Navigation<R>,
  $when: Accessor<boolean>
): [
  $blocked: ReadableSignal<boolean>,
  proceed: () => void,
  cancel: () => void
] {
  const [$blocked, proceed, cancel, listen] = blocker(navigation, $when)

  onMount(listen)

  return [$blocked, proceed, cancel]
}

/**
 * Block leaving the page, see `getNavigationBlocker`.
 * Should be used inside injection context with navigation provided.
 * @param $when - Condition to hold transitions, a signal or a getter of a rune.
 * @returns Tuple of the signal whether a transition is held, a function to go on with it and a function to stay on the page.
 */
export function getBlocker($when: Accessor<boolean>) {
  return getNavigationBlocker(getNavigation(), $when)
}
