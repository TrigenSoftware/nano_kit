import type { FormatContext } from '../types.js'
import { memo } from '../utils.js'
import type { IntlFormat } from './types.js'
import { raw } from './raw.js'

export type IntlFormatConstructor<F, O> = new (
  locale: string,
  options: O
) => F

export type IntlFormatFn<F, I, O, R = string> = (
  fmt: F,
  value: I,
  options: O | undefined
) => R

export function defaultFormat<F extends IntlFormat<I>, I>(
  fmt: F,
  value: I
) {
  return fmt.format(value)
}

export function intlformat<F, I, O>(
  IntlFormat: IntlFormatConstructor<NoInfer<F>, O>,
  format: IntlFormatFn<F, I, O, string | undefined>,
  optionsOrFallback?: O | false | I,
  maybeOptions?: O | false
) {
  const options = maybeOptions ?? optionsOrFallback as O | false
  const fallback = maybeOptions === undefined ? undefined : optionsOrFallback as I

  if (options === false) {
    return raw(fallback)
  }

  const fmt = memo((locale: string) => new IntlFormat(locale, options))

  return (ctx: FormatContext, input?: I, overrides?: Partial<O>) => {
    const value = input ?? fallback

    if (value === undefined) {
      return value
    }

    const locale = ctx.$locale()

    if (overrides) {
      const merged = {
        ...options,
        ...overrides
      }

      return format(new IntlFormat(locale, merged), value, merged)
    }

    return format(fmt(locale), value, options)
  }
}
