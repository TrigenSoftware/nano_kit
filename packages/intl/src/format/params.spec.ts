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
import {
  cases,
  match
} from './match.js'
import { datetime } from './datetime.js'
import { fallback } from './fallback.js'
import { format } from './format.js'
import { number } from './number.js'
import {
  forms,
  plural
} from './plural.js'
import {
  lowercase,
  string,
  uppercase
} from './string.js'
import { markup } from './markup.js'
import { params } from './params.js'
import { raw } from './raw.js'
import { rich } from './rich.js'
import { wrap } from './wrap.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('params', () => {
      it('should replace placeholders with formatted params', () => {
        const format = params({
          name: string(),
          count: number({
            style: 'unit',
            unit: 'day'
          })
        })

        expect(format('Hello {name}, {count} left', locale)({
          name: 'Ada',
          count: 2
        })).toBe('Hello Ada, 2 days left')
      })

      it('should replace repeated placeholders', () => {
        const format = params({
          name: string()
        })

        expect(format('{name}, {name}!', locale)({
          name: 'Ada'
        })).toBe('Ada, Ada!')
      })

      it('should leave a placeholder in the value of another param as it is', () => {
        const format = params({
          city: string(),
          country: string()
        })

        expect(format('{city}, {country}', locale)({
          city: '{country}{COUNTRY}',
          country: 'Japan'
        })).toBe('{country}{COUNTRY}, Japan')
      })

      it('should fill placeholders of any name', () => {
        const format = params({
          'user-name': string(),
          'place.city': string(),
          имя: string()
        })

        expect(format('{user-name}, {place.city}, {имя}, { not one }, {}', locale)({
          'user-name': 'Ada',
          'place.city': 'London',
          имя: 'Ада'
        })).toBe('Ada, London, Ада, { not one }, {}')
      })

      it('should use param formatter fallbacks', () => {
        const format = params({
          name: fallback(string(), 'Guest')
        })

        expect(format('Hello {name}', locale)({})).toBe('Hello Guest')
      })

      it('should read accessor params', () => {
        const format = params({
          name: string()
        })

        expect(format('Hello {name}', locale)({
          name: () => 'Ada'
        })).toBe('Hello Ada')
      })

      it('should return undefined for empty input', () => {
        const format = params({
          name: string()
        })

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toBeUndefined()
      })

      it('should apply preformat before replacing placeholders', () => {
        const format = params(
          {
            name: string()
          },
          fallback(string(), 'Hello {name}')
        )

        expect(format(undefined, locale)({
          name: 'Ada'
        })).toBe('Hello Ada')
      })

      it('should compose with plural formatters', () => {
        const format = params(
          {
            name: string()
          },
          plural('count', forms({
            one: string(),
            other: string()
          }))
        )

        expect(format({
          one: '{name} has {count} message',
          other: '{name} has {count} messages'
        }, locale)({
          name: 'Ada',
          count: 2
        })).toBe('Ada has 2 messages')
      })

      it('should fill in the param of a plural formatter', () => {
        const format = params({
          count: number()
        }, plural('count'))

        expect(format({
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should select a plural form by the raw value of the param', () => {
        const format = params({
          count: number({
            minimumFractionDigits: 1
          })
        }, plural('count'))

        expect(format({
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 1
        })).toBe('1.0 item')
      })

      it('should leave a param it does not list to a plural formatter', () => {
        const format = params({
          name: string()
        }, plural('count'))

        expect(format({
          other: '{name} has {count}'
        }, locale)({
          name: 'Ada',
          count: 1284
        })).toBe('Ada has 1,284')
      })

      it('should fill in the param of a plain string translation', () => {
        const format = params({
          count: number()
        }, plural('count'))

        expect(format('{count} items', locale)({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should fill in the param of plural forms', () => {
        const format = params({
          count: number()
        }, plural('count', forms({
          one: fallback(string(), '{count} item'),
          other: fallback(string(), '{count} items')
        })))

        expect(format({}, locale)({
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

        expect(format({
          female: {
            other: 'She has {count} items'
          }
        }, locale)({
          gender: 'female',
          count: 1284
        })).toBe('She has 1,284 items')
      })

      it('should replace placeholders of a translation with transformed case', () => {
        const upper = params({
          name: string()
        }, uppercase(string()))
        const lower = params({
          userName: string()
        }, lowercase(string()))

        expect(upper('Hello {name}', locale)({
          name: 'Ada'
        })).toBe('HELLO Ada')
        expect(lower('Hello {userName}', locale)({
          userName: 'Ada'
        })).toBe('hello Ada')
      })

      it('should fill in the param of a match formatter', () => {
        const format = params({
          status: string()
        }, match('status'))

        expect(format({
          active: '{status} account'
        }, locale)({
          status: 'active'
        })).toBe('active account')
      })

      it('should replace a missing param with an empty string and warn', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const format = params({
          name: string()
        })

        expect(format('Hello {name}', locale)({
          name: undefined
        })).toBe('Hello ')
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"name"'))
        warn.mockRestore()
      })

      it('should keep the other values when a formatter returns undefined', () => {
        const $name = signal('private')
        const message = params({
          name: wrap(string(), name => (name === 'private' ? undefined : name)),
          count: number()
        })('{name} has {count} items', locale)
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
          name: string()
        }))('<strong>Hello {name}</strong>!', locale)

        expect(message({
          name: undefined
        })).toBe('<strong>Hello </strong>!')
      })

      it('should keep falsy values and the literal string "undefined"', () => {
        const message = params({
          count: raw<number>(),
          enabled: raw<boolean>(),
          name: string(),
          word: string()
        })('{count}/{enabled}/{name}/{word}', locale)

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
          name: string()
        }, match('role'))

        expect(format({
          member: 'Hello {name}',
          guest: 'Hello'
        }, locale)({
          role: 'guest',
          name: undefined
        })).toBe('Hello')
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })

      it('should format the value of the outer params when both list it', () => {
        const format = params({
          amount: number({
            minimumFractionDigits: 2
          })
        }, params({
          amount: number(),
          name: string()
        }))

        expect(format('{name} owes {amount}', locale)({
          name: 'Ada',
          amount: 5
        })).toBe('Ada owes 5.00')
      })

      it('should take a value of a format from the call', () => {
        const message = params({
          when: format(datetime({
            year: 'numeric',
            timeZone: 'UTC'
          }))
        })('Since {when}', locale)

        expect(message({
          when: Date.UTC(2026, 0, 1)
        })).toBe('Since 2026')
      })

      it('should take the values a wrapped format declares', () => {
        const message = params({
          price: wrap(format(number({
            style: 'currency'
          })), (message, { cents, currency }: {
            cents: number
            currency: string
          }) => message(cents / 100, {
            currency
          }))
        })('From {price}', locale)

        expect(message({
          price: {
            cents: 1250,
            currency: 'GBP'
          }
        })).toBe('From £12.50')
      })

      it('should render a text without placeholders as it is', () => {
        const message = params({})('Hello', locale)

        expect(message({})).toBe('Hello')
      })

      it('should keep an empty translation empty', () => {
        const message = params({
          name: string()
        })('', locale)

        expect(message({
          name: 'Ada'
        })).toBe('')
      })

      it('should take only a format of a text', () => {
        const tags = {
          strong: (text: string) => text
        }

        // @ts-expect-error tags go around the whole message, `markup(tags, params(...))`
        params({}, markup(tags, plural('count')))
        // @ts-expect-error tags go around the whole message, `rich(tags, params(...))`
        params({}, rich({}, plural('count')))
        // @ts-expect-error a function goes around the whole message, `wrap(params(...), fn)`
        params({}, wrap(plural('count'), (message, values) => message(values)))
      })
    })
  })
})
