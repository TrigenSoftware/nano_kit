import {
  type IntlFormat,
  intlformat
} from './intlformat.js'

export type DateTime = Date | number | string

/**
 * Get the time of a moment.
 * @internal
 * @param value - The moment.
 * @returns Milliseconds, which `Intl` formats faster than a date.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getTime(value: DateTime) {
  return typeof value === 'string' ? Date.parse(value) : Number(value)
}

/**
 * Create a format of a date and time.
 * @param options - `Intl.DateTimeFormat` options.
 * @returns Format that gives the date as a text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function datetime(
  options?: Intl.DateTimeFormatOptions
): IntlFormat<DateTime, Intl.DateTimeFormatOptions> {
  return intlformat(Intl.DateTimeFormat, options, undefined, getTime)
}
