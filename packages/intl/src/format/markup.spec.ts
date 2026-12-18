import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import { fallback } from './fallback.js'
import { markup } from './markup.js'
import { number } from './number.js'
import { params } from './params.js'
import { plural } from './plural.js'
import { string } from './string.js'

const locale = 'en-US'
const tags = {
  link: (chunks: string) => `<a>${chunks}</a>`,
  strong: (chunks: string) => `<strong>${chunks}</strong>`
}

describe('intl', () => {
  describe('format', () => {
    describe('markup', () => {
      it('should map markup tags to strings', () => {
        const format = markup(tags)

        expect(format('Read <link>guidelines</link>.', locale)).toBe(
          'Read <a>guidelines</a>.'
        )
      })

      it('should return undefined for empty input', () => {
        const format = markup(tags)

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should map nested markup tags', () => {
        const format = markup(tags)

        expect(format('<link>Read <strong>this</strong></link>', locale)).toBe(
          '<a>Read <strong>this</strong></a>'
        )
      })

      it('should ignore unknown tags and keep text content', () => {
        const format = markup(tags)

        expect(format('Read <unknown>guidelines</unknown>.', locale)).toBe(
          'Read guidelines.'
        )
      })

      it('should ignore malformed known tags and keep text content', () => {
        const format = markup(tags)

        expect(format('Read <link>guidelines.', locale)).toBe('Read guidelines.')
      })

      it('should fill values into the message with the preformat', () => {
        const format = markup(tags, params({
          name: string()
        }))

        expect(format('By <strong>{name}</strong>.', locale)({
          name: 'Ada'
        })).toBe('By <strong>Ada</strong>.')
      })

      it('should keep tags in preformatted values as text', () => {
        const format = markup(tags, params({
          name: string()
        }))

        expect(format('By <strong>{name}</strong>', locale)({
          name: '<link>Tom</link>'
        })).toBe('By <strong><link>Tom</link></strong>')
      })

      it('should pass the values of the call to the tag handlers', () => {
        const format = markup({
          link: (chunks, { href }) => `<a href="${href}">${chunks}</a>`
        }, params({
          name: string(),
          href: string()
        }))

        expect(format('By <link>{name}</link>', locale)({
          name: 'Ada',
          href: '/ada'
        })).toBe('By <a href="/ada">Ada</a>')
      })

      it('should choose a plural form with the preformat', () => {
        const format = markup(tags, params({
          count: number()
        }, plural('count')))

        expect(format({
          one: '<strong>{count}</strong> plant',
          other: '<strong>{count}</strong> plants'
        }, locale)({
          count: 1284
        })).toBe('<strong>1,284</strong> plants')
      })

      it('should pass the index to the tag handlers', () => {
        const format = markup({
          note: (_text, _values, index) => `[${index + 1}]`
        })

        expect(format('One<note/> and two<note/>', locale)).toBe('One[1] and two[2]')
      })

      it('should return undefined from the message of empty input', () => {
        const format = markup(tags, params({
          name: string()
        }))

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toBeUndefined()
      })

      it('should be typed to give a function when every value can be omitted', () => {
        const message = markup({
          b: text => `*${text}*`
        }, params({
          name: fallback(string(), 'Guest')
        }))('Hi, <b>{name}</b>', locale)

        expectTypeOf(message).toBeFunction()
        expect(message({})).toBe('Hi, *Guest*')
      })

      it('should keep an empty translation empty', () => {
        expect(markup(tags)('', locale)).toBe('')
      })
    })
  })
})
