import {
  vi,
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import {
  effect,
  resolved,
  signal,
  task,
  waitTasks
} from '@nano_kit/store'
import { datetime } from './format/datetime.js'
import { fallback } from './format/fallback.js'
import { format } from './format/format.js'
import { markup } from './format/markup.js'
import { number } from './format/number.js'
import { params } from './format/params.js'
import { plural } from './format/plural.js'
import { rich } from './format/rich.js'
import {
  string,
  uppercase
} from './format/string.js'
import { wrap } from './format/wrap.js'
import type { NamespaceLoader } from './intl.type.js'
import { intl } from './intl.js'

interface Translations {
  user: {
    title: string
    greeting: string
  }
  settings: {
    title: string
  }
  stats: {
    count: number
  }
}

const staticTranslations = {
  user: {
    title: 'Profile',
    greeting: 'Hello, {name}!'
  },
  settings: {
    title: 'Settings'
  },
  stats: {
    count: 1234.5
  }
} satisfies Translations
const localeTranslations = {
  'en-US': staticTranslations,
  'de-DE': {
    user: {
      title: 'Profil',
      greeting: 'Hallo, {name}!'
    },
    settings: {
      title: 'Einstellungen'
    },
    stats: {
      count: 1234.5
    }
  }
}

describe('intl', () => {
  describe('intl', () => {
    describe('loader', () => {
      it('should expose static full data loader state', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )

        expect(ctx.$loading()).toBe(false)
        expect(ctx.$error()).toBeNull()
      })

      it('should resolve async full data loader state', async () => {
        const {
          promise,
          resolve
        } = Promise.withResolvers<Translations>()
        const ctx = intl(
          () => 'en-US',
          resolved(promise)
        )

        expect(ctx.$loading()).toBe(true)
        expect(ctx.$error()).toBeNull()

        resolve(staticTranslations)
        await promise

        expect(ctx.$loading()).toBe(false)
        expect(ctx.$error()).toBeNull()
      })

      it('should expose the message of the error a full data loader is rejected with', async () => {
        const error = new Error('translations failed')
        const {
          promise,
          reject
        } = Promise.withResolvers<Translations>()
        const ctx = intl(
          () => 'en-US',
          resolved(promise)
        )

        expect(ctx.$loading()).toBe(true)
        expect(ctx.$error()).toBeNull()

        reject(error)
        await promise.catch(() => {})

        expect(ctx.$loading()).toBe(false)
        expect(ctx.$error()).toBe('translations failed')
      })

      it('should expose the message of the error a namespace loader is rejected with', async () => {
        const promise = Promise.reject(new Error('user failed'))
        const ctx = intl(
          () => 'en-US',
          (() => resolved(promise)) as NamespaceLoader<Translations>
        )
        const [, $error] = ctx.messages('user')

        expect($error()).toBeNull()

        await promise.catch(() => {})

        expect($error()).toBe('user failed')
      })

      it('should expose an error that is a string already as it is', () => {
        const $error = signal<string | null>(null)
        const ctx = intl(
          () => 'en-US',
          [signal(staticTranslations), $error, signal(false)]
        )

        expect(ctx.$error()).toBeNull()

        $error('Offline')

        expect(ctx.$error()).toBe('Offline')
      })

      it('should resolve async namespace loader state', async () => {
        const {
          promise,
          resolve
        } = Promise.withResolvers<Translations['user']>()
        const namespaceData: {
          [K in keyof Translations]: Translations[K] | Promise<Translations[K]>
        } = {
          user: promise,
          settings: staticTranslations.settings,
          stats: staticTranslations.stats
        }
        const ctx = intl(
          () => 'en-US',
          (namespace => resolved(namespaceData[namespace])) as NamespaceLoader<Translations>
        )
        const [$t, $error, $pending] = ctx.messages('user', {
          title: string()
        })

        expect($pending()).toBe(true)
        expect($error()).toBeNull()
        expect($t().title).toBeUndefined()

        resolve(staticTranslations.user)
        await promise

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Profile')
      })

      it('should react to locale changes in full data loader', () => {
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const ctx = intl(
          $locale,
          resolved(() => localeTranslations[$locale()])
        )
        const [$t] = ctx.messages('user', {
          title: string()
        })

        expect($t().title).toBe('Profile')

        $locale('de-DE')

        expect($t().title).toBe('Profil')
      })

      it('should use the given locale until the first translations load', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(Promise.withResolvers<Translations>().promise)
        )

        expect(ctx.$locale()).toBe('en-US')
      })

      it('should show cached translations read first while they revalidate', () => {
        const ctx = intl(
          () => 'en-US',
          [signal(localeTranslations['en-US']), signal(undefined), signal(true)] as const
        )
        const [$t] = ctx.messages('user', {
          title: string()
        })

        expect($t().title).toBe('Profile')
      })

      it('should keep the previous locale and translations while the next locale loads', () => {
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const $data = signal<Translations | null>(localeTranslations['en-US'])
        const $loading = signal(false)
        const ctx = intl(
          $locale,
          [$data, signal(undefined), $loading] as const
        )
        const [$user] = ctx.messages('user', {
          title: string()
        })
        const [$stats] = ctx.messages('stats', {
          count: number()
        })

        expect($user().title).toBe('Profile')
        expect($stats().count).toBe('1,234.5')

        $locale('de-DE')
        $data(null)
        $loading(true)

        expect(ctx.$locale()).toBe('en-US')
        expect($user().title).toBe('Profile')
        expect($stats().count).toBe('1,234.5')

        $data(localeTranslations['de-DE'])
        $loading(false)

        expect(ctx.$locale()).toBe('de-DE')
        expect($user().title).toBe('Profil')
        expect($stats().count).toBe('1.234,5')
      })

      it('should keep the previous locale while stale translations of the next one are pending', async () => {
        const {
          promise,
          resolve
        } = Promise.withResolvers<Translations>()
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const ctx = intl(
          $locale,
          resolved(() => ($locale() === 'en-US' ? localeTranslations['en-US'] : promise))
        )
        const [$t] = ctx.messages('stats', {
          count: number()
        })

        expect($t().count).toBe('1,234.5')

        $locale('de-DE')

        expect(ctx.$loading()).toBe(true)
        expect($t().count).toBe('1,234.5')

        resolve(localeTranslations['de-DE'])
        await promise

        expect(ctx.$locale()).toBe('de-DE')
        expect($t().count).toBe('1.234,5')
      })

      it('should keep the previous locale when the next one fails to load', () => {
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const $data = signal<Translations | null>(localeTranslations['en-US'])
        const $error = signal<unknown>(undefined)
        const ctx = intl(
          $locale,
          [$data, $error, signal(false)] as const
        )
        const [$t] = ctx.messages('user', {
          title: string()
        })

        expect($t().title).toBe('Profile')

        $locale('de-DE')
        $data(null)
        $error(new Error('translations failed'))

        expect(ctx.$locale()).toBe('en-US')
        expect($t().title).toBe('Profile')
      })

      it('should keep the previous locale when the promise of the next one is rejected', async () => {
        const $locale = signal('en-US')
        const loader = resolved(() => (
          $locale() === 'en-US'
            ? Promise.resolve(staticTranslations)
            : Promise.reject(new Error('Offline'))
        ))
        const ctx = intl($locale, loader)
        const [$t] = ctx.messages('stats', {
          count: number()
        })
        const off = effect(() => {
          $t()
        })

        await waitTasks($t)

        expect($t().count).toBe('1,234.5')

        $locale('de-DE')
        await waitTasks($t)

        expect(ctx.$error()).toBe('Offline')
        expect(ctx.$locale()).toBe('en-US')
        expect($t().count).toBe('1,234.5')

        $locale('en-US')
        await waitTasks($t)

        expect(ctx.$error()).toBeNull()
        expect(ctx.$locale()).toBe('en-US')
        off()
      })

      it('should switch to the translations that a failed refresh leaves', () => {
        const $locale = signal('en-US')
        const $data = signal<Translations>(localeTranslations['en-US'])
        const $error = signal<unknown>()
        const ctx = intl($locale, [$data, $error, signal(false)])
        const [$t] = ctx.messages('user', {
          title: string()
        })

        expect($t().title).toBe('Profile')

        $error(new Error('Offline'))
        $locale('de-DE')
        $data(localeTranslations['de-DE'])

        expect($t().title).toBe('Profil')
        expect(ctx.$locale()).toBe('de-DE')
      })

      it('should wait for the translations while they load', async () => {
        const $data = signal<Translations | null>(null)
        const $loading = signal(false)
        const ctx = intl(
          () => 'en-US',
          [$data, signal(undefined), $loading] as const
        )
        const [$t] = ctx.messages('user', {
          title: string()
        })

        expect($t().title).toBeUndefined()

        $loading(true)
        task($data, new Promise<void>((resolve) => {
          setTimeout(() => {
            $data(localeTranslations['en-US'])
            $loading(false)
            resolve()
          })
        }))

        expect($t().title).toBeUndefined()

        await waitTasks($t)

        expect($t().title).toBe('Profile')
      })

      it('should keep the previous locale of a namespace until its translations load', async () => {
        const {
          promise,
          resolve
        } = Promise.withResolvers<Translations['stats']>()
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const ctx = intl(
          $locale,
          ((namespace: keyof Translations) => resolved(() => {
            const locale = $locale()

            return namespace === 'stats' && locale === 'de-DE' ? promise : localeTranslations[locale][namespace] as Translations['stats']
          })) as NamespaceLoader<Translations>
        )
        const [$user] = ctx.messages('user', {
          title: string()
        })
        const [$stats, , $pending] = ctx.messages('stats', {
          count: number(),
          amount: format(number())
        })

        expect($user().title).toBe('Profile')
        expect($stats().count).toBe('1,234.5')

        $locale('de-DE')

        expect(ctx.$locale()).toBe('de-DE')
        expect($user().title).toBe('Profil')
        expect($pending()).toBe(true)
        expect($stats().count).toBe('1,234.5')
        expect($stats().amount(0.5)).toBe('0.5')

        resolve(localeTranslations['de-DE'].stats)
        await promise

        expect($pending()).toBe(false)
        expect($stats().count).toBe('1.234,5')
        expect($stats().amount(0.5)).toBe('0,5')
      })

      it('should be typed to have no common state with a namespace loader', () => {
        const ctx = intl(
          () => 'en-US',
          (namespace => resolved(staticTranslations[namespace])) as NamespaceLoader<Translations>
        )

        expectTypeOf(ctx).not.toHaveProperty('$loading')
        expectTypeOf(ctx).not.toHaveProperty('$error')
      })
    })

    describe('messages', () => {
      it('should create formatted messages from static full data loader', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t, $error, $pending] = ctx.messages('user', {
          title: string(),
          greeting: params({
            name: string()
          })
        })

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Profile')
        expect($t().greeting({
          name: 'Ada'
        })).toBe('Hello, Ada!')
      })

      it('should create fallback messages from missing values', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t, $error, $pending] = ctx.messages('settings', {
          title: fallback(string(), 'Fallback'),
          missing: fallback(string(), 'Missing')
        })

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Settings')
        expect($t().missing).toBe('Missing')
      })

      it('should warn about a missing message', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          missing: fallback(string(), 'Missing')
        })

        expect($t().missing).toBe('Missing')
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"settings.missing"'))
        warn.mockRestore()
      })

      it('should warn about a missing message with values', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          plants: plural('count')
        })

        expect($t().plants({
          count: 2
        })).toBeUndefined()
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"settings.plants" for locale "en-US"'))
        warn.mockRestore()
      })

      it('should warn about a missing message inside a format that renders it', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const greeting = params({
          name: string()
        })
        const [$t] = ctx.messages('settings', {
          tags: rich({}, greeting),
          html: markup({}, greeting),
          upper: uppercase(greeting)
        })

        expect($t().html({
          name: 'Ada'
        })).toBeUndefined()
        expect(warn.mock.calls.map(([message]) => (message as string).match(/"(.+?)"/)![1])).toEqual([
          'settings.tags',
          'settings.html',
          'settings.upper'
        ])
        warn.mockRestore()
      })

      it('should not warn before the translations load', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(Promise.withResolvers<Translations>().promise)
        )
        const [$t] = ctx.messages('settings', {
          title: string(),
          plants: plural('count')
        })

        expect($t().title).toBeUndefined()
        expect($t().plants({
          count: 2
        })).toBeUndefined()
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })

      it('should not warn about a formatter message', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          number: format(number())
        })

        expect($t().number(1234.5)).toBe('1,234.5')
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })

      it('should not warn about a message of several formats of the call', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          number: wrap({
            integer: format(number({
              maximumFractionDigits: 0
            })),
            decimal: format(number())
          }, (t, value: number) => (value > 1000 ? t.integer(value) : t.decimal(value)))
        })

        expect($t().number(1234.5)).toBe('1,235')
        expect($t().number(12.5)).toBe('12.5')
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })

      it('should not warn about a wrapped formatter message', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          price: wrap(format(number()), (message, cents: number) => message(cents / 100))
        })

        expect($t().price(123450)).toBe('1,234.5')
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })

      it('should not warn about an uppercased formatter message', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          month: uppercase(format(datetime({
            month: 'short',
            timeZone: 'UTC'
          })))
        })

        expect($t().month(new Date('2024-01-02T00:00:00Z'))).toBe('JAN')
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
      })

      it('should expose raw messages from partial scheme', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t, $error, $pending] = ctx.messages('user', {
          greeting: params({
            name: string()
          })
        })

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Profile')
        expect($t.$title()).toBe('Profile')
        expect($t().greeting({
          name: 'Ada'
        })).toBe('Hello, Ada!')
        expect($t.greeting({
          name: 'Ada'
        })()).toBe('Hello, Ada!')
      })

      it('should expose raw messages from empty scheme', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t, $error, $pending] = ctx.messages('settings')

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Settings')
        expect($t.$title()).toBe('Settings')
      })

      it('should create computed messages without translation values', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t, $error, $pending] = ctx.messages('settings', {
          title: string(),
          number: format(number())
        })

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Settings')
        expect($t().number(1234.5)).toBe('1,234.5')
      })

      it('should create formatted messages from static namespace loader', () => {
        const ctx = intl(
          () => 'en-US',
          (namespace => resolved(staticTranslations[namespace])) as NamespaceLoader<Translations>
        )
        const [$t, $error, $pending] = ctx.messages('user', {
          title: string()
        })

        expect($pending()).toBe(false)
        expect($error()).toBeNull()
        expect($t().title).toBe('Profile')
      })

      it('should expose signal props and param shortcuts', () => {
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const ctx = intl(
          $locale,
          resolved(() => localeTranslations[$locale()])
        )
        const [$t] = ctx.messages('user', {
          title: string(),
          greeting: params({
            name: string()
          })
        })

        expect($t.$title()).toBe('Profile')
        expect($t.greeting({
          name: 'Ada'
        })()).toBe('Hello, Ada!')

        $locale('de-DE')

        expect($t.$title()).toBe('Profil')
        expect($t.greeting({
          name: 'Ada'
        })()).toBe('Hallo, Ada!')
      })

      it('should subscribe a param shortcut of a formatter message to a signal', () => {
        const ctx = intl(
          () => 'en-US',
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('settings', {
          number: format(number())
        })
        const $value = signal(1234.5)
        const $number = $t.number($value)

        expect($number()).toBe('1,234.5')

        $value(42)

        expect($number()).toBe('42')
      })

      it('should keep call options as the value and locale of a shortcut change', () => {
        const $locale = signal('en-US')
        const ctx = intl($locale, resolved(staticTranslations))
        const [$t] = ctx.messages('settings', {
          amount: format(number({
            minimumFractionDigits: 1
          }))
        })
        const $value = signal(12)
        const $amount = $t.amount($value, {
          minimumFractionDigits: 2
        })

        expect($amount()).toBe('12.00')
        expect($t().amount(12)).toBe('12.0')

        $value(34)

        expect($amount()).toBe('34.00')

        $locale('de-DE')

        expect($amount()).toBe('34,00')
        expect($t().amount(34, {
          minimumFractionDigits: 2
        })).toBe('34,00')
      })

      it('should follow signals and accessors in the options of a formatter shortcut', () => {
        const ctx = intl(() => 'en-US', resolved(staticTranslations))
        const [$t] = ctx.messages('settings', {
          amount: format(number({
            style: 'currency',
            currency: 'USD'
          }))
        })
        const $currency = signal('GBP')
        const $digits = signal(2)
        const options = {
          currency: $currency,
          minimumFractionDigits: () => $digits()
        }
        const $amount = $t.amount(12, options)

        expect($amount()).toBe('£12.00')

        $currency('EUR')

        expect($amount()).toBe('€12.00')

        $digits(0)

        expect($amount()).toBe('€12')
        expect($t().amount(12, options)).toBe('€12')
        expect($t().amount(12)).toBe('$12.00')
      })

      it('should expose messages named as properties of a function', () => {
        const ctx = intl(() => 'en-US', resolved({
          plant: {
            name: 'Plant {name}',
            length: 'Height {length}'
          }
        }))
        const [$t] = ctx.messages('plant', {
          name: params({
            name: string()
          }),
          length: params({
            length: number()
          })
        })

        expect($t.name({
          name: 'Monstera'
        })()).toBe('Plant Monstera')
        expect($t.length({
          length: 1200
        })()).toBe('Height 1,200')
        expect($t.$name()({
          name: 'Monstera'
        })).toBe('Plant Monstera')
      })

      it('should return the same signal of a message', () => {
        const ctx = intl(() => 'en-US', resolved(staticTranslations))
        const [$t] = ctx.messages('user')

        expect($t.$title).toBe($t.$title)
      })

      it('should not be taken for a promise', async () => {
        const ctx = intl(() => 'en-US', resolved(staticTranslations))
        const [$t] = ctx.messages('user')

        expect(await $t).toBe($t)
      })

      it('should be listened as a signal', () => {
        const $locale = signal<keyof typeof localeTranslations>('en-US')
        const ctx = intl($locale, resolved(() => localeTranslations[$locale()]))
        const [$t] = ctx.messages('user')
        const titles: (string | undefined)[] = []
        const stop = effect(() => {
          titles.push($t().title)
        })

        $locale('de-DE')
        stop()

        expect(titles).toEqual(['Profile', 'Profil'])
      })

      it('should be typed by the scheme and the translations', () => {
        const ctx = intl(() => 'en-US', resolved(staticTranslations))
        const [$t] = ctx.messages('user', {
          greeting: params({
            name: string()
          }),
          amount: format(number())
        })

        expectTypeOf($t().title).toEqualTypeOf<string | undefined>()
        expectTypeOf($t.$title()).toEqualTypeOf<string | undefined>()
        expectTypeOf($t().greeting({
          name: 'Ada'
        })).toEqualTypeOf<string | undefined>()
        expectTypeOf($t.amount(12)()).toEqualTypeOf<string>()
        expectTypeOf($t.amount(null)()).toEqualTypeOf<string | undefined>()
        expectTypeOf($t).not.toHaveProperty('title')
        ctx.messages('stats', {
          // @ts-expect-error the count is a number, not a text
          count: string()
        })
      })

      it('should react to locale changes in message formats', () => {
        const $locale = signal('en-US')
        const ctx = intl(
          $locale,
          resolved(staticTranslations)
        )
        const [$t] = ctx.messages('stats', {
          count: number()
        })

        expect($t().count).toBe('1,234.5')

        $locale('de-DE')

        expect($t().count).toBe('1.234,5')
      })
    })
  })
})
