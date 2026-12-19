import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import { signal } from '@nano_kit/store'
import type { SignalishProps } from '../utils.type.js'
import { datetime } from './datetime.js'
import { duration } from './duration.js'
import { fallback } from './fallback.js'
import { format } from './format.js'
import { list } from './list.js'
import { number } from './number.js'
import { range } from './range.js'
import { raw } from './raw.js'
import { relativetime } from './relativetime.js'
import { string } from './string.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('format', () => {
      it('should create formatter values', () => {
        const formatNumber = format(number({
          maximumSignificantDigits: 3
        }))
        const formatter = formatNumber(undefined, locale)

        expect(formatter(1234.567)).toBe('1,230')
      })

      it('should format in the locale it was created for', () => {
        const formatNumber = format(number())

        expect(formatNumber(undefined, 'en-US')(1234.5)).toBe('1,234.5')
        expect(formatNumber(undefined, 'de-DE')(1234.5)).toBe('1.234,5')
      })

      it('should format the value of the call rather than the translation', () => {
        expect(format(string())('Translation', locale)('Value')).toBe('Value')
      })

      it('should override only the supplied options for one call', () => {
        const amount = format(fallback(number({
          style: 'currency',
          currency: 'USD'
        }), 12))(undefined, locale)

        expect(amount(null, {
          currency: 'GBP'
        })).toBe('£12.00')
        expect(amount(12)).toBe('$12.00')
      })

      it('should allow a required currency to come from the call', () => {
        const amount = format(number({
          style: 'currency'
        }))(undefined, locale)

        expect(amount(undefined, {
          currency: 'GBP'
        })).toBeUndefined()
        expect(amount(12, {
          currency: 'GBP'
        })).toBe('£12.00')
        expect(() => amount(12)).toThrow(TypeError)
      })

      it('should keep the option of the format when the one of the call is undefined', () => {
        const price = format(number({
          style: 'currency',
          currency: 'USD'
        }))(undefined, locale)

        expect(price(12, {
          currency: signal<string | undefined>()
        })).toBe('$12.00')
      })

      it('should read updated options when the caller reuses the same object', () => {
        const amount = format(number({
          style: 'currency'
        }))(undefined, locale)
        const options = {
          currency: 'GBP'
        }

        expect(amount(12, options)).toBe('£12.00')
        options.currency = 'USD'
        expect(amount(12, options)).toBe('$12.00')
      })

      it('should apply the time zone of the call to a date or a range', () => {
        const day = format(datetime({
          day: 'numeric'
        }))(undefined, locale)
        const days = format(range(datetime({
          day: 'numeric'
        })))(undefined, locale)
        const date = new Date('2024-01-02T00:00:00Z')
        const end = new Date('2024-01-03T00:00:00Z')
        const zone = {
          timeZone: 'America/New_York'
        }

        expect(day(date, zone)).toBe('1')
        expect(days([date, end], zone)).toBe(new Intl.DateTimeFormat('en-US', {
          day: 'numeric',
          ...zone
        }).formatRange(date, end))
      })

      it('should apply the currency of the call to a number range', () => {
        const amounts = format(range(number({
          style: 'currency'
        })))(undefined, locale)

        expect(amounts([1, 5], {
          currency: 'USD'
        })).toBe('$1.00 – $5.00')
      })

      it('should count from the accessor of each relative time call', () => {
        const since = format(relativetime({
          largestUnit: 'hour'
        }))(undefined, locale)
        const $now = signal(0)

        expect(since(86_400_000, {
          relativeTo: $now
        })).toBe('in 24 hours')
        expect(since(86_400_000, {
          relativeTo: () => 3_600_000
        })).toBe('in 23 hours')
        $now(7_200_000)
        expect(since(86_400_000, {
          relativeTo: $now
        })).toBe('in 22 hours')
      })

      it('should take a duration style from the call', () => {
        const runtime = format(duration())(undefined, locale)

        expect(runtime({
          hours: 1
        }, {
          style: 'long'
        })).toBe('1 hour')
      })

      it('should take a list type from the call', () => {
        const names = format(list())(undefined, locale)

        expect(names(['Ada', 'Bob'], {
          type: 'disjunction'
        })).toBe('Ada or Bob')
      })

      it('should expose options only on the corresponding Intl formatters', () => {
        expectTypeOf(format(number())(undefined, locale)).parameter(1).toEqualTypeOf<SignalishProps<Intl.NumberFormatOptions> | undefined>()
        expectTypeOf(format(range(datetime()))(undefined, locale)).parameter(1).toEqualTypeOf<SignalishProps<Intl.DateTimeFormatOptions> | undefined>()
        expectTypeOf(format(range(number()))(undefined, locale)).parameter(1).toEqualTypeOf<SignalishProps<Intl.NumberFormatOptions> | undefined>()
        expectTypeOf(format(raw())(undefined, locale)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
        expectTypeOf(format(string())(undefined, locale)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
        expectTypeOf(format(() => 'custom')(undefined, locale)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
      })

      it('should format signal and accessor values', () => {
        const $value = signal(1234.5)
        const formatter = format(number())(undefined, locale)

        expect(formatter($value)).toBe('1,234.5')
        expect(formatter(() => $value() * 2)).toBe('2,469')
      })

      it('should format a null value as a missing one', () => {
        const formatter = format(fallback(string(), 'Fallback'))(undefined, locale)

        expect(formatter(null)).toBe('Fallback')
        expect(formatter(signal<string | null>(null))).toBe('Fallback')
      })

      it('should be typed to give a text for a value and undefined for a missing one', () => {
        const formatter = format(number())(undefined, locale)

        expectTypeOf(formatter(12)).toEqualTypeOf<string>()
        expectTypeOf(formatter(signal(12))).toEqualTypeOf<string>()
        expectTypeOf(formatter(null)).toEqualTypeOf<string | undefined>()
        expectTypeOf(formatter(12 as number | undefined)).toEqualTypeOf<string | undefined>()
      })
    })
  })
})
