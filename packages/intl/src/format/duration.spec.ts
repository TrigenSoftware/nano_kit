import {
  describe,
  expect,
  it
} from 'vitest'
import { duration } from './duration.js'

const locale = 'en-US'
const value = {
  hours: 1,
  minutes: 30
}

describe('intl', () => {
  describe('format', () => {
    describe('duration', () => {
      it('should format durations using current locale', () => {
        const format = duration()

        expect(format(value, locale)).toBe('1 hr, 30 min')
      })

      it('should return undefined for empty input', () => {
        const format = duration()

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should format durations with Intl.DurationFormat options', () => {
        const format = duration({
          style: 'long'
        })

        expect(format(value, locale)).toBe('1 hour, 30 minutes')
      })
    })
  })
})
