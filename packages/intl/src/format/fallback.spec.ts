import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import { datetime } from './datetime.js'
import { fallback } from './fallback.js'
import { format } from './format.js'
import { markup } from './markup.js'
import { number } from './number.js'
import { params } from './params.js'
import { plural } from './plural.js'
import { range } from './range.js'
import { raw } from './raw.js'
import { string } from './string.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('fallback', () => {
      it('should format the value in place of a missing one', () => {
        const format = fallback(number({
          minimumFractionDigits: 2
        }), 42)

        expect(format(undefined, locale)).toBe('42.00')
        expect(format(null, locale)).toBe('42.00')
      })

      it('should format a given value, even an empty one', () => {
        expect(fallback(number(), 42)(0, locale)).toBe('0')
        expect(fallback(string(), 'Untitled')('', locale)).toBe('')
        expect(fallback(raw<boolean>(), true)(false, locale)).toBe(false)
      })

      it('should format a range', () => {
        const format = fallback(range(datetime({
          timeZone: 'UTC',
          dateStyle: 'medium'
        })), [Date.UTC(2024, 0, 2), Date.UTC(2024, 1, 5)])

        expect(format(undefined, locale)).toBe('Jan 2\u2009–\u2009Feb 5, 2024')
      })

      it('should render a text in place of a missing translation', () => {
        const format = fallback(params({
          name: string()
        }), 'Hello {name}')

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toBe('Hello Ada')
        expect(format('Bye {name}', locale)({
          name: 'Ada'
        })).toBe('Bye Ada')
      })

      it('should render the forms in place of a missing translation', () => {
        const format = fallback(plural('count'), {
          one: '{count} item',
          other: '{count} items'
        })

        expect(format(undefined, locale)({
          count: 2
        })).toBe('2 items')
      })

      it('should go around a format of tags', () => {
        const format = fallback(markup({
          strong: text => `*${text}*`
        }), 'Read <strong>this</strong>')

        expect(format(undefined, locale)).toBe('Read *this*')
      })

      it('should pass the options of a call', () => {
        const amount = format(fallback(number({
          style: 'currency',
          currency: 'USD'
        }), 0))(undefined, locale)

        expect(amount(null, {
          currency: 'GBP'
        })).toBe('£0.00')
      })

      it('should be typed to always give what the format gives for a value', () => {
        expectTypeOf(fallback(number(), 0)(undefined, locale)).toEqualTypeOf<string>()
        expectTypeOf(fallback(params({}), 'Hello')(undefined, locale)({})).toEqualTypeOf<string>()
        expectTypeOf(format(fallback(number(), 0))(undefined, locale)(null)).toEqualTypeOf<string>()
      })

      it('should be typed to take a value of the format', () => {
        // @ts-expect-error a text is no boolean
        fallback(string(), true)
      })
    })
  })
})
