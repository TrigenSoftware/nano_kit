import {
  vi,
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import type { Signalish } from '@nano_kit/store'
import type { FormatContext } from '../types.js'
import { datetime } from './datetime.js'
import { format } from './format.js'
import { number } from './number.js'
import {
  forms,
  plural
} from './plural.js'
import { params } from './params.js'
import { text } from './text.js'
import { wrap } from './wrap.js'

const ctx: FormatContext = {
  $locale: () => 'en-US'
}
const trCtx: FormatContext = {
  $locale: () => 'tr'
}

describe('intl', () => {
  describe('format', () => {
    describe('wrap', () => {
      describe('message function', () => {
        const place = wrap(params({
          city: text(),
          country: text()
        }), (message, values) => (values.city && values.country ? message(values) : values.city || values.country))

        it('should render the wrapped message when the function calls it', () => {
          expect(place(ctx, '{city}, {country}')({
            city: 'Kyoto',
            country: 'Japan'
          })).toBe('Kyoto, Japan')
        })

        it('should render what the function returns instead of the wrapped message', () => {
          expect(place(ctx, '{city}, {country}')({
            city: 'Kyoto',
            country: ''
          })).toBe('Kyoto')
        })

        it('should pass values read from accessors', () => {
          expect(place(ctx, '{city}, {country}')({
            city: () => '',
            country: () => 'Japan'
          })).toBe('Japan')
        })

        it('should not replace placeholders in a returned value', () => {
          expect(place(ctx, '{city}, {country}')({
            city: 'Lyon {country}',
            country: ''
          })).toBe('Lyon {country}')
        })

        it('should not render the wrapped message unless the function calls it', () => {
          const message = vi.fn(() => 'Hello')
          const format = wrap(() => message, () => 'Bye')

          expect(format(ctx)({})).toBe('Bye')
          expect(message).not.toHaveBeenCalled()
        })

        it('should render the wrapped message with values the function passes', () => {
          const format = wrap(params({
            city: text()
          }), (message, values) => message({
            city: values.city?.trim()
          }))

          expect(format(ctx, 'in {city}')({
            city: '  Kyoto  '
          })).toBe('in Kyoto')
        })

        it('should pass the value of a call made with the value itself', () => {
          const format = wrap(plural('count'), (message, count) => (count ? message(count) : undefined))
          const message = format(ctx, {
            one: '{count} view',
            other: '{count} views'
          })

          expect(message(2)).toBe('2 views')
          expect(message(0)).toBeUndefined()
        })

        it('should wrap a message composed with plural', () => {
          const format = wrap(params({
            name: text()
          }, plural('count', forms({
            one: text(),
            other: text()
          }))), (message, values) => message(values))

          expect(format(ctx, {
            one: '{name} has {count} plant',
            other: '{name} has {count} plants'
          })({
            name: 'Ada',
            count: 2
          })).toBe('Ada has 2 plants')
        })

        it('should pass back the values of a param formatted for plural', () => {
          const format = wrap(params({
            count: number()
          }, plural('count')), (message, values) => (values.count === 0 ? 'No plants' : message(values)))
          const message = format(ctx, {
            one: '{count} plant',
            other: '{count} plants'
          })

          expect(message({
            count: 1284
          })).toBe('1,284 plants')
          expect(message({
            count: 0
          })).toBe('No plants')
        })

        it('should pass a date of a call made with the value itself as is', () => {
          const formatDate = wrap(format(datetime({
            dateStyle: 'medium',
            timeZone: 'UTC'
          })), (message, date) => message(date))

          expect(formatDate(ctx)(new Date('2024-01-02T00:00:00.000Z'))).toBe('Jan 2, 2024')
        })

        it('should pass the active locale', () => {
          const format = wrap(params({
            city: text()
          }), (message, values, locale) => message(values)?.toLocaleUpperCase(locale))

          expect(format(trCtx, '{city}')({
            city: 'izmir'
          })).toBe('İZMİR')
        })
      })

      describe('declared values', () => {
        const price = wrap(format(number({
          style: 'currency'
        })), (message, {
          cents,
          currency
        }: {
          cents: number
          currency: string
        }) => message(cents / 100, {
          currency
        }))

        it('should take the values the function declares instead of those of the message', () => {
          expect(price(ctx)({
            cents: 1250,
            currency: 'GBP'
          })).toBe('£12.50')
          expectTypeOf(price(ctx)).toBeCallableWith({
            cents: 1250,
            currency: 'GBP'
          })
          // @ts-expect-error the message takes a price, not the number its format does
          expectTypeOf(price(ctx)).toBeCallableWith(12)
        })

        it('should read the declared values from accessors', () => {
          expect(price(ctx)({
            cents: () => 1250,
            currency: () => 'USD'
          })).toBe('$12.50')
        })

        it('should take a declared value that is no object', () => {
          const year = wrap(format(datetime({
            year: 'numeric',
            timeZone: 'UTC'
          })), (message, seconds: number) => message(new Date(seconds * 1000)))

          expect(year(ctx)(1704153600)).toBe('2024')
          expectTypeOf(year(ctx)).parameter(0).toEqualTypeOf<Signalish<number>>()
        })

        it('should take other values than the params of the message', () => {
          const greeting = wrap(params({
            name: text()
          }), (message, user: {
            first: string
            last: string
          }) => message({
            name: `${user.first} ${user.last}`
          }))

          expect(greeting(ctx, 'Hello, {name}')({
            first: 'Ada',
            last: 'Lovelace'
          })).toBe('Hello, Ada Lovelace')
        })

        it('should keep the values of the message when the function declares none', () => {
          const amount = wrap(format(number()), (message, value) => {
            expectTypeOf(value).toEqualTypeOf<number | bigint | string | null | undefined>()

            return message(value)
          })

          expect(amount(ctx)(1284)).toBe('1,284')
        })
      })

      describe('value', () => {
        it('should forward the options of a call to a wrapped format', () => {
          const amount = format(wrap(number({
            style: 'currency',
            currency: 'USD'
          }), price => `Total ${price}`))(ctx)

          expect(amount(12, {
            currency: 'GBP'
          })).toBe('Total £12.00')
        })

        it('should pass the formatted value as is with the active locale', () => {
          const format = wrap(text(), (message, locale) => message?.toLocaleUpperCase(locale))

          expect(format(trCtx, 'izmir')).toBe('İZMİR')
        })

        it('should wrap a format of a callable message', () => {
          const formatDate = format(wrap(datetime({
            dateStyle: 'medium',
            timeZone: 'UTC'
          }), (message, locale) => message?.toLocaleUpperCase(locale)))

          expect(formatDate(ctx)(new Date('2024-01-02T00:00:00.000Z'))).toBe('JAN 2, 2024')
        })
      })
    })
  })
})
