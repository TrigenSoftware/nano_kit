import {
  type IntlFormat,
  bindFormat,
  intlformat
} from './intlformat.js'

export type Duration = Partial<Record<Intl.DurationFormatUnit, number>>

/**
 * Create a format of a duration.
 * @param options - `Intl.DurationFormat` options.
 * @returns Format that gives the duration as a text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function duration(
  options?: Intl.DurationFormatOptions
): IntlFormat<Duration, Intl.DurationFormatOptions> {
  return intlformat(Intl.DurationFormat, options, bindFormat)
}
