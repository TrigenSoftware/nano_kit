import type { EmptyValue } from '@nano_kit/store'
import type { Validator } from './field.js'

// The rule of the HTML Standard, the one `<input type="email">` checks with
const emailRule = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

// Nothing was entered: no value, an unticked box, a number that is not one, an empty list, a string of spaces
function isEmpty(value: unknown) {
  return (value ?? false) === false
    || Number.isNaN(value)
    || (typeof value === 'string' ? !value.trim() : Array.isArray(value) && !value.length)
}

// An empty value passes every rule but `required`: an optional field is checked once it is filled
function rule<T, E>(fails: (value: T) => boolean, error: E): Validator<T | EmptyValue, E> {
  return value => !isEmpty(value) && fails(value as T) && error
}

// The error of a rule is what it was given, or its own name. `NoInfer` keeps a rule that was given
// nothing from taking the errors of the rules beside it
type Rule<T, E> = Validator<T | EmptyValue, NoInfer<E>>

/**
 * Create a validator that asks for a value: `undefined`, `null`, `false`, `NaN`,
 * an empty list and a string of spaces fail it.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function required<const E = 'required'>(error = 'required' as E): Validator<unknown, NoInfer<E>> {
  return value => isEmpty(value) && error
}

/**
 * Create a validator that asks a string to match an expression. An empty value passes.
 * @param regexp - The expression.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function pattern<const E = 'pattern'>(regexp: RegExp, error = 'pattern' as E): Rule<string, E> {
  return rule((value: string) => !regexp.test(value), error)
}

/**
 * Create a validator that asks for an email address, by the rule `<input type="email">` checks with.
 * An empty value passes.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function email<const E = 'email'>(error = 'email' as E): Rule<string, E> {
  return pattern(emailRule, error)
}

/**
 * Create a validator that asks a number not to be less than a limit. An empty value passes.
 * @param limit - The least number that passes.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function min<const E = 'min'>(limit: number, error = 'min' as E): Rule<number, E> {
  return rule((value: number) => value < limit, error)
}

/**
 * Create a validator that asks a number not to be greater than a limit. An empty value passes.
 * @param limit - The greatest number that passes.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function max<const E = 'max'>(limit: number, error = 'max' as E): Rule<number, E> {
  return rule((value: number) => value > limit, error)
}

/**
 * Create a validator that asks a string or a list not to be shorter than a limit. An empty value passes.
 * @param limit - The least length that passes.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function minLength<const E = 'minLength'>(limit: number, error = 'minLength' as E): Rule<string | readonly unknown[], E> {
  return rule((value: string | readonly unknown[]) => value.length < limit, error)
}

/**
 * Create a validator that asks a string or a list not to be longer than a limit. An empty value passes.
 * @param limit - The greatest length that passes.
 * @param error - What the field tells when it fails.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function maxLength<const E = 'maxLength'>(limit: number, error = 'maxLength' as E): Rule<string | readonly unknown[], E> {
  return rule((value: string | readonly unknown[]) => value.length > limit, error)
}
