import {
  type Accessor,
  type AnyFn,
  type ReadableSignal,
  type WritableSignal,
  action,
  batch,
  signal
} from '@nano_kit/store'
import {
  type Values,
  invalid,
  reset,
  unmark,
  validate,
  values
} from './fields.js'

// Hands what a handler has thrown to the fields that take it, and tells whether any has. It is
// there once a refusal has been created, so a form of fields with none carries none of it
let throwCallback: ((fields: unknown, error: unknown) => unknown) | undefined

/**
 * Let forms hand what a handler throws to the fields whose refusals take it.
 * @param callback - Hands the error to the fields and tells whether any has taken it.
 */
export function onThrow(callback: (fields: unknown, error: unknown) => unknown) {
  throwCallback = callback
}

/**
 * A form: the actions, the message of the error of the last attempt, whether a submit is going
 * and the count of attempts.
 */
export type Form<A extends unknown[] = []> = readonly [
  actions: {
    /**
     * Check the fields and hand over what was read from them. A call during a submit does nothing.
     * @param args - Arguments for the handler, after what was read.
     * @returns Whether the handler has not thrown and no field has errors.
     */
    submit(...args: A): Promise<boolean>
    /**
     * Put the fields back to their initial values, drop their errors and the error of the last attempt.
     */
    reset(): void
    /**
     * Drop the marks of the checks of the fields, their errors with them, and the error of the last
     * attempt, keeping the values: the form stands as before its first check, with what was typed.
     */
    unmark(): void
  },
  $error: WritableSignal<string | null>,
  $submitting: ReadableSignal<boolean>,
  $attempt: ReadableSignal<number>
]

/**
 * Create a form: a submit of fields that checks them first.
 * @param fields - Fields structure.
 * @param onSubmit - Gets the values of the fields and the arguments of the submit. It tells a failure by throwing.
 * The values are the same object until a field changes, so it is not for the handler to change.
 * @returns A tuple of the actions, the message of the error of the last attempt, whether a submit is going and the count of attempts.
 */
export function form<S, A extends unknown[] = []>(
  fields: S,
  // TypeScript learns a structure with fields created in place after its first look
  // at the handler: until the structure is known, any handler is let through
  onSubmit: (values: NoInfer<unknown extends S ? any : Values<S>>, ...args: A) => unknown
): Form<A>

/**
 * Create a form: a submit of fields that checks them first.
 * @param fields - Fields structure.
 * @param read - Tells what to hand over: it gets the fields once and gives a signal that is read at a submit.
 * `values` hands over all the values, `changes` the changed ones, a function of one's own what it makes of the fields.
 * @param onSubmit - Gets what was read and the arguments of the submit. It tells a failure by throwing.
 * @returns A tuple of the actions, the message of the error of the last attempt, whether a submit is going and the count of attempts.
 */
export function form<S, V, A extends unknown[] = []>(
  fields: S,
  read: (fields: S) => Accessor<V>,
  onSubmit: (values: V, ...args: A) => unknown
): Form<A>

/* @__NO_SIDE_EFFECTS__ */
export function form(
  fields: unknown,
  read: AnyFn,
  onSubmit?: AnyFn
): Form<unknown[]> {
  const $values = (onSubmit ? read : values)(fields) as Accessor<unknown>
  const handler = onSubmit || read
  const $invalid = invalid(fields)
  const $error = signal<string | null>(null)
  const $submitting = signal(false)
  const $attempt = signal(0)
  // An attempt is over: its outcome is told, and it is counted
  const settle = (failed?: boolean, error?: unknown) => {
    batch(() => {
      // An error is told by its message, as the queries of the kit tell theirs
      $error((error as Error | undefined)?.message ?? null)
      $submitting(false)
      $attempt($attempt() + 1)
    })

    // A handler may have given a field an error
    return !failed && $invalid() === undefined
  }

  return [
    {
      submit: action(async (...args: unknown[]) => {
        // The marks of the fields and the outcome get to a view at once
        if ($submitting() || !batch(() => validate(fields) || settle(true))) {
          return false
        }

        try {
          const result: unknown = handler($values(), ...args)

          // A handler that answers at once shows no waiting
          if (result instanceof Promise) {
            $submitting(true)
            await result
          }
        } catch (error) {
          // An error a field has taken is the field's: told there, it is not told again by the form
          return batch(() => settle(true, throwCallback?.(fields, error) ? undefined : error))
        }

        return settle()
      }),
      reset() {
        batch(() => {
          reset(fields)
          $error(null)
        })
      },
      unmark() {
        batch(() => {
          unmark(fields)
          $error(null)
        })
      }
    },
    $error,
    $submitting,
    $attempt
  ]
}
