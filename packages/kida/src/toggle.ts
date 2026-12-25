import {
  type WritableSignal,
  type ReadableSignal,
  type ComputedNode,
  type Accessor,
  type NewValue,
  NoneFlag,
  WritableMode,
  computedOper,
  createSignal,
  isWritable,
  nextValue
} from 'agera'
import type {
  Primitive,
  Signalish
} from './types.js'
import { $get } from './internals/index.js'

// The state and the value live on the node, as the parent and the key of a
// child do: nothing here allocates a closure per signal
interface ToggleNode extends ComputedNode {
  /**
   * Signal of an array or of one value.
   */
  s: WritableSignal<unknown>
  /**
   * Value to toggle, static or reactive.
   */
  v: unknown
}

// An array in the signal is always the list of the values that are on, so one
// value is a primitive. Arrays alone could be turned down only by a conditional
// type, and a generic component could not pass its own `T` through it
function isOn(state: unknown, value: unknown) {
  return Array.isArray(state) ? state.includes(value) : state === value
}

function toggleCompute(this: ToggleNode) {
  return isOn(this.s(), $get(this.v))
}

function toggleOper(this: ToggleNode, ...value: [NewValue<boolean>]) {
  if (value.length) {
    this.s((state: unknown) => {
      const item = $get(this.v)
      const on = isOn(state, item)

      if (nextValue(on, value[0]) === on) {
        return state
      }

      if (Array.isArray(state)) {
        return on
          ? (state as unknown[]).filter(another => another !== item)
          : [...state as unknown[], item]
      }

      return on ? undefined : item
    })
  } else {
    return computedOper.call(this)
  }
}

/**
 * Get writable signal of whether the array signal includes the value.
 * Writing `true` adds the value to the end, and writing `false` removes it.
 * @param $array - The array signal.
 * @param value - The value to toggle.
 * @returns The writable signal of whether the array includes the value.
 */
export function toggleOf<T>(
  $array: WritableSignal<T[]>,
  value: Signalish<NoInfer<T>>
): WritableSignal<boolean>

/**
 * Get writable signal of whether the signal holds the value.
 * Writing `true` sets the value, and writing `false` clears it to `undefined`.
 * Where the type of the signal has no `undefined`, only `true` can be written.
 * @param $value - The signal of one value, a primitive.
 * @param value - The value to toggle.
 * @returns The writable signal of whether the signal holds the value.
 */
export function toggleOf<T extends Primitive>(
  $value: WritableSignal<T>,
  value: Signalish<NoInfer<T>>
): undefined extends T ? WritableSignal<boolean> : ((value: true) => void) & ReadableSignal<boolean>

/**
 * Get readable signal of whether the array signal includes the value.
 * @param $array - The array signal.
 * @param value - The value to look for.
 * @returns The readable signal of whether the array includes the value.
 */
export function toggleOf<T>(
  $array: Accessor<T[]>,
  value: Signalish<NoInfer<T>>
): ReadableSignal<boolean>

/**
 * Get readable signal of whether the signal holds the value.
 * @param $value - The signal of one value, a primitive.
 * @param value - The value to look for.
 * @returns The readable signal of whether the signal holds the value.
 */
export function toggleOf<T extends Primitive>(
  $value: Accessor<T>,
  value: Signalish<NoInfer<T>>
): ReadableSignal<boolean>

/* @__NO_SIDE_EFFECTS__ */
export function toggleOf($state: Accessor<unknown>, value: unknown) {
  const writable = isWritable($state)

  // The mode is set in the literal for the reason `child` gives
  return createSignal(writable ? toggleOper : computedOper, {
    value: undefined,
    subs: undefined,
    subsTail: undefined,
    deps: undefined,
    depsTail: undefined,
    flags: NoneFlag,
    modes: writable ? WritableMode : NoneFlag,
    compute: toggleCompute,
    s: $state,
    v: value
  } as unknown as ToggleNode)
}
