import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import { signal } from '@nano_kit/store'
import { fallback } from './fallback.js'
import {
  cases,
  match
} from './match.js'
import { number } from './number.js'
import { params } from './params.js'
import { plural } from './plural.js'
import { rich } from './rich.js'
import { string } from './string.js'
import { wrap } from './wrap.js'

const locale = 'en-US'

interface Node {
  type: string
  children: unknown[]
}

const tags = {
  link: (chunks: (string | Node)[]) => ({
    type: 'link',
    children: chunks
  }),
  strong: (chunks: (string | Node)[]) => ({
    type: 'strong',
    children: chunks
  }),
  br: () => ({
    type: 'br',
    children: []
  })
}

describe('intl', () => {
  describe('format', () => {
    describe('rich', () => {
      it('should map rich tags to chunks', () => {
        const format = rich(tags)

        expect(format('Read <link>guidelines</link>.', locale)).toEqual([
          'Read ',
          {
            type: 'link',
            children: ['guidelines']
          },
          '.'
        ])
      })

      it('should return undefined for empty input', () => {
        const format = rich(tags)

        expect(format(undefined, locale)).toBeUndefined()
      })

      it('should map nested rich tags', () => {
        const format = rich(tags)

        expect(format('<link>Read <strong>this</strong></link>', locale)).toEqual([
          {
            type: 'link',
            children: [
              'Read ',
              {
                type: 'strong',
                children: ['this']
              }
            ]
          }
        ])
      })

      it('should ignore unknown tags and keep text content', () => {
        expect(rich(tags)('Read <unknown>guidelines</unknown>.', locale)).toEqual([
          'Read ',
          'guidelines',
          '.'
        ])
      })

      it('should ignore tags named like the methods every object has', () => {
        expect(rich(tags)('Read <valueOf/><toString>guidelines</toString>.', locale)).toEqual([
          'Read ',
          'guidelines',
          '.'
        ])
      })

      it('should keep the chunks of nested tags left open in order', () => {
        expect(rich(tags)('Read <link>the <strong>guide</strong> <strong>now', locale)).toEqual([
          'Read ',
          'the ',
          {
            type: 'strong',
            children: ['guide']
          },
          ' ',
          'now'
        ])
      })

      it('should render a tag around another one left open', () => {
        const format = rich(tags)

        expect(format('<strong>Hello<br>world</strong> end', locale)).toEqual([
          {
            type: 'strong',
            children: ['Hello', 'world']
          },
          ' end'
        ])
        expect(format('<link>a<strong>b</link>c</strong>', locale)).toEqual([
          {
            type: 'link',
            children: ['a', 'b']
          },
          'c'
        ])
      })

      it('should ignore malformed known tags and keep text content', () => {
        expect(rich(tags)('Read <link>guidelines.', locale)).toEqual([
          'Read ',
          'guidelines.'
        ])
      })

      it('should ignore a closing tag without an open one', () => {
        expect(rich(tags)('Read</strong> <link>the</strong> guide</link>', locale)).toEqual([
          'Read',
          ' ',
          {
            type: 'link',
            children: ['the', ' guide']
          }
        ])
      })

      it('should map self-closing tags', () => {
        expect(rich(tags)('First line<br/>second line', locale)).toEqual([
          'First line',
          {
            type: 'br',
            children: []
          },
          'second line'
        ])
        expect(rich(tags)('First line<br />second line', locale)).toEqual([
          'First line',
          {
            type: 'br',
            children: []
          },
          'second line'
        ])
      })

      it('should map self-closing tags inside other tags', () => {
        expect(rich(tags)('<strong>First<br/>second</strong>', locale)).toEqual([
          {
            type: 'strong',
            children: [
              'First',
              {
                type: 'br',
                children: []
              },
              'second'
            ]
          }
        ])
      })

      it('should ignore unknown self-closing tags', () => {
        expect(rich(tags)('First<hr/>second', locale)).toEqual([
          'First',
          'second'
        ])
      })

      it('should support nested calls in tag handlers', () => {
        const nestedTags = {
          ...tags,
          wrap: (chunks: (string | Node)[]) => ({
            type: 'wrap',
            children: [...chunks, ...rich(tags)('<strong>inner</strong>', locale)]
          })
        }

        expect(rich(nestedTags)('<wrap>outer</wrap> and <strong>after</strong>', locale)).toEqual([
          {
            type: 'wrap',
            children: [
              'outer',
              {
                type: 'strong',
                children: ['inner']
              }
            ]
          },
          ' and ',
          {
            type: 'strong',
            children: ['after']
          }
        ])
      })

      it('should pass unique index to tag handlers', () => {
        const indexedTags = {
          strong: (chunks: unknown[], _: unknown, index: number) => ({
            type: 'strong',
            index,
            children: chunks
          }),
          br: (_chunks: unknown[], _: unknown, index: number) => ({
            type: 'br',
            index,
            children: []
          })
        }

        expect(rich(indexedTags)('<strong>First</strong><br/><strong>second</strong>', locale)).toEqual([
          {
            type: 'strong',
            index: 0,
            children: ['First']
          },
          {
            type: 'br',
            index: 1,
            children: []
          },
          {
            type: 'strong',
            index: 2,
            children: ['second']
          }
        ])
      })

      it('should fill values into the message with the preformat', () => {
        const format = rich(tags, params({
          name: string(),
          count: string()
        }))

        expect(format('<strong>{name}</strong> leads with {count}', locale)({
          name: 'Rosa',
          count: '3'
        })).toEqual([
          {
            type: 'strong',
            children: ['Rosa']
          },
          ' leads with 3'
        ])
      })

      it('should keep tags in preformatted values as text', () => {
        const format = rich(tags, params({
          name: string()
        }))

        expect(format('By <strong>{name}</strong>', locale)({
          name: 'Tom <link>Jerry</link>'
        })).toEqual([
          'By ',
          {
            type: 'strong',
            children: ['Tom <link>Jerry</link>']
          }
        ])
      })

      it('should keep tags in preformatted values as text whatever characters are around them', () => {
        const format = rich(tags, params({
          name: string()
        }))

        expect(format('By <strong>{name}</strong>', locale)({
          name: 'Tom \0<link>Jerry\0</link><strong>'
        })).toEqual([
          'By ',
          {
            type: 'strong',
            children: ['Tom \0<link>Jerry\0</link><strong>']
          }
        ])
      })

      it('should fill the values of a message whose tag handler calls it again', () => {
        let nested = false
        const message = rich({
          link: (chunks: (string | Node)[]): Node => {
            const children = nested
              ? chunks
              : (nested = true, [
                ...chunks,
                ...message({
                  name: 'Jerry'
                })
              ])

            return {
              type: 'link',
              children
            }
          }
        }, params({
          name: string()
        }))('<link>{name}</link> and {name}', locale)

        expect(message({
          name: 'Tom'
        })).toEqual([
          {
            type: 'link',
            children: [
              'Tom',
              {
                type: 'link',
                children: ['Jerry']
              },
              ' and Jerry'
            ]
          },
          ' and Tom'
        ])
      })

      it('should return undefined from the message of empty input', () => {
        const format = rich(tags, params({
          name: string()
        }))

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toBeUndefined()
      })

      it('should choose a plural form with the preformat', () => {
        const format = rich(tags, plural('count'))
        const message = format({
          one: '<strong>{count}</strong> plant',
          other: '<strong>{count}</strong> plants'
        }, locale)
        const plants = [
          {
            type: 'strong',
            children: ['3']
          },
          ' plants'
        ]

        expect(message({
          count: 3
        })).toEqual(plants)
      })

      it('should format the value of a plural form with params', () => {
        const format = rich(tags, params({
          count: number()
        }, plural('count')))

        expect(format({
          one: '<strong>{count}</strong> plant',
          other: '<strong>{count}</strong> plants'
        }, locale)({
          count: 1284
        })).toEqual([
          {
            type: 'strong',
            children: ['1,284']
          },
          ' plants'
        ])
      })

      it('should choose a case with the preformat', () => {
        const format = rich(tags, params({
          name: string()
        }, match('role')))

        expect(format({
          admin: '<strong>{name}</strong> runs the garden',
          member: '<strong>{name}</strong> tends the garden'
        }, locale)({
          name: 'Ada',
          role: 'member'
        })).toEqual([
          {
            type: 'strong',
            children: ['Ada']
          },
          ' tends the garden'
        ])
      })

      it('should choose nested cases and plural forms with the preformat', () => {
        const format = rich(tags, match('role', cases({
          admin: plural('count'),
          member: plural('count')
        })))

        expect(format({
          admin: {
            one: '<strong>Admin</strong> of {count} garden',
            other: '<strong>Admin</strong> of {count} gardens'
          },
          member: {
            one: '<strong>Member</strong> of {count} garden',
            other: '<strong>Member</strong> of {count} gardens'
          }
        }, locale)({
          role: 'member',
          count: 2
        })).toEqual([
          {
            type: 'strong',
            children: ['Member']
          },
          ' of 2 gardens'
        ])
      })

      it('should keep tags in values of a plural form as text', () => {
        const format = rich(tags, params({
          name: string()
        }, plural('count')))

        expect(format({
          one: '<strong>{name}</strong> has {count} plant',
          other: '<strong>{name}</strong> has {count} plants'
        }, locale)({
          name: 'Tom <link>Jerry</link>',
          count: 2
        })).toEqual([
          {
            type: 'strong',
            children: ['Tom <link>Jerry</link>']
          },
          ' has 2 plants'
        ])
      })

      it('should return undefined from the message of a missing plural form', () => {
        const format = rich(tags, plural('count'))

        expect(format({
          one: '<strong>{count}</strong> plant'
        }, locale)({
          count: 2
        })).toBeUndefined()
      })

      it('should pass the values of the call to the tag handlers', () => {
        const format = rich({
          time: (chunks: (string | Node)[], values) => {
            expectTypeOf(values).toEqualTypeOf<{
              when: string | undefined
              date: string | undefined
            }>()

            return {
              type: 'time',
              dateTime: values.date,
              children: chunks
            }
          }
        }, params({
          when: string(),
          date: string()
        }))

        expect(format('Last update <time>{when}</time>', locale)({
          when: '14 days ago',
          date: '2026-11-08'
        })).toEqual([
          'Last update ',
          {
            type: 'time',
            dateTime: '2026-11-08',
            children: ['14 days ago']
          }
        ])
      })

      it('should pass the values read from signals', () => {
        const format = rich({
          time: (chunks: (string | Node)[], { date }) => ({
            type: 'time',
            dateTime: date,
            children: chunks
          })
        }, params({
          when: string(),
          date: string()
        }))

        expect(format('<time>{when}</time>', locale)({
          when: signal('14 days ago'),
          date: () => '2026-11-08'
        })).toEqual([
          {
            type: 'time',
            dateTime: '2026-11-08',
            children: ['14 days ago']
          }
        ])
      })

      it('should pass the values as they are, not formatted, to the tags of a plural form', () => {
        const format = rich({
          strong: (chunks: (string | Node)[], { count }) => ({
            type: 'strong',
            count,
            children: chunks
          })
        }, params({
          count: number()
        }, plural('count')))

        expect(format({
          one: '<strong>{count}</strong> plant',
          other: '<strong>{count}</strong> plants'
        }, locale)({
          count: 1284
        })).toEqual([
          {
            type: 'strong',
            count: 1284,
            children: ['1,284']
          },
          ' plants'
        ])
      })

      it('should pass the values to the tag handlers of a case', () => {
        const format = rich({
          strong: (chunks: (string | Node)[], { role }) => ({
            type: 'strong',
            role,
            children: chunks
          })
        }, params({
          name: string()
        }, match('role')))

        expect(format({
          admin: '<strong>{name}</strong> runs the garden',
          member: '<strong>{name}</strong> tends the garden'
        }, locale)({
          name: 'Ada',
          role: 'member'
        })).toEqual([
          {
            type: 'strong',
            role: 'member',
            children: ['Ada']
          },
          ' tends the garden'
        ])
      })

      it('should pass the values to nested tags', () => {
        const format = rich({
          link: (chunks: (string | Node)[], { href }) => ({
            type: 'link',
            href,
            children: chunks
          }),
          strong: (chunks: (string | Node)[], { href }) => ({
            type: 'strong',
            href,
            children: chunks
          })
        }, params({
          name: string(),
          href: string()
        }))

        expect(format('<link>By <strong>{name}</strong></link>', locale)({
          name: 'Ada',
          href: '/ada'
        })).toEqual([
          {
            type: 'link',
            href: '/ada',
            children: [
              'By ',
              {
                type: 'strong',
                href: '/ada',
                children: ['Ada']
              }
            ]
          }
        ])
      })

      it('should pass no values to the tag handlers without a preformat', () => {
        const format = rich({
          strong: (chunks: (string | Node)[], values) => {
            expectTypeOf(values).toEqualTypeOf<{}>()

            return {
              type: 'strong',
              values,
              children: chunks
            }
          }
        })

        expect(format('<strong>Ada</strong>', locale)).toEqual([
          {
            type: 'strong',
            values: {},
            children: ['Ada']
          }
        ])
      })

      it('should pass the values and the index to a self-closing tag', () => {
        const format = rich({
          avatar: (chunks: (string | Node)[], { name }, index) => ({
            type: 'avatar',
            name,
            index,
            children: chunks
          })
        }, params({
          name: string()
        }))

        expect(format('<avatar/> {name}', locale)({
          name: 'Ada'
        })).toEqual([
          {
            type: 'avatar',
            name: 'Ada',
            index: 0,
            children: []
          },
          ' Ada'
        ])
      })

      it('should render a fallback message', () => {
        const format = rich(tags, fallback(params({
          name: string()
        }), 'By <strong>{name}</strong>'))

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toEqual([
          'By ',
          {
            type: 'strong',
            children: ['Ada']
          }
        ])
      })

      it('should give no chunks for an empty translation', () => {
        expect(rich(tags)('', locale)).toEqual([])
      })

      it('should be typed to give a function when every value can be omitted', () => {
        const format = rich(tags, params({
          name: fallback(string(), 'Guest')
        }))
        const message = format('Hi, <strong>{name}</strong>', locale)

        expectTypeOf(message).toBeFunction()
        expect(message({})).toEqual([
          'Hi, ',
          {
            type: 'strong',
            children: ['Guest']
          }
        ])
      })

      it('should be typed to take the chunks in what a handler returns', () => {
        const format = rich({
          link: (chunks, _, index) => ({
            key: index,
            children: chunks
          })
        })

        expectTypeOf(format('Read <link>the docs</link>', locale)).toEqualTypeOf<any[]>()
      })

      it('should take only a format of a text', () => {
        // @ts-expect-error a function goes around the whole message, `wrap(rich(...), fn)`
        rich(tags, wrap(params({
          name: string()
        }), (message, values) => message(values)))
      })
    })
  })
})
