import {
  describe,
  expect,
  it
} from 'vitest'
import {
  computed,
  signal
} from '@nano_kit/store'
import { relativetime } from './relativetime.js'

const locale = 'en-US'
const now = Date.parse('2026-10-07T12:00:00.000Z')
const minute = 60_000
const hour = 60 * minute
const day = 24 * hour

describe('intl', () => {
  describe('format', () => {
    describe('relativetime', () => {
      it('should format in the largest unit the distance fills', () => {
        const format = relativetime({
          relativeTo: now
        })

        expect(format(now - 20_000, locale)).toBe('20 seconds ago')
        expect(format(now - 5 * minute, locale)).toBe('5 minutes ago')
        expect(format(now - 23 * hour, locale)).toBe('23 hours ago')
        expect(format(now - 10 * day, locale)).toBe('1 week ago')
        expect(format(now + 3 * day + hour, locale)).toBe('in 3 days')
      })

      it('should format with Intl.RelativeTimeFormat options', () => {
        const format = relativetime({
          numeric: 'auto',
          relativeTo: now
        })

        expect(format(now - 30 * hour, locale)).toBe('yesterday')
      })

      it('should not format in a unit larger than largestUnit', () => {
        const format = relativetime({
          largestUnit: 'day',
          relativeTo: now
        })

        expect(format(now - 400 * day, locale)).toBe('400 days ago')
      })

      it('should format in one unit when largestUnit and smallestUnit match', () => {
        const format = relativetime({
          largestUnit: 'hour',
          smallestUnit: 'hour',
          relativeTo: now
        })

        expect(format(now - 3 * day, locale)).toBe('72 hours ago')
        expect(format(now - 90 * minute, locale)).toBe('1 hour ago')
      })

      it('should read zero of a time unit as now', () => {
        const format = relativetime({
          numeric: 'auto',
          smallestUnit: 'minute',
          relativeTo: now
        })

        expect(format(now - 20_000, locale)).toBe('now')
      })

      it('should read zero of a calendar unit in that unit', () => {
        const format = relativetime({
          numeric: 'auto',
          smallestUnit: 'day',
          relativeTo: now
        })

        expect(format(now - 5 * hour, locale)).toBe('today')
      })

      it('should format dates and date strings', () => {
        const format = relativetime({
          relativeTo: new Date(now)
        })
        const date = new Date(now - 5 * minute)

        expect(format(date, locale)).toBe('5 minutes ago')
        expect(format(date.toISOString(), locale)).toBe('5 minutes ago')
      })

      it('should count from the current time by default', () => {
        const format = relativetime()

        expect(format(Date.now() - 5 * minute, locale)).toBe('5 minutes ago')
      })

      it('should follow a signal passed as relativeTo', () => {
        const $now = signal(now)
        const format = relativetime({
          relativeTo: $now
        })
        const $time = computed(() => format(now - 5 * minute, locale))

        expect($time()).toBe('5 minutes ago')

        $now(now + 55 * minute)

        expect($time()).toBe('1 hour ago')
      })

      it('should return undefined for empty input', () => {
        const format = relativetime({
          relativeTo: now
        })

        expect(format(undefined, locale)).toBeUndefined()
      })
    })
  })
})
