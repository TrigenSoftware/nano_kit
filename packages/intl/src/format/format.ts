import {
  type Signalish,
  $get
} from '@nano_kit/store'
import type { FormatContext } from '../types.js'
import { read } from '../utils.js'
import type {
  AnyFormat,
  Format,
  FormatInput,
  FormatOptions,
  FormatOutput,
  SignalishProps
} from './types.js'

type BoundFormat<I, O, Options> = [Options] extends [never]
  ? (value: I) => O
  : 'fallback' extends keyof Options
    ? {
      (value: I, options?: Options & { fallback?: Signalish<'code' | undefined> }): O
      (value: I, options?: Options): O | undefined
    }
    : {
      (value: I): O
      (value: I, options?: Options): O
    }

export type Formatter<F extends AnyFormat> = BoundFormat<
  Signalish<FormatInput<F> | null>,
  FormatOutput<F>,
  SignalishProps<FormatOptions<F>>
>

/**
 * Creates a formatter value from another format.
 * @param type - Format used to format values later.
 * @returns Format that returns a value formatter bound to the current context. Intl formatters accept options that override the scheme for one call. The value and each option can be a signal or an accessor. A `null` value counts as missing.
 */
export function format<F extends AnyFormat>(
  type: F
): Format<undefined, Formatter<F>>

/* @__NO_SIDE_EFFECTS__ */
export function format(type: AnyFormat) {
  const bound: AnyFormat = ctx => bindFormat(ctx, type)

  if (import.meta.env.DEV) {
    bound.untranslated = true
  }

  return bound
}

/* @__NO_SIDE_EFFECTS__ */
export function bindFormat(ctx: FormatContext, type: AnyFormat) {
  return (value: unknown, options?: object) => type(ctx, $get(value), options && read(options))
}
