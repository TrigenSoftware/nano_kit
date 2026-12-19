import {
  type Accessor,
  type Destroy,
  type ReadableSignal,
  action,
  effect,
  readonly,
  signal
} from '@nano_kit/store'
import type { Routes } from './types.js'
import {
  type Navigation,
  PassedTraversalInfo
} from './navigation.js'
import { removeTrailingSlash } from './utils.js'

/**
 * Takes a way to leave the page to go on with later.
 * @returns Whether it is held.
 */
type Hold = (go: () => void) => boolean

export type Blocker = [
  $blocked: ReadableSignal<boolean>,
  proceed: () => void,
  cancel: () => void,
  listen: () => Destroy
]

// The blockers that listen at the moment
const holdsByNavigation = /* @__PURE__ */ new WeakMap<object, Hold[]>()
// A redirect right from the page a held transition goes on to is not asked about
let passing = false

// A navigation is wrapped once, for all of its blockers: they stop in any order, and only one of them asks
function wrapNavigation<R extends Routes>(navigation: Navigation<R>) {
  const { transition } = navigation
  const native = window.navigation
  const holds: Hold[] = []
  const isHeld: Hold = go => holds.some(hold => hold(go))

  navigation.transition = (fn, nextLocation, prevLocation) => {
    const go = () => transition(fn, nextLocation, prevLocation)
    const leaving = nextLocation
      ? nextLocation.pathname !== prevLocation.pathname
      // Where `back` and `forward` lead is known to the `navigate` event below, if there is one
      : !native

    if (!leaving || !isHeld(go)) {
      go()
    }
  }

  native?.addEventListener('navigate', (event) => {
    const { destination } = event

    if (
      event.navigationType === 'traverse'
      && event.cancelable
      && event.info !== PassedTraversalInfo
      && removeTrailingSlash(new URL(destination.url).pathname) !== removeTrailingSlash(location.pathname)
      // In a task of its own: an answer may come at once, as that of `confirm()`, and Chrome rejects
      // a traversal that starts in the task of the canceled one
      && isHeld(() => setTimeout(() => native.traverseTo(destination.key, {
        info: PassedTraversalInfo
      })))
    ) {
      event.preventDefault()
    }
  })

  holdsByNavigation.set(navigation, holds)

  return holds
}

/**
 * Creates a blocker of leaving the page: while the condition is met, a transition to another page is held until it is answered.
 * A transition within the same path, such as a change of the search params or the hash, is not held.
 * A held transition goes on by itself once the condition, a signal, is not met anymore.
 *
 * The back and forward buttons of the browser are held through the Navigation API and are not where it is missing.
 * A browser also lets them through if the user has not interacted with the page since the last time.
 * Closing or reloading the tab is asked about by the browser itself.
 * @param navigation - Router navigation object.
 * @param $when - Condition to hold transitions, read on every transition.
 * @returns Tuple of the signal whether a transition is held, functions to go on with it and to stay on the page, and a function to start listening that returns a cleanup function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function blocker<R extends Routes = Routes>(
  navigation: Navigation<R>,
  $when: Accessor<boolean>
): Blocker {
  const $blocked = signal(false)
  let goOn: () => void
  const hold: Hold = (go) => {
    const holding = !passing && $when()

    if (holding) {
      goOn = go
      $blocked(true)
    }

    return holding
  }
  const cancel = () => $blocked(false)
  const proceed = action(() => {
    // Nothing is held on the second click of a double one
    if ($blocked()) {
      cancel()
      passing = true

      try {
        goOn()
      } finally {
        passing = false
      }
    }
  })
  const listen = () => {
    const holds = holdsByNavigation.get(navigation) ?? wrapNavigation(navigation)
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if ($when()) {
        event.preventDefault()
      }
    }

    holds.push(hold)
    window.addEventListener('beforeunload', onBeforeUnload)

    const stop = effect(() => {
      if (!$when()) {
        proceed()
      }
    })

    return () => {
      stop()
      holds.splice(holds.indexOf(hold), 1)
      window.removeEventListener('beforeunload', onBeforeUnload)
      cancel()
    }
  }

  return [readonly($blocked), proceed, cancel, listen]
}
