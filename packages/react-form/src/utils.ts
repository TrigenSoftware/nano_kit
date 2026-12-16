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

/**
 * Move focus to the first control of a form that asks for a fix, in the order of the markup.
 * @param element - The form element.
 */
export function focusInvalid(element: HTMLFormElement) {
  const root = element.getRootNode() as ParentNode
  const controls = [...root.querySelectorAll<HTMLInputElement>('[aria-invalid="true"]')]

  // A control can stand outside its form element, tied to it by the `form` attribute.
  // What is no control to the browser, like an editor, belongs to the form element it stands in
  controls.find(control => (control.form ?? control.closest('form')) === element)?.focus()
}
