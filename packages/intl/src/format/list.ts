import {
  type IntlFormat,
  bindFormat,
  intlformat
} from './intlformat.js'

/**
 * Create a format of a list.
 * @param options - `Intl.ListFormat` options.
 * @returns Format that gives the list as a text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function list(
  options?: Intl.ListFormatOptions
): IntlFormat<Iterable<string>, Intl.ListFormatOptions> {
  return intlformat(Intl.ListFormat, options, bindFormat)
}
