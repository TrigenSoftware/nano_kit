import {
  type FalsyValue,
  isFunction
} from '@nano_kit/store'
import type {
  SetValidator,
  Validator
} from './field.js'
import { $each } from './fields.js'
import { onThrow } from './form.js'

/**
 * A validator that tells nothing of a value: it reads what a handler of a form throws.
 */
interface Refusal extends SetValidator {
  /**
   * Read what a handler has thrown.
   */
  r?: (error: unknown) => unknown
}

// Each field tells what its refusals read of the error, as it tells what its validators read of its value
function take(fields: unknown, error: unknown) {
  let taken = false

  $each(fields, ($field) => {
    let found: readonly unknown[] = []

    for (const validate of $field.node.v) {
      const read = (validate as Refusal).r
      const errors = read?.(error)

      if (errors) {
        found = found.concat(errors)
      }
    }

    // Refusals may read the same error: it is told once
    if (found.length) {
      $field.$errors([...new Set(found)])
      taken = true
    }
  })

  return taken
}

/**
 * Create a refusal: what a handler of a form throws that a field takes as its error. Only a server knows
 * of such an error, as an address that is taken. A field takes the error, and the form tells nothing of
 * it, as it would tell an error no field has taken. The refusal tells nothing of the value of a field,
 * so it stands among its validators, and its errors are in the type of the field.
 * @param code - The message of a thrown error the field takes, and the error it tells.
 * @returns The refusal.
 */
export function refused<const C extends string>(code: C): Validator<unknown, C>

/**
 * Create a refusal: what a handler of a form throws that a field takes as its error. Only a server knows
 * of such an error, as an address that is taken. A field takes the error, and the form tells nothing of
 * it, as it would tell an error no field has taken. The refusal tells nothing of the value of a field,
 * so it stands among its validators, and its errors are in the type of the field.
 * @param code - A pattern the message of a thrown error the field takes matches, and the field tells the message.
 * @returns The refusal.
 */
export function refused(code: RegExp): Validator<unknown, string>

/**
 * Create a refusal: what a handler of a form throws that a field takes as its error. Only a server knows
 * of such an error, as an address that is taken. A field takes the error, and the form tells nothing of
 * it, as it would tell an error no field has taken. The refusal tells nothing of the value of a field,
 * so it stands among its validators, and its errors are in the type of the field.
 * @param code - The message of a thrown error the field takes, or a pattern it matches.
 * @param error - The error the field tells.
 * @returns The refusal.
 */
export function refused<const E>(code: string | RegExp, error: E): Validator<unknown, E>

/**
 * Create a refusal: what a handler of a form throws that a field takes as its error. Only a server knows
 * of such an error, as an address that is taken. A field takes the error, and the form tells nothing of
 * it, as it would tell an error no field has taken. The refusal tells nothing of the value of a field,
 * so it stands among its validators, and its errors are in the type of the field.
 * @param read - Gets what was thrown and tells the errors the field takes from it: an error, a list of
 * errors or anything falsy.
 * @returns The refusal.
 */
export function refused<const E>(read: (error: unknown) => E | readonly E[] | FalsyValue): Validator<unknown, E>

/* @__NO_SIDE_EFFECTS__ */
export function refused(read: unknown, error?: unknown): Validator {
  // It tells nothing of a value. Each refusal is a function of its own, as it carries its own read
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const refusal: Refusal = () => undefined

  refusal.r = isFunction(read)
    ? read
    : (thrown) => {
      // An error is read by its message, as a form tells it
      const message = (thrown as Error | null | undefined)?.message

      return typeof message === 'string'
        && (read instanceof RegExp ? read.test(message) : message === read)
        // With no error of its own the field tells the message
        && (error ?? message)
    }

  // A set of fields keeps it as it is
  refusal.b = () => refusal
  // Forms learn to hand errors to fields once a refusal is there
  onThrow(take)

  return refusal
}
