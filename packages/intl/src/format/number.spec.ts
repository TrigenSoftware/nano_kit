import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import { number } from './number.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('number', () => {
      it('should format numbers using current locale', () => {
        const format = number()

        expect(format(1234.5, locale)).toBe('1,234.5')
      })

      it('should return undefined for empty input', () => {
        const format = number()

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should format numbers with Intl.NumberFormat options', () => {
        const format = number({
          style: 'currency',
          currency: 'USD'
        })

        expect(format(12, locale)).toBe('$12.00')
      })

      it('should format a decimal string without losing its precision', () => {
        const format = number()

        expect(format('12345678901234567890.5', locale)).toBe('12,345,678,901,234,567,890.5')
      })

      it('should follow the locale of each call', () => {
        const format = number()

        expect(format(1234.5, 'en-US')).toBe('1,234.5')
        expect(format(1234.5, 'de-DE')).toBe('1.234,5')
        expect(format(1234.5, 'en-US')).toBe('1,234.5')
      })

      it('should override options for one call', () => {
        const format = number({
          style: 'currency',
          currency: 'USD'
        })

        expect(format(12, locale, {
          currency: 'GBP'
        })).toBe('£12.00')
        expect(format(12, locale)).toBe('$12.00')
      })

      it('should be typed to give a text for a value and undefined for a missing one', () => {
        const format = number()

        expectTypeOf(format(12, locale)).toEqualTypeOf<string>()
        expectTypeOf(format(null, locale)).toEqualTypeOf<string | undefined>()
      })
    })
  })
})
