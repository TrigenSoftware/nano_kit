import {
  type IntlFormat,
  intlformat
} from './intlformat.js'

/**
 * Create a format of a number.
 * @param options - `Intl.NumberFormat` options.
 * @returns Format that gives the number as a text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function number(
  options?: Intl.NumberFormatOptions
): IntlFormat<number | bigint | string, Intl.NumberFormatOptions> {
  return intlformat(Intl.NumberFormat, options)
}
