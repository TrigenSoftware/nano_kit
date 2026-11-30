/**
 * Make a handler that calls the handler of a hook and then the one that came with the props.
 * @param own - The handler of the hook.
 * @param given - The handler that came with the props.
 * @returns The handler.
 */
export function chain<A extends unknown[]>(
  own: (...args: A) => void,
  given: ((...args: A) => void) | undefined
) {
  return given
    ? (...args: A) => {
      own(...args)
      given(...args)
    }
    : own
}
