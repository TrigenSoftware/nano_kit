import {
  type Accessor,
  type AnyFn,
  type Signalish,
  isFunction
} from '@nano_kit/store'
import type {
  Nullish,
  ReadValues,
  SignalishProps
} from '../utils.type.js'
import { $read } from '../utils.js'
import type {
  AnyFormat,
  Format,
  FormatsInput
} from './format.type.js'
import { formatEach } from './message.js'

/**
 * Value a call takes: itself or a signal of it, and for a plain object, an object of such values as well.
 */
export type CallValues<V> = [V] extends [Record<string, unknown>]
  ? SignalishProps<V> | Accessor<V>
  : Signalish<V>

// Values a message function takes
type ValuesOf<R> = R extends (values: infer V, ...args: any[]) => unknown ? V : never

type WrapFormats = Record<string, AnyFormat>

type Messages<F extends WrapFormats> = {
  [K in keyof F]: ReturnType<F[K]>
}

/**
 * Wrap a message with a function that decides what it renders.
 * @param format - Format of the message.
 * @param fn - Function of the message, the values of the call read from signals and accessors, and the locale. For a message that takes no values it is a function of the message and the locale. The type it declares for the values is the one that the call takes.
 * @returns Format that gives what the function returns, or a function of the values that does.
 */
export function wrap<I, R extends AnyFn, M, P, O>(
  format: Format<I, R, M, P>,
  fn: (message: R, values: ReadValues<ValuesOf<R>>, locale: string) => O
): Format<I, (values: ValuesOf<R>) => O, (values: ValuesOf<R>) => O, P>

export function wrap<I, R extends AnyFn, M, P, V, O>(
  format: Format<I, R, M, P>,
  fn: (message: R, values: V, locale: string) => O
): Format<I, (values: CallValues<V>) => O, (values: CallValues<V>) => O, P>

export function wrap<I, R, M, P, O>(
  format: Format<I, R, M, P>,
  fn: (message: R | M, locale: string) => O
): Format<I, O, O, P>

/**
 * Wrap several messages with a function that decides which of them renders and with what.
 * @param formats - Formats of the messages. Each takes the translation under its key.
 * @param fn - Function of the messages, the values of the call read from signals and accessors, and the locale.
 * @returns Format that gives a function of the values.
 */
export function wrap<const F extends WrapFormats, V, O>(
  formats: F,
  fn: (messages: Messages<F>, values: V, locale: string) => O
): Format<FormatsInput<F>, (values: CallValues<V>) => O, (values: CallValues<V>) => O>

/* @__NO_SIDE_EFFECTS__ */
export function wrap(format: AnyFormat<unknown> | WrapFormats, fn: (...args: any[]) => unknown): AnyFormat<unknown> {
  return (input: Record<string, unknown> | Nullish, locale, options) => {
    const message = isFunction(format)
      ? format(input, locale, options)
      : formatEach({
        ...input
      }, format, locale)

    return isFunction(message) || !isFunction(format)
      ? (values: unknown) => fn(message, $read(values), locale)
      : fn(message, locale)
  }
}
