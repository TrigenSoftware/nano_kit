import {
  vi,
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import {
  type Signalish,
  computed,
  signal
} from '@nano_kit/store'
import { datetime } from './datetime.js'
import { format } from './format.js'
import { number } from './number.js'
import {
  forms,
  plural
} from './plural.js'
import { params } from './params.js'
import { relativetime } from './relativetime.js'
import { string } from './string.js'
import { wrap } from './wrap.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('wrap', () => {
      describe('message function', () => {
        const place = wrap(params({
          city: string(),
          country: string()
        }), (message, values) => (values.city && values.country ? message(values) : values.city || values.country))

        it('should render the wrapped message when the function calls it', () => {
          expect(place('{city}, {country}', locale)({
            city: 'Kyoto',
            country: 'Japan'
          })).toBe('Kyoto, Japan')
        })

        it('should render what the function returns instead of the wrapped message', () => {
          expect(place('{city}, {country}', locale)({
            city: 'Kyoto',
            country: ''
          })).toBe('Kyoto')
        })

        it('should pass values read from accessors', () => {
          expect(place('{city}, {country}', locale)({
            city: () => '',
            country: () => 'Japan'
          })).toBe('Japan')
        })

        it('should not replace placeholders in a returned value', () => {
          expect(place('{city}, {country}', locale)({
            city: 'Lyon {country}',
            country: ''
          })).toBe('Lyon {country}')
        })

        it('should not render the wrapped message unless the function calls it', () => {
          const message = vi.fn(() => 'Hello')
          const format = wrap(() => message, () => 'Bye')

          expect(format(undefined, locale)({})).toBe('Bye')
          expect(message).not.toHaveBeenCalled()
        })

        it('should render the wrapped message with values the function passes', () => {
          const format = wrap(params({
            city: string()
          }), (message, values) => message({
            city: values.city?.trim()
          }))

          expect(format('in {city}', locale)({
            city: '  Kyoto  '
          })).toBe('in Kyoto')
        })

        it('should render nothing when the function returns nothing', () => {
          const format = wrap(plural('count'), (message, values) => (values.count ? message(values) : undefined))
          const message = format({
            one: '{count} view',
            other: '{count} views'
          }, locale)

          expect(message({
            count: 2
          })).toBe('2 views')
          expect(message({
            count: 0
          })).toBeUndefined()
        })

        it('should wrap a message composed with plural', () => {
          const format = wrap(params({
            name: string()
          }, plural('count', forms({
            one: string(),
            other: string()
          }))), (message, values) => message(values))

          expect(format({
            one: '{name} has {count} plant',
            other: '{name} has {count} plants'
          }, locale)({
            name: 'Ada',
            count: 2
          })).toBe('Ada has 2 plants')
        })

        it('should pass back the values of a param formatted for plural', () => {
          const format = wrap(params({
            count: number()
          }, plural('count')), (message, values) => (values.count === 0 ? 'No plants' : message(values)))
          const message = format({
            one: '{count} plant',
            other: '{count} plants'
          }, locale)

          expect(message({
            count: 1284
          })).toBe('1,284 plants')
          expect(message({
            count: 0
          })).toBe('No plants')
        })

        it('should pass a date of a call made with the value itself as is', () => {
          const formatDate = wrap(format(datetime({
            dateStyle: 'medium',
            timeZone: 'UTC'
          })), (message, date) => message(date))

          expect(formatDate(undefined, locale)(new Date('2024-01-02T00:00:00.000Z'))).toBe('Jan 2, 2024')
        })

        it('should pass the active locale', () => {
          const format = wrap(params({
            city: string()
          }), (message, values, locale) => message(values)?.toLocaleUpperCase(locale))

          expect(format('{city}', 'tr')({
            city: 'izmir'
          })).toBe('İZMİR')
        })
      })

      describe('declared values', () => {
        const price = wrap(format(number({
          style: 'currency'
        })), (message, {
          cents,
          currency
        }: {
          cents: number
          currency: string
        }) => message(cents / 100, {
          currency
        }))

        it('should take the values the function declares instead of those of the message', () => {
          expect(price(undefined, locale)({
            cents: 1250,
            currency: 'GBP'
          })).toBe('£12.50')
          expectTypeOf(price(undefined, locale)).toBeCallableWith({
            cents: 1250,
            currency: 'GBP'
          })
          // @ts-expect-error the message takes a price, not the number its format does
          expectTypeOf(price(undefined, locale)).toBeCallableWith(12)
        })

        it('should read the declared values from accessors', () => {
          expect(price(undefined, locale)({
            cents: () => 1250,
            currency: () => 'USD'
          })).toBe('$12.50')
        })

        it('should take a declared value that is no object', () => {
          const year = wrap(format(datetime({
            year: 'numeric',
            timeZone: 'UTC'
          })), (message, seconds: number) => message(new Date(seconds * 1000)))

          expect(year(undefined, locale)(1704153600)).toBe('2024')
          expectTypeOf(year(undefined, locale)).parameter(0).toEqualTypeOf<Signalish<number>>()
        })

        it('should take other values than the params of the message', () => {
          const greeting = wrap(params({
            name: string()
          }), (message, user: {
            first: string
            last: string
          }) => message({
            name: `${user.first} ${user.last}`
          }))

          expect(greeting('Hello, {name}', locale)({
            first: 'Ada',
            last: 'Lovelace'
          })).toBe('Hello, Ada Lovelace')
        })

        it('should keep the values of the message when the function declares none', () => {
          const amount = wrap(format(number()), (message, value) => {
            expectTypeOf(value).toEqualTypeOf<number | bigint | string | null | undefined>()

            return message(value)
          })

          expect(amount(undefined, locale)(1284)).toBe('1,284')
        })
      })

      describe('several messages', () => {
        const minute = 60_000
        const now = Date.parse('2026-06-15T12:00:00.000Z')
        const when = wrap({
          ago: format(relativetime({
            relativeTo: now,
            numeric: 'auto'
          })),
          date: format(datetime({
            dateStyle: 'medium',
            timeZone: 'UTC'
          }))
        }, (t, date: number) => (now - date < 60 * minute ? t.ago(date) : t.date(date)))

        it('should render the message the function calls', () => {
          const message = when(undefined, locale)

          expect(message(now - 5 * minute)).toBe('5 minutes ago')
          expect(message(Date.UTC(2020, 2, 4))).toBe('Mar 4, 2020')
        })

        it('should read the value from a signal', () => {
          const $date = signal(now - minute)
          const $message = computed(() => when(undefined, locale)($date))

          expect($message()).toBe('1 minute ago')

          $date(Date.UTC(2020, 2, 4))

          expect($message()).toBe('Mar 4, 2020')
        })

        it('should give each format the translation under its key', () => {
          const format = wrap({
            none: string(),
            some: plural('count')
          }, (t, values: { count: number }) => (values.count ? t.some(values) : t.none))
          const message = format({
            none: 'No plants',
            some: {
              one: '{count} plant',
              other: '{count} plants'
            }
          }, locale)

          expect(message({
            count: 0
          })).toBe('No plants')
          expect(message({
            count: 2
          })).toBe('2 plants')
        })

        it('should read each value of a plain object', () => {
          const format = wrap({
            from: params({
              date: datetime({
                dateStyle: 'medium',
                timeZone: 'UTC'
              })
            })
          }, (t, values: { at: number }, locale) => `${t.from({
            date: values.at
          })} ${locale}`)

          expect(format({
            from: 'Since {date}'
          }, locale)({
            at: signal(Date.UTC(2020, 2, 4))
          })).toBe('Since Mar 4, 2020 en-US')
        })

        it('should read a signal of a plain object', () => {
          const price = wrap({
            amount: format(number())
          }, ({ amount }, { cents }: Record<'cents', number>) => amount(cents / 100))(undefined, locale)

          expect(price(signal({
            cents: 1250
          }))).toBe('12.5')
        })

        it('should read an option signal in a message', () => {
          const $timeZone = signal('UTC')
          const message = wrap({
            date: format(datetime({
              dateStyle: 'medium'
            }))
          }, (t, date: number) => t.date(date, {
            timeZone: $timeZone
          }))(undefined, locale)

          expect(message(Date.UTC(2020, 2, 4))).toBe('Mar 4, 2020')

          $timeZone('America/New_York')

          expect(message(Date.UTC(2020, 2, 4))).toBe('Mar 3, 2020')
        })

        it('should give a function even when no message takes values', () => {
          const format = wrap({
            on: string(),
            off: string()
          }, (t, enabled: boolean) => (enabled ? t.on : t.off))

          expect(format({
            on: 'Enabled',
            off: 'Disabled'
          }, locale)(true)).toBe('Enabled')
        })

        it('should render nothing for a translation that has not loaded', () => {
          const format = wrap({
            on: string()
          }, (t, enabled: boolean) => (enabled ? t.on : undefined))

          expect(format(undefined, locale)(true)).toBeUndefined()
        })
      })

      describe('value', () => {
        it('should forward the options of a call to a wrapped format', () => {
          const amount = format(wrap(number({
            style: 'currency',
            currency: 'USD'
          }), price => `Total ${price}`))(undefined, locale)

          expect(amount(12, {
            currency: 'GBP'
          })).toBe('Total £12.00')
        })

        it('should pass the formatted value as is with the active locale', () => {
          const format = wrap(string(), (message, locale) => message?.toLocaleUpperCase(locale))

          expect(format('izmir', 'tr')).toBe('İZMİR')
        })

        it('should wrap a format of a callable message', () => {
          const formatDate = format(wrap(datetime({
            dateStyle: 'medium',
            timeZone: 'UTC'
          }), (message, locale) => message?.toLocaleUpperCase(locale)))

          expect(formatDate(undefined, locale)(new Date('2024-01-02T00:00:00.000Z'))).toBe('JAN 2, 2024')
        })
      })
    })
  })
})
