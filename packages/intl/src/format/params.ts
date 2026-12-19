import type { Signalish } from '@nano_kit/store'
import type {
  AnyFormat,
  FormatInput,
  MessageFormat,
  TextFormat,
  TextValues
} from './format.type.js'
import {
  createMessage,
  getTemplate
} from './message.js'
import { raw } from './raw.js'

type ParamOutput = string | number | boolean | bigint | undefined

export type ParamsFormats = Record<string, AnyFormat<ParamOutput | ((value: any) => ParamOutput)>>

// A format that gives a function of a value gets the value of the parameter in it. The value can be `undefined`,
// but not `null`: a tag handler takes it as it is, and the attributes of an element take no `null`
type ParamValue<F extends AnyFormat> = ReturnType<F> extends (value: infer V, ...args: any[]) => unknown
  ? V
  : Signalish<Exclude<FormatInput<F>, null>>

type RequiredKeys<P extends ParamsFormats> = {
  [K in keyof P]: ReturnType<P[K]> extends NonNullable<Exclude<ParamOutput, undefined>> ? never : K
}[keyof P]

/**
 * Values that fill the placeholders. The one of a format with a fallback can be omitted.
 */
export type ParamsValues<P extends ParamsFormats> = {
  [K in RequiredKeys<P>]: ParamValue<P[K]>
} & {
  [K in Exclude<keyof P, RequiredKeys<P>>]?: ParamValue<P[K]>
}

type TextOutput<F> = F extends MessageFormat<any, any, infer O> ? O : string

/**
 * Create a format of a text with placeholders.
 * @param params - Formats of the values by the names of placeholders, `{name}`.
 * @returns Format that gives a function of the values. A placeholder without a value gives an empty string.
 */
export function params<const P extends ParamsFormats>(
  params: P
): MessageFormat<string, ParamsValues<P>, string>

/**
 * Create a format of placeholders in the text of another format.
 * @param params - Formats of the values by the names of placeholders, `{name}`.
 * @param format - Format of the text, like `plural` or `match`.
 * @returns Format that gives a function of the values of both. A placeholder without a value gives an empty string.
 */
export function params<const P extends ParamsFormats, F extends TextFormat>(
  params: P,
  format: F
): MessageFormat<NonNullable<FormatInput<F>>, ParamsValues<P> & TextValues<F>, TextOutput<F>>

/* @__NO_SIDE_EFFECTS__ */
export function params(params: ParamsFormats, format: AnyFormat<unknown> = raw()): AnyFormat<unknown> {
  return (input, locale) => {
    const inner = format(input, locale)

    return createMessage((values) => {
      const [text, formats] = getTemplate(inner, values)

      return [
        text,
        formats
          ? {
            ...formats,
            ...params
          }
          : params
      ]
    }, locale)
  }
}
