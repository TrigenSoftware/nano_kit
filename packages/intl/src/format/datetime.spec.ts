import {
  describe,
  expect,
  it
} from 'vitest'
import { datetime } from './datetime.js'

const locale = 'en-US'
const date = new Date('2024-01-02T00:00:00.000Z')

describe('intl', () => {
  describe('format', () => {
    describe('datetime', () => {
      it('should format dates using current locale', () => {
        const format = datetime({
          timeZone: 'UTC',
          dateStyle: 'medium'
        })

        expect(format(date, locale)).toBe('Jan 2, 2024')
      })

      it('should return undefined for empty input', () => {
        const format = datetime()

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should format timestamps with Intl.DateTimeFormat options', () => {
        const format = datetime({
          timeZone: 'UTC',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        })

        expect(format(Date.UTC(2024, 0, 2), locale)).toBe('01/02/2024')
      })

      it('should throw for an invalid date string', () => {
        const format = datetime()

        expect(() => format('tomorrow', locale)).toThrow(RangeError)
      })

      it('should format date strings with Intl.DateTimeFormat options', () => {
        const format = datetime({
          timeZone: 'UTC',
          dateStyle: 'medium'
        })

        expect(format('2024-01-02T00:00:00.000Z', locale)).toBe('Jan 2, 2024')
      })
    })
  })
})
