import type { Form } from '@nano_kit/form'
import type {
  EventHandler,
  FormEventHandler
} from 'svelte/elements'
import { tick } from 'svelte'
import { createAttachmentKey } from 'svelte/attachments'
import {
  computed,
  effect
} from '@nano_kit/store'
import { chain } from './utils.js'

type SubmitEventHandler = EventHandler<SubmitEvent, HTMLFormElement>

type ResetEventHandler = FormEventHandler<HTMLFormElement>

/**
 * The handlers of a form element the function puts its own before, and the callback it keeps to itself.
 */
export interface FormHandlers {
  onsubmit?: SubmitEventHandler | null | undefined
  onreset?: ResetEventHandler | null | undefined
  /**
   * Called once an attempt the element has started has passed, for what the view does then.
   * It does not get to the element.
   */
  onsuccess?: (() => void) | null | undefined
}

/**
 * What the function gives to a form element.
 */
export interface FormProps {
  novalidate: true
  onsubmit: SubmitEventHandler
  onreset: ResetEventHandler
}

/**
 * Bind a form to a form element: a submit of the element is an attempt of the form, and a reset of the element
 * resets the form. Once an attempt is over, focus goes to the first control that asks for a fix.
 * @param form - The form.
 * @param props - Props to pass to the form element. A handler among them is called after the one of the binding.
 * `onsuccess` among them is called once an attempt the element has started has passed.
 * @param args - Arguments a submit of the element goes with, for a form whose handler takes them.
 * @returns A tuple of the signal with the props of the form element and the signals of the form: the message
 * of the error of the last attempt, whether a submit is going and the count of attempts.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getForm<A extends unknown[], P extends object = object>(
  form: Form<A>,
  props = {} as P & FormHandlers,
  ...args: A
) {
  const [actions, $error, $submitting, $attempt] = form
  const key = createAttachmentKey()
  const {
    onsubmit: givenSubmit,
    onreset: givenReset,
    onsuccess,
    ...given
  } = props
  const onsubmit = chain<Parameters<SubmitEventHandler>>((event) => {
    event.preventDefault()
    void actions.submit(...args).then(passed => passed && onsuccess?.())
  }, givenSubmit ?? undefined)
  // The controls show the values of the fields: the element has nothing of its own to reset
  const onreset = chain<Parameters<ResetEventHandler>>((event) => {
    event.preventDefault()
    actions.reset()
  }, givenReset ?? undefined)
  const attach = (element: HTMLFormElement) => {
    // An attempt that was over before the form was shown moves no focus
    let seen = $attempt()

    return effect(() => {
      const attempt = $attempt()

      if (seen !== attempt) {
        seen = attempt
        // The controls learn of their errors with the next update of Svelte
        void tick().then(() => element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      }
    })
  }

  return [
    computed<Omit<P, 'onsuccess'> & FormProps>(() => ({
      ...given as Omit<P, 'onsuccess'>,
      [key]: attach,
      novalidate: true,
      onsubmit,
      onreset
    })),
    $error,
    $submitting,
    $attempt
  ] as const
}
