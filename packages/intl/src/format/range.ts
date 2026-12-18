import {
  type IntlFormat,
  intlformat
} from './intlformat.js'

interface RangeFormattable {
  formatRange(from: unknown, to: unknown): string
}

/**
 * Create a format of a range from a format of one value.
 * @param format - Format like one of `number` or `datetime`, whose options the range takes.
 * @returns Format that gives the range as a text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function range<I, P extends Intl.NumberFormatOptions | Intl.DateTimeFormatOptions>(
  format: IntlFormat<I, P>
): IntlFormat<readonly [from: I, to: I], P> {
  const [Intl, options, parse] = format.a

  return intlformat(
    Intl,
    options,
    instance => ([from, to]: unknown[]) => (instance as RangeFormattable).formatRange(from, to),
    values => values.map(parse)
  )
}
