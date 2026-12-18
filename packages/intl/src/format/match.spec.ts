import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import {
  computed,
  signal
} from '@nano_kit/store'
import { fallback } from './fallback.js'
import { number } from './number.js'
import { params } from './params.js'
import { string } from './string.js'
import {
  plural,
  forms
} from './plural.js'
import {
  cases,
  other,
  match
} from './match.js'
import { rich } from './rich.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('match', () => {
      it('should select case by param value', () => {
        const format = match('gender', cases({
          male: string(),
          female: string()
        }))

        expect(format({
          male: 'He invited {gender}.',
          female: 'She invited {gender}.'
        }, locale)({
          gender: 'female'
        })).toBe('She invited female.')
      })

      it('should select input case without cases resolver', () => {
        const format = match('gender')

        expect(format({
          male: 'He invited {gender}.',
          female: 'She invited {gender}.'
        }, locale)({
          gender: 'female'
        })).toBe('She invited female.')
      })

      it('should put a value with replacement patterns in as it is', () => {
        const format = match('gender')

        expect(format('Invited {gender}.', locale)({
          gender: '$&$\''
        })).toBe('Invited $&$\'.')
      })

      it('should return undefined for missing case', () => {
        const format = match('status', cases({
          active: string()
        }))

        expect(format({
          active: 'Active'
        }, locale)({
          status: 'disabled'
        })).toBeUndefined()
      })

      it('should fallback to default key for missing case', () => {
        const format = match('role', cases({
          admin: string(),
          user: string()
        }), other('user'))

        expect(format({
          admin: 'Admin area',
          user: 'User area'
        }, locale)({
          role: 'guest'
        })).toBe('User area')

        expect(format({
          admin: 'Admin area',
          user: 'User area'
        }, locale)({
          role: 'admin'
        })).toBe('Admin area')
      })

      it('should fallback to default key without cases resolver', () => {
        const format = match('role', other('user'))

        expect(format({
          admin: 'Admin area',
          user: 'User area'
        }, locale)({
          role: 'guest'
        })).toBe('User area')

        expect(format({
          admin: 'Admin area',
          user: 'User area'
        }, locale)({
          role: 'admin'
        })).toBe('Admin area')
      })

      it('should return undefined for a value that names an inherited property', () => {
        const format = match('role')({
          admin: 'Admin area',
          user: 'User area'
        }, locale)

        expect(format({
          role: 'constructor'
        })).toBeUndefined()
        expect(format({
          role: '__proto__'
        })).toBeUndefined()
        expect(format({
          role: 'valueOf'
        })).toBeUndefined()
      })

      it('should fallback to default key for a value that names an inherited property', () => {
        const format = match('role', cases({
          admin: string(),
          user: string()
        }), other('user'))({
          admin: 'Admin area',
          user: 'User area'
        }, locale)

        for (const role of [
          'constructor',
          'valueOf',
          'hasOwnProperty',
          'toString',
          '__proto__'
        ]) {
          expect(format({
            role
          })).toBe('User area')
        }
      })

      it('should select an own case named as an inherited property', () => {
        const format = match('kind', other('other'))({
          constructor: 'A constructor',
          other: 'Something else'
        }, locale)

        expect(format({
          kind: 'constructor'
        })).toBe('A constructor')
        expect(format({
          kind: 'valueOf'
        })).toBe('Something else')
      })

      it('should resolve case key with custom resolver', () => {
        const format = match(
          'role',
          cases({
            admin: string(),
            user: string()
          }),
          role => (role === 'admin' ? 'admin' : 'user')
        )

        expect(format({
          admin: 'Admin area',
          user: 'User area'
        }, locale)({
          role: 'guest'
        })).toBe('User area')
      })

      it('should pass locale to custom resolver', () => {
        const format = match(
          'case',
          cases({
            en: string(),
            other: string()
          }),
          (_value, locale) => (locale.startsWith('en') ? 'en' : 'other')
        )

        expect(format({
          en: 'English',
          other: 'Other'
        }, locale)({
          case: 'ignored'
        })).toBe('English')
      })

      it('should compose nested select and plural formatters', () => {
        const format = match('gender', cases({
          male: plural('count', forms({
            one: string(),
            other: string()
          })),
          female: plural('count', forms({
            one: string(),
            other: string()
          })),
          other: plural('count', forms({
            one: string(),
            other: string()
          }))
        }))({
          male: {
            one: 'He has one task',
            other: 'He has {count} tasks'
          },
          female: {
            one: 'She has one task',
            other: 'She has {count} tasks'
          },
          other: {
            one: 'They have one task',
            other: 'They have {count} tasks'
          }
        }, locale)

        expect(format({
          gender: 'male',
          count: 1
        })).toBe('He has one task')

        expect(format({
          gender: 'female',
          count: 3
        })).toBe('She has 3 tasks')

        expect(format({
          gender: 'other',
          count: 2
        })).toBe('They have 2 tasks')
      })

      it('should compose plural forms and input select without resolver', () => {
        const format = plural('count', forms({
          one: match('gender'),
          other: match('gender')
        }))

        expect(format({
          one: {
            male: 'He has one task',
            female: 'She has one task'
          },
          other: {
            male: 'He has {count} tasks',
            female: 'She has {count} tasks'
          }
        }, locale)({
          gender: 'female',
          count: 3
        })).toBe('She has 3 tasks')
      })

      it('should use a string translation for every case', () => {
        const format = match('gender')

        expect(format('Invited {gender}.', locale)({
          gender: 'female'
        })).toBe('Invited female.')
      })

      it('should use a string translation for every case with cases resolver', () => {
        const format = match('status', cases({
          active: string(),
          disabled: string()
        }))

        expect(format('Status {status}', locale)({
          status: 'active'
        })).toBe('Status active')
      })

      it('should use a string translation for every case with default key resolver', () => {
        const format = match('role', other('user'))

        expect(format('Area of {role}', locale)({
          role: 'guest'
        })).toBe('Area of guest')
      })

      it('should put a string translation through the format of the case', () => {
        const format = match('gender', cases({
          male: plural('count'),
          female: params({
            count: number({
              minimumFractionDigits: 1
            })
          })
        }))
        const message = format('{count} tasks', locale)

        expect(message({
          gender: 'male',
          count: 1234
        })).toBe('1,234 tasks')
        expect(message({
          gender: 'female',
          count: 1234
        })).toBe('1,234.0 tasks')
      })

      it('should take only cases that render text', () => {
        const tags = {
          strong: (chunks: unknown[]) => chunks
        }

        expectTypeOf(cases({
          admin: string(),
          // @ts-expect-error tags of a rich message map around the whole message, `rich(tags, match(...))`
          member: rich(tags)
        })).toHaveProperty('f')
      })

      it('should fill the value in as it is', () => {
        const format = match('year')

        expect(format('Season of {year}', locale)({
          year: 2026
        })).toBe('Season of 2026')
      })

      it('should fall back to the text of a case without a translation', () => {
        const format = match('status', cases({
          active: fallback(string(), 'Active {status}'),
          disabled: string()
        }))({
          disabled: 'Disabled'
        }, locale)

        expect(format({
          status: 'active'
        })).toBe('Active active')
        expect(format({
          status: 'disabled'
        })).toBe('Disabled')
      })

      it('should pick the default case when the translation has no declared one', () => {
        const format = match('type', cases({
          notFound: string(),
          forbidden: params({
            role: string()
          }),
          unknown: string()
        }), other('unknown'))
        const message = format({
          unknown: 'Something went wrong'
        }, locale)

        expect(message({
          type: 'notFound',
          role: 'guest'
        })).toBe('Something went wrong')
        expect(message({
          type: 'forbidden',
          role: 'guest'
        })).toBe('Something went wrong')
      })

      it('should pick the default case when the translation has no nested one', () => {
        const format = match('unit', cases({
          piece: plural('count'),
          box: plural('count'),
          unknown: string()
        }), other('unknown'))
        const message = format({
          piece: {
            one: '{count} piece',
            other: '{count} pieces'
          },
          unknown: 'Some'
        }, locale)

        expect(message({
          unit: 'piece',
          count: 2
        })).toBe('2 pieces')
        expect(message({
          unit: 'box',
          count: 2
        })).toBe('Some')
      })

      it('should select a case by the value of a signal', () => {
        const $role = signal('admin')
        const format = match('role')({
          admin: 'Admin area',
          user: 'User area'
        }, locale)
        const $message = computed(() => format({
          role: $role
        }))

        expect($message()).toBe('Admin area')

        $role('user')

        expect($message()).toBe('User area')
      })

      it('should return undefined for empty input', () => {
        const format = match('role')

        expect(format(undefined, locale)({
          role: 'admin'
        })).toBeUndefined()
      })
    })
  })
})
