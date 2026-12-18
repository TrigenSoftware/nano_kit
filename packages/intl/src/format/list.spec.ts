import {
  describe,
  expect,
  it
} from 'vitest'
import { list } from './list.js'

const locale = 'en-US'
const value = ['red', 'green', 'blue']

describe('intl', () => {
  describe('format', () => {
    describe('list', () => {
      it('should format lists using current locale', () => {
        const format = list()

        expect(format(value, locale)).toBe('red, green, and blue')
      })

      it('should return undefined for empty input', () => {
        const format = list()

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should format lists with Intl.ListFormat options', () => {
        const format = list({
          type: 'disjunction'
        })

        expect(format(value, locale)).toBe('red, green, or blue')
      })
    })
  })
})
