import {
  type AnySignal,
  type AnyAccessor,
  type MaybeDestroy,
  type AccessorValue,
  type Mountable,
  onMounted,
  effect,
  untracked
} from 'agera'

function onStartStop(
  $signal: Mountable<AnySignal>,
  startstop: boolean,
  listener: () => MaybeDestroy
) {
  let destroy: MaybeDestroy

  return onMounted(
    $signal,
    mounted => destroy = mounted === startstop
      ? listener()
      : (destroy?.(), undefined)
  )
}

/**
 * Listen to signal start.
 * @param $signal - The signal to listen to.
 * @param listener - The listener function that returns a destroy function.
 * @returns Function to stop listening.
 */
export function onStart(
  $signal: Mountable<AnySignal>,
  listener: () => MaybeDestroy
) {
  return onStartStop($signal, true, listener)
}

/**
 * Listen to signal stop.
 * @param $signal - The signal to listen to.
 * @param listener - The listener function that returns a destroy function.
 * @returns Function to stop listening.
 */
export function onStop(
  $signal: Mountable<AnySignal>,
  listener: () => MaybeDestroy
) {
  return onStartStop($signal, false, listener)
}

export const STORE_UNMOUNT_DELAY = 1000

interface Mount {
  // The teardown that the listener has returned
  d?: MaybeDestroy
  // The timer of the last delayed unmount, until it fires: without one, a mount starts the listener
  t?: ReturnType<typeof setTimeout>
}

function unmount(mount: Mount) {
  const teardown = mount.d

  // Before the call: a mount from within the teardown starts the listener anew
  mount.t = mount.d = undefined
  teardown?.()
}

/**
 * Listen to signal mount and unmount.
 * Unmount is delayed to avoid rapid mount/unmount cycles.
 * @param $signal - The signal to listen to.
 * @param listener - The mount listener function that returns an unmount listener.
 * @returns Function to stop listening.
 */
export function onMount(
  $signal: Mountable<AnySignal>,
  listener: () => MaybeDestroy
) {
  // The timer takes only this: a closure would hold the listener too, and through it the store,
  // so a server would keep the data of every request for a second after its end
  const mount: Mount = {}

  return onMounted($signal, (mounted) => {
    if (mounted) {
      // A pending teardown is the listener still being alive: cancel it
      // instead of starting a second one
      if (mount.t) {
        clearTimeout(mount.t)
      } else {
        mount.d = listener()
      }
    } else {
      mount.t = setTimeout(unmount, STORE_UNMOUNT_DELAY, mount)
    }
  })
}

/**
 * Start the signal and keep it alive.
 * @param $signal - The signal to keep alive.
 * @returns Function to stop keeping the signal alive.
 */
export function start($signal: AnyAccessor) {
  return effect(() => {
    $signal()
  })
}

/**
 * Start and stop the signal immediately if it's not started.
 * @param $signal - The signal to execute.
 * @returns The signal.
 */
export function exec<T extends AnyAccessor>($signal: T): AccessorValue<T> {
  start($signal)()

  return untracked($signal)
}

