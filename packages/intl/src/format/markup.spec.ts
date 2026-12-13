import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import type { FormatContext } from '../types.js'
import { markup } from './markup.js'
import { number } from './number.js'
import { params } from './params.js'
import { plural } from './plural.js'
import { text } from './text.js'

const ctx: FormatContext = {
  $locale: () => 'en-US'
}
const tags = {
  link: (chunks: string) => `<a>${chunks}</a>`,
  strong: (chunks: string) => `<strong>${chunks}</strong>`
}

describe('intl', () => {
  describe('format', () => {
    describe('markup', () => {
      it('should map markup tags to strings', () => {
        const format = markup(tags)

        expect(format(ctx, 'Read <link>guidelines</link>.')).toBe(
          'Read <a>guidelines</a>.'
        )
      })

      it('should return undefined for empty input without fallback', () => {
        const format = markup(tags)

        expect(format(ctx)).toBeUndefined()
      })

      it('should map fallback messages', () => {
        const format = markup('Read <link>guidelines</link>.', tags)

        expect(format(ctx)).toBe('Read <a>guidelines</a>.')
      })

      it('should map nested markup tags', () => {
        const format = markup(tags)

        expect(format(ctx, '<link>Read <strong>this</strong></link>')).toBe(
          '<a>Read <strong>this</strong></a>'
        )
      })

      it('should ignore unknown tags and keep text content', () => {
        const format = markup(tags)

        expect(format(ctx, 'Read <unknown>guidelines</unknown>.')).toBe(
          'Read guidelines.'
        )
      })

      it('should ignore malformed known tags and keep text content', () => {
        const format = markup(tags)

        expect(format(ctx, 'Read <link>guidelines.')).toBe('Read guidelines.')
      })

      it('should fill values into the message with the preformat', () => {
        const format = markup(tags, params({
          name: text()
        }))

        expect(format(ctx, 'By <strong>{name}</strong>.')({
          name: 'Ada'
        })).toBe('By <strong>Ada</strong>.')
      })

      it('should keep tags in preformatted values as text', () => {
        const format = markup(tags, params({
          name: text()
        }))

        expect(format(ctx, 'By <strong>{name}</strong>')({
          name: '<link>Tom</link>'
        })).toBe('By <strong><link>Tom</link></strong>')
      })

      it('should format fallback messages with the preformat', () => {
        const format = markup('By <strong>{name}</strong>', tags, params({
          name: text()
        }))

        expect(format(ctx)({
          name: 'Ada'
        })).toBe('By <strong>Ada</strong>')
      })

      it('should return undefined when a param after the last tag is missing', () => {
        const message = markup('<strong>By</strong> {name}', tags, params({
          name: text()
        }))(ctx)
        const result = message({
          name: undefined
        })

        expectTypeOf(result).toEqualTypeOf<string | undefined>()
        expect(result).toBeUndefined()
      })

      it('should pass the values of the call to the tag handlers', () => {
        const format = markup({
          link: (chunks, { href }) => `<a href="${href}">${chunks}</a>`
        }, params({
          name: text(),
          href: text()
        }))

        expect(format(ctx, 'By <link>{name}</link>')({
          name: 'Ada',
          href: '/ada'
        })).toBe('By <a href="/ada">Ada</a>')
      })

      it('should choose a plural form with the preformat', () => {
        const format = markup(tags, params({
          count: number()
        }, plural('count')))

        expect(format(ctx, {
          one: '<strong>{count}</strong> plant',
          other: '<strong>{count}</strong> plants'
        })({
          count: 1284
        })).toBe('<strong>1,284</strong> plants')
      })
    })
  })
})
