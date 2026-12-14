import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import { signal } from '@nano_kit/store'
import type { FormatContext } from '../types.js'
import type { SignalishProps } from './types.js'
import { datetime } from './datetime.js'
import { duration } from './duration.js'
import { format } from './format.js'
import { list } from './list.js'
import { number } from './number.js'
import { range } from './range.js'
import { raw } from './raw.js'
import { relativetime } from './relativetime.js'
import { text } from './text.js'

const ctx: FormatContext = {
  $locale: () => 'en-US'
}

describe('intl', () => {
  describe('format', () => {
    describe('format', () => {
      it('should create formatter values', () => {
        const formatNumber = format(number({
          maximumSignificantDigits: 3
        }))
        const formatter = formatNumber(ctx)

        expect(formatter(1234.567)).toBe('1,230')
      })

      it('should bind formatter values to current context', () => {
        const $locale = signal('en-US')
        const ctx: FormatContext = {
          $locale
        }
        const formatNumber = format(number())
        const formatter = formatNumber(ctx)

        expect(formatter(1234.5)).toBe('1,234.5')

        $locale('de-DE')

        expect(formatter(1234.5)).toBe('1.234,5')
      })

      it('should override only the supplied options for one call', () => {
        const amount = format(number(12, {
          style: 'currency',
          currency: 'USD'
        }))(ctx)

        expect(amount(null, {
          currency: 'GBP'
        })).toBe('£12.00')
        expect(amount(12)).toBe('$12.00')
      })

      it('should pass resolved options separately from the original context', () => {
        const render = format((context: FormatContext, value?: number, options?: Intl.NumberFormatOptions) => {
          expect(context).toBe(ctx)
          expect(options?.minimumFractionDigits).toBe(2)

          return number()(context, value, options)
        })(ctx)

        expect(render(12.5, {
          minimumFractionDigits: signal(2)
        })).toBe('12.50')
      })

      it('should allow a required currency to come from the call', () => {
        const amount = format(number({
          style: 'currency'
        }))(ctx)

        expect(amount(undefined, {
          currency: 'GBP'
        })).toBeUndefined()
        expect(amount(12, {
          currency: 'GBP'
        })).toBe('£12.00')
        expect(() => amount(12)).toThrow(TypeError)
      })

      it('should read updated options when the caller reuses the same object', () => {
        const amount = format(number({
          style: 'currency'
        }))(ctx)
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
        }))(ctx)
        const days = format(range(datetime, {
          day: 'numeric'
        }))(ctx)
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
        const amounts = format(range(number, {
          style: 'currency'
        }))(ctx)

        expect(amounts([1, 5], {
          currency: 'USD'
        })).toBe('$1.00 – $5.00')
      })

      it('should count from the accessor of each relative time call', () => {
        const since = format(relativetime({
          largestUnit: 'hour'
        }))(ctx)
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
        const runtime = format(duration())(ctx)

        expect(runtime({
          hours: 1
        }, {
          style: 'long'
        })).toBe('1 hour')
      })

      it('should take a list type from the call', () => {
        const names = format(list())(ctx)

        expect(names(['Ada', 'Bob'], {
          type: 'disjunction'
        })).toBe('Ada or Bob')
      })

      it('should expose options only on the corresponding Intl formatters', () => {
        expectTypeOf(format(number())(ctx)).parameter(1).toEqualTypeOf<SignalishProps<Intl.NumberFormatOptions> | undefined>()
        expectTypeOf(format(range(datetime))(ctx)).parameter(1).toEqualTypeOf<SignalishProps<Intl.DateTimeFormatOptions> | undefined>()
        expectTypeOf(format(range(number))(ctx)).parameter(1).toEqualTypeOf<SignalishProps<Intl.NumberFormatOptions> | undefined>()
        expectTypeOf(format(raw())(ctx)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
        expectTypeOf(format(text())(ctx)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
        expectTypeOf(format(number(false))(ctx)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
        expectTypeOf(format(() => 'custom')(ctx)).parameters.toHaveProperty('length').toEqualTypeOf<1>()
      })

      it('should format signal and accessor values', () => {
        const $value = signal(1234.5)
        const formatter = format(number())(ctx)

        expect(formatter($value)).toBe('1,234.5')
        expect(formatter(() => $value() * 2)).toBe('2,469')
      })

      it('should preserve wrapped format output type at runtime', () => {
        const formatText = format(text('Fallback'))
        const formatter = formatText(ctx)

        expect(formatter(undefined)).toBe('Fallback')
        expect(formatter('Hello')).toBe('Hello')
      })

      it('should format a null value as a missing one', () => {
        const formatter = format(text('Fallback'))(ctx)

        expect(formatter(null)).toBe('Fallback')
        expect(formatter(signal<string | null>(null))).toBe('Fallback')
      })
    })
  })
})
