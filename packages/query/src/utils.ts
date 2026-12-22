/**
 * Compose two functions into one that calls both with the same arguments.
 * @internal
 * @param prevFn - The function to call first, if there is any.
 * @param fn - The function to call next.
 * @returns The composed function. It gives what the second one has given.
 */
/* @__NO_SIDE_EFFECTS__ */
export function addFn<A extends unknown[], R>(
  prevFn: ((...args: A) => void) | undefined,
  fn: (...args: A) => R
) {
  return prevFn
    ? (...args: A) => {
      prevFn(...args)

      return fn(...args)
    }
    : fn
}
