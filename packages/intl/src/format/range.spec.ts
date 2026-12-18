import {
  describe,
  expect,
  it
} from 'vitest'
import { datetime } from './datetime.js'
import { number } from './number.js'
import { range } from './range.js'

const locale = 'en-US'
const from = new Date('2024-01-02T00:00:00.000Z')
const to = new Date('2024-01-05T00:00:00.000Z')
const value = [from, to] as const

describe('intl', () => {
  describe('format', () => {
    describe('range', () => {
      it('should format a range with the options of the format of a value', () => {
        const format = range(datetime({
          timeZone: 'UTC',
          dateStyle: 'medium'
        }))

        expect(format(value, locale)).toBe('Jan 2 – 5, 2024')
      })

      it('should return undefined for empty input', () => {
        const format = range(datetime({
          timeZone: 'UTC',
          dateStyle: 'medium'
        }))

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should format a range of timestamps and date strings', () => {
        const format = range(datetime({
          timeZone: 'UTC',
          dateStyle: 'medium'
        }))

        expect(format([from.getTime(), to.toISOString()], locale)).toBe('Jan 2 – 5, 2024')
      })

      it('should format number ranges', () => {
        const format = range(number())

        expect(format([1, 5], locale)).toBe('1–5')
      })

      it('should format number ranges with options', () => {
        const format = range(number({
          style: 'currency',
          currency: 'USD'
        }))

        expect(format([1, 5], locale)).toBe('$1.00 – $5.00')
      })
    })
  })
})
