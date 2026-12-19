import {
  type Signalish,
  $get
} from '@nano_kit/store'
import {
  type DateTime,
  getTime
} from './datetime.js'
import {
  type IntlFormat,
  intlformat
} from './intlformat.js'

export type RelativeTimeUnit = Exclude<Intl.RelativeTimeFormatUnitSingular, 'quarter'>

export interface RelativeTimeOptions extends Intl.RelativeTimeFormatOptions {
  /**
   * The largest unit to format in, `'year'` by default.
   */
  largestUnit?: RelativeTimeUnit
  /**
   * The smallest unit to format in, `'second'` by default.
   */
  smallestUnit?: RelativeTimeUnit
  /**
   * The moment to count from, the current time by default. A signal or an accessor is followed.
   */
  relativeTo?: Signalish<DateTime>
}

const units: RelativeTimeUnit[] = ['year', 'month', 'week', 'day', 'hour', 'minute', 'second']
// Unit lengths in milliseconds. A month is 30 days and a year 365: the distance picks the unit,
// not the calendar
// oxlint-disable-next-line eslint/no-magic-numbers
const lengths = [31_536_000_000, 2_592_000_000, 604_800_000, 86_400_000, 3_600_000, 60_000, 1_000]

/**
 * Create a format of a moment as a distance in time. It counts the distance from the moment to `relativeTo`
 * and gives it in the largest unit the distance fills.
 * @param options - `Intl.RelativeTimeFormat` options with the unit range and the moment to count from.
 * @returns Format that gives the distance as a text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function relativetime(
  options?: RelativeTimeOptions
): IntlFormat<DateTime, RelativeTimeOptions> {
  return intlformat(Intl.RelativeTimeFormat, options, (
    instance: Intl.RelativeTimeFormat,
    {
      largestUnit = 'year',
      smallestUnit = 'second',
      relativeTo = Date.now
    }: RelativeTimeOptions = {}
  ) => (value: DateTime) => {
    const distance = getTime(value) - getTime($get(relativeTo))
    const last = units.indexOf(smallestUnit)
    let index = units.indexOf(largestUnit)

    // The largest unit the distance fills at least once
    while (index < last && Math.abs(distance) < lengths[index]) {
      index++
    }

    const count = Math.trunc(distance / lengths[index])

    // Zero of a time unit, from hours down, reads as "now", zero of a calendar unit as "today"
    // oxlint-disable-next-line eslint/no-magic-numbers
    return instance.format(count, count || index < 4 ? units[index] : 'second')
  })
}
