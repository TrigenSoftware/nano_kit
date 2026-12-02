import type { Form } from '@nano_kit/form'
import type {
  GenericEventHandler,
  Ref,
  RefCallback,
  SubmitEventHandler
} from 'preact'
import {
  useEffect,
  useRef
} from 'preact/hooks'
import { useSignal } from '@nano_kit/preact'
import { chain } from './utils.js'

/**
 * The props of a form element the hook puts its own before.
 */
export interface FormHandlers {
  ref?: Ref<HTMLFormElement> | undefined
  onSubmit?: SubmitEventHandler<HTMLFormElement> | undefined
  onReset?: GenericEventHandler<HTMLFormElement> | undefined
}

/**
 * What the hook gives to a form element.
 */
export interface FormProps {
  ref: RefCallback<HTMLFormElement>
  noValidate: true
  'aria-busy': boolean
  onSubmit: SubmitEventHandler<HTMLFormElement>
  onReset: GenericEventHandler<HTMLFormElement>
}

/**
 * Bind a form to a form element: a submit of the element is an attempt of the form, a reset of the element
 * resets the form, and the element tells while a submit is going. Once an attempt is over, focus goes to
 * the first control that asks for a fix.
 * @param form - The form.
 * @param props - Props to pass to the form element. A handler among them is called after the one of the hook.
 * @param args - Arguments a submit of the element goes with, for a form whose handler takes them.
 * @returns A tuple of the props of the form element, the message of the error of the last attempt,
 * whether a submit is going and the count of attempts.
 */
export function useForm<A extends unknown[], P extends object = object>(
  form: Form<A>,
  props?: P & FormHandlers,
  ...args: A
) {
  const [actions, $error, $submitting, $attempt] = form
  const error = useSignal($error)
  const submitting = useSignal($submitting)
  const attempt = useSignal($attempt)
  const elementRef = useRef<HTMLFormElement | null>(null)
  const seenRef = useRef(attempt)
  const ref = props?.ref

  useEffect(() => {
    // An attempt that was over before the form was shown moves no focus
    if (seenRef.current !== attempt) {
      seenRef.current = attempt
      elementRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }, [attempt])

  return [
    {
      ...props as P,
      ref(element) {
        elementRef.current = element

        // The ref that came with the props gets the element too
        if (typeof ref === 'function') {
          ref(element)
        } else if (ref) {
          ref.current = element
        }
      },
      noValidate: true,
      'aria-busy': submitting,
      onSubmit: chain((event) => {
        event.preventDefault()
        void actions.submit(...args)
      }, props?.onSubmit),
      // The controls show the values of the fields: the element has nothing of its own to reset
      onReset: chain((event) => {
        event.preventDefault()
        actions.reset()
      }, props?.onReset)
    } as P & FormProps,
    error,
    submitting,
    attempt
  ] as const
}
