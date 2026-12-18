import type { Signalish } from '@nano_kit/store'
import type {
  Nullish,
  SignalishProps
} from '../utils.type.js'

// `displayname` gives no name for a code with `fallback: 'none'`
type KeepOutput<P> = 'fallback' extends keyof P
  ? P & { fallback?: Signalish<'code' | undefined> }
  : P

/**
 * Format of what stands in its place, a translation in a scheme or a value in `params`.
 * The second signature is of a translation that has not loaded or a value that is missing.
 * @template I - What it formats.
 * @template O - What it gives: a text, or a message function.
 * @template M - What it gives when there is nothing to format.
 * @template P - Options that one call can override.
 */
export interface Format<I, O, M = O | undefined, P = never> {
  (input: I, locale: string, options?: KeepOutput<P>): O
  (input: I | Nullish, locale: string, options?: P): M
}

export type AnyFormat<O = any> = (input: any, locale: string, options?: any) => O

/**
 * What a format takes.
 * @internal
 */
export type FormatInput<F extends AnyFormat> = Parameters<F>[0]

/**
 * What the formats of an object take, by their keys.
 * @internal
 */
export type FormatsInput<F> = {
  [K in keyof F]?: F[K] extends AnyFormat ? FormatInput<F[K]> : never
}

declare const message: unique symbol

/**
 * Format of a text with placeholders, like one of `params`, `plural` or `match`.
 * The mark tells it from a format of any other function. It also keeps TypeScript from deferring the generic call
 * that makes the format, so the tag handlers before it, as in `rich(tags, params(...))`, get the values typed.
 */
export type MessageFormat<
  I,
  V,
  O extends string | undefined = string | undefined,
  M extends string | undefined = O | undefined
> = Format<I, (values: V) => O, (values: V) => M> & {
  readonly [message]: true
}

/**
 * Format of a text that other formats fill or pick: the text itself, or the one a message function renders.
 */
export type TextFormat = AnyFormat<string | Nullish> | MessageFormat<any, any>

/**
 * Values a text format takes from the call, none for a format of a plain text.
 * @internal
 */
export type TextValues<F> = F extends AnyFormat<(values: infer V) => unknown> ? V : {}

// Options of a call, for a format that takes them
type CallOptions<P, O = P> = [P] extends [undefined]
  ? []
  : unknown extends P
    ? []
    : [options?: O]

/**
 * Function that formats a value of the call in the locale shown.
 */
export type Formatter<F extends AnyFormat> = F extends {
  (input: infer I, locale: string, options?: any): infer O
  (input: any, locale: string, options?: infer P): infer M
}
  ? {
    (value: Signalish<I>, ...args: CallOptions<P, KeepOutput<SignalishProps<P>>>): O
    (value: Signalish<I | Nullish>, ...args: CallOptions<P, SignalishProps<P>>): M
  }
  : never
