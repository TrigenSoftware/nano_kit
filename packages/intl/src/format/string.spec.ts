import {
  describe,
  expect,
  it
} from 'vitest'
import {
  capitalize,
  lowercase,
  string,
  uppercase
} from './string.js'
import { number } from './number.js'
import { format } from './format.js'
import { params } from './params.js'
import { plural } from './plural.js'
import { markup } from './markup.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('string', () => {
      it('should return the text as it is', () => {
        const format = string()

        expect(format('Hello', locale)).toBe('Hello')
      })

      it('should return undefined for empty input', () => {
        const format = string()

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should uppercase text formatter output', () => {
        const format = uppercase(string())

        expect(format('Hello', locale)).toBe('HELLO')
      })

      it('should apply the text transform after the options of a call', () => {
        const amount = format(lowercase(number({
          style: 'currency',
          currencyDisplay: 'code'
        })))(undefined, locale)

        expect(amount(12, {
          currency: 'GBP'
        })).toBe('gbp\u00a012.00')
      })

      it('should lowercase text formatter output', () => {
        const format = lowercase(string())

        expect(format('Hello', locale)).toBe('hello')
      })

      it('should capitalize text formatter output', () => {
        const format = capitalize(string())

        expect(format('hello', locale)).toBe('Hello')
      })

      it('should keep the case of tags for the format that renders them', () => {
        const tags = {
          link: (text: string) => `[${text}]`
        }

        expect(markup(tags, uppercase(string()))('Read <link>the docs</link> if 1 < 2<br/>', locale))
          .toBe('READ [THE DOCS] IF 1 < 2')
        expect(markup(tags, params({
          userName: string()
        }, lowercase(string())))('Hi, <link>{userName}</link>', locale)({
          userName: 'Ada'
        })).toBe('hi, [Ada]')
      })

      it('should preserve undefined transformed output', () => {
        const format = capitalize(string())

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should transform the text of a message function', () => {
        const upper = uppercase(params({
          name: string()
        }))
        const lower = lowercase(params({
          count: number()
        }, plural('count')))
        const capital = capitalize(params({
          name: string()
        }))

        expect(upper('Hello {name}', locale)({
          name: 'Ada'
        })).toBe('HELLO ADA')
        expect(lower({
          one: '{count} ITEM',
          other: '{count} ITEMS'
        }, locale)({
          count: 1284
        })).toBe('1,284 items')
        expect(capital('{name} joined', locale)({
          name: 'ada'
        })).toBe('Ada joined')
      })

      it('should preserve undefined text of a message function', () => {
        const format = capitalize(params({
          name: string()
        }))

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toBeUndefined()
      })
    })
  })
})
