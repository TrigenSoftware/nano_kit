import type {
  AnyFn,
  EmptyValue
} from '@nano_kit/store'
import type { ArrayItem } from './array.type.js'

/**
 * Append a value to an array-like cache value.
 * @param array - Previous array or empty value.
 * @param value - Value to append.
 * @returns New array with the value appended, or a single-value array when input is empty.
 */
/* @__NO_SIDE_EFFECTS__ */
export function append<A extends unknown[] | EmptyValue>(
  array: A,
  value: ArrayItem<A>
) {
  return [...(array || []) as [], value] as A
}

/**
 * Prepend a value to an array-like cache value.
 * @param array - Previous array or empty value.
 * @param value - Value to prepend.
 * @returns New array with the value prepended, or a single-value array when input is empty.
 */
/* @__NO_SIDE_EFFECTS__ */
export function prepend<A extends unknown[] | EmptyValue>(
  array: A,
  value: ArrayItem<A>
) {
  return [value, ...(array || []) as []] as A
}

/**
 * Remove values matching the predicate from an array-like cache value.
 * @param array - Previous array or empty value.
 * @param what - Predicate that returns true for values to remove.
 * @returns Filtered array, or the empty value when input is empty.
 */
/* @__NO_SIDE_EFFECTS__ */
export function drop<A extends unknown[] | EmptyValue>(
  array: A,
  what: (value: ArrayItem<A>, index: number) => boolean
) {
  return (array ? array.filter((value, index) => !what(value as ArrayItem<A>, index)) : array) as A
}

/**
 * Put values removed with `drop` back at their previous indexes in the current array.
 * It is the `undo` of a removal for `$data`: unlike a plain revert, it keeps what was written since.
 * An array that holds a matching value again stays as it is, so nothing comes back twice.
 * @param array - Current array or empty value.
 * @param prev - Array before the removal or empty value.
 * @param what - Predicate that returns true for removed values.
 * @returns Array with the values back, or the input array when there is nothing to put back.
 */
/* @__NO_SIDE_EFFECTS__ */
export function restore<A extends unknown[] | EmptyValue>(
  array: A,
  prev: A,
  what: (value: ArrayItem<A>) => boolean
) {
  return (array && prev && !array.some(what as AnyFn)
    ? prev.reduce<unknown[]>(
      (next, value, index) => (what(value as ArrayItem<A>) ? next.toSpliced(index, 0, value) : next),
      array
    )
    : array) as A
}

/**
 * Map values in an array-like cache value.
 * @param array - Previous array or empty value.
 * @param callback - Value mapper.
 * @returns Mapped array, or the empty value when input is empty.
 */
/* @__NO_SIDE_EFFECTS__ */
export function map<A extends unknown[] | EmptyValue>(
  array: A,
  callback: (value: ArrayItem<A>, index: number) => ArrayItem<A>
) {
  return (array ? array.map(callback as AnyFn) : array) as A
}

/**
 * Sort an array-like cache value.
 * @param array - Previous array or empty value.
 * @param compare - Item comparison function.
 * @returns Sorted array copy, or the empty value when input is empty.
 */
/* @__NO_SIDE_EFFECTS__ */
export function sort<A extends unknown[] | EmptyValue>(
  array: A,
  compare: (a: ArrayItem<A>, b: ArrayItem<A>) => number
) {
  return (array ? array.toSorted(compare as AnyFn) : array) as A
}
