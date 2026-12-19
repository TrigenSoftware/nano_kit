/**
 * Compose two functions into one that calls both with the same arguments.
 * @internal
 * @param prevFn - The function to call first, if there is any.
 * @param fn - The function to call next.
 * @returns The composed function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function addFn<A extends unknown[]>(
  prevFn: ((...args: A) => void) | undefined,
  fn: (...args: A) => void
) {
  return prevFn
    ? (...args: A) => {
      prevFn(...args)
      fn(...args)
    }
    : fn
}
