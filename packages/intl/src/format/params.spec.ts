import {
  vi,
  describe,
  expect,
  it
} from 'vitest'
import {
  computed,
  signal
} from '@nano_kit/store'
import type { FormatContext } from '../types.js'
import {
  cases,
  match
} from './match.js'
import { number } from './number.js'
import {
  forms,
  plural
} from './plural.js'
import {
  lowercase,
  text,
  uppercase
} from './text.js'
import { markup } from './markup.js'
import { params } from './params.js'
import { raw } from './raw.js'
import { wrap } from './wrap.js'

const ctx: FormatContext = {
  $locale: () => 'en-US'
}

describe('intl', () => {
  describe('format', () => {
    describe('params', () => {
      it('should replace placeholders with formatted params', () => {
        const format = params({
          name: text(),
          count: number({
            style: 'unit',
            unit: 'day'
          })
        })

        expect(format(ctx, 'Hello {name}, {count} left')({
          name: 'Ada',
          count: 2
        })).toBe('Hello Ada, 2 days left')
      })

      it('should replace repeated placeholders', () => {
        const format = params({
          name: text()
        })

        expect(format(ctx, '{name}, {name}!')({
          name: 'Ada'
        })).toBe('Ada, Ada!')
      })

      it('should replace placeholders in any case', () => {
        const format = params({
          name: text()
        })

        expect(format(ctx, 'Hello {Name}, {NAME}')({
          name: 'Ada'
        })).toBe('Hello Ada, Ada')
      })

      it('should leave a placeholder in the value of another param as it is', () => {
        const format = params({
          city: text(),
          country: text()
        })

        expect(format(ctx, '{city}, {country}')({
          city: '{country}{COUNTRY}',
          country: 'Japan'
        })).toBe('{country}{COUNTRY}, Japan')
      })

      it('should leave its placeholders and hand its fill over to a surrounding rich', () => {
        const fills: ((text: string) => string)[] = []
        const format = params({
          name: text()
        })

        expect(format({
          ...ctx,
          d: fills
        }, 'Hello {name}')({
          name: 'Ada'
        })).toBe('Hello {name}')
        expect(fills.map(fill => fill('Bye {name}'))).toEqual(['Bye Ada'])
      })

      it('should use param formatter fallbacks', () => {
        const format = params({
          name: text('Guest')
        })

        expect(format(ctx, 'Hello {name}')({})).toBe('Hello Guest')
      })

      it('should read accessor params', () => {
        const format = params({
          name: text()
        })

        expect(format(ctx, 'Hello {name}')({
          name: () => 'Ada'
        })).toBe('Hello Ada')
      })

      it('should return undefined for empty input', () => {
        const format = params({
          name: text()
        })

        expect(format(ctx)({
          name: 'Ada'
        })).toBeUndefined()
      })

      it('should apply preformat before replacing placeholders', () => {
        const format = params(
          {
            name: text()
          },
          text('Hello {name}')
        )

        expect(format(ctx)({
          name: 'Ada'
        })).toBe('Hello Ada')
      })

      it('should apply preformatted param functions', () => {
        const format = params(
          {
            name: text()
          },
          () => params => `Hello {name}, ${String(params.name)}`
        )

        expect(format(ctx, undefined)({
          name: 'Ada'
        })).toBe('Hello Ada, Ada')
      })

      it('should compose with plural formatters', () => {
        const format = params(
          {
            name: text()
          },
          plural('count', forms({
            one: text(),
            other: text()
          }))
        )

        expect(format(ctx, {
          one: '{name} has {count} message',
          other: '{name} has {count} messages'
        })({
          name: 'Ada',
          count: 2
        })).toBe('Ada has 2 messages')
      })

      it('should fill in the param of a plural formatter', () => {
        const format = params({
          count: number()
        }, plural('count'))

        expect(format(ctx, {
          one: '{count} item',
          other: '{count} items'
        })({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should select a plural form by the raw value of the param', () => {
        const format = params({
          count: number({
            minimumFractionDigits: 1
          })
        }, plural('count'))

        expect(format(ctx, {
          one: '{count} item',
          other: '{count} items'
        })({
          count: 1
        })).toBe('1.0 item')
      })

      it('should leave a param it does not list to a plural formatter', () => {
        const format = params({
          name: text()
        }, plural('count'))

        expect(format(ctx, {
          other: '{name} has {count}'
        })({
          name: 'Ada',
          count: 1284
        })).toBe('Ada has 1284')
      })

      it('should fill in the param of a plain string translation', () => {
        const format = params({
          count: number()
        }, plural('count'))

        expect(format(ctx, '{count} items')({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should fill in the param of plural forms', () => {
        const format = params({
          count: number()
        }, plural('count', forms({
          one: text('{count} item'),
          other: text('{count} items')
        })))

        expect(format(ctx)({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should fill in the param of a plural formatter in nested cases', () => {
        const format = params({
          count: number()
        }, match('gender', cases({
          male: plural('count'),
          female: plural('count')
        })))

        expect(format(ctx, {
          female: {
            other: 'She has {count} items'
          }
        })({
          gender: 'female',
          count: 1284
        })).toBe('She has 1,284 items')
      })

      it('should fill in the param of a plural formatter inside wrap', () => {
        const format = params({
          count: number()
        }, wrap(plural('count'), (message, values) => message(values)))

        expect(format(ctx, {
          one: '{count} item',
          other: '{count} items'
        })({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should fill in the param of a plural formatter inside markup', () => {
        const format = params({
          count: number()
        }, markup({
          strong: chunks => `<strong>${chunks}</strong>`
        }, plural('count')))

        expect(format(ctx, {
          one: '<strong>{count}</strong> item',
          other: '<strong>{count}</strong> items'
        })({
          count: 1284
        })).toBe('<strong>1,284</strong> items')
      })

      it('should replace placeholders of a translation with transformed case', () => {
        const upper = params({
          name: text()
        }, uppercase(text()))
        const lower = params({
          userName: text()
        }, lowercase(text()))

        expect(upper(ctx, 'Hello {name}')({
          name: 'Ada'
        })).toBe('HELLO Ada')
        expect(lower(ctx, 'Hello {userName}')({
          userName: 'Ada'
        })).toBe('hello Ada')
      })

      it('should fill in the param of a match formatter', () => {
        const format = params({
          status: text()
        }, match('status'))

        expect(format(ctx, {
          active: '{status} account'
        })({
          status: 'active'
        })).toBe('active account')
      })

      it('should replace a missing param with an empty string and warn', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const format = params({
          name: text()
        })

        expect(format(ctx, 'Hello {name}')({
          name: undefined
        })).toBe('Hello ')
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"name"'))
        warn.mockRestore()
      })

      it('should keep the other values when a formatter returns undefined', () => {
        const $name = signal('private')
        const message = params({
          name: wrap(text(), name => (name === 'private' ? undefined : name)),
          count: number()
        })(ctx, '{name} has {count} items')
        const $message = computed(() => message({
          name: $name,
          count: 2
        }))

        expect($message()).toBe(' has 2 items')

        $name('Ada')

        expect($message()).toBe('Ada has 2 items')
      })

      it('should keep the text and tags around a missing param', () => {
        const message = markup({
          strong: chunks => `<strong>${chunks}</strong>`
        }, params({
          name: text()
        }))(ctx, '<strong>Hello {name}</strong>!')

        expect(message({
          name: undefined
        })).toBe('<strong>Hello </strong>!')
      })

      it('should keep falsy values and the literal string "undefined"', () => {
        const message = params({
          count: raw<number>(),
          enabled: raw<boolean>(),
          name: text(),
          word: text()
        })(ctx, '{count}/{enabled}/{name}/{word}')

        expect(message({
          count: 0,
          enabled: false,
          name: '',
          word: 'undefined'
        })).toBe('0/false//undefined')
      })

      it('should ignore a missing param without a placeholder in the selected case', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const format = params({
          name: text()
        }, match('role'))

        expect(format(ctx, {
          member: 'Hello {name}',
          guest: 'Hello'
        })({
          role: 'guest',
          name: undefined
        })).toBe('Hello')
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })
    })
  })
})
