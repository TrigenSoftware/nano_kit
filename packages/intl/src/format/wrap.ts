import {
  type AnyFn,
  isFunction
} from '@nano_kit/store'
import { read } from '../utils.js'
import type {
  AnyFormat,
  Format,
  ReadValues
} from './types.js'
import type { ChooseArg } from './choose.js'

export type WrapValues<A> = ReadValues<A>

export type WrapArgs<R> = [R] extends [(arg: infer A) => unknown]
  ? [message: R, values: WrapValues<A>, locale: string]
  : [message: R, locale: string]

export type Wrapped<R, O> = [R] extends [(arg: infer A) => unknown]
  ? (arg: A) => O
  : O

/**
 * Creates a formatter that wraps a message with a function deciding what it renders.
 * @param format - Formatter of the message to wrap.
 * @param fn - Function that receives the wrapped message and the active locale and returns what the message renders. A message function is passed as is, followed by the values of its call read from signals and accessors, for `fn` to call with the values it chooses.
 * @returns Formatter that returns what `fn` returns, or a message function returning it.
 */
export function wrap<I, R, O, Options = never>(
  format: Format<I, R, Options>,
  fn: (...args: WrapArgs<R>) => O
): Format<I, Wrapped<R, O>, Options>

/**
 * Creates a formatter that wraps a message function with a function that takes values of another type.
 * @param format - Formatter of the message function to wrap.
 * @param fn - Function that receives the message function, the values of the call read from signals and accessors, and the active locale, and returns what the message renders. The type it declares for the values is the type the message takes.
 * @returns Formatter that returns a message function taking the declared values.
 */
export function wrap<I, R extends AnyFn, V, O, Options = never>(
  format: Format<I, R, Options>,
  fn: (message: R, values: V, locale: string) => O
): Format<I, (arg: ChooseArg<V>) => O, Options>

/* @__NO_SIDE_EFFECTS__ */
export function wrap(
  format: AnyFormat,
  fn: (...args: any[]) => unknown
): AnyFormat {
  const wrapped: AnyFormat = (ctx, input, options) => {
    const message = format(ctx, input, options)
    const locale = ctx.$locale()

    return isFunction(message)
      ? (arg: unknown) => fn(message, read(arg), locale)
      : fn(message, locale)
  }

  if (import.meta.env.DEV) {
    // The warning about a missing message tells a format that reads no translation, like those of `format()`,
    // by its number of parameters
    Object.defineProperty(wrapped, 'length', {
      value: format.length
    })
  }

  return wrapped
}
