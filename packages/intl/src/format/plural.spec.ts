import {
  describe,
  expect,
  it
} from 'vitest'
import {
  computed,
  signal
} from '@nano_kit/store'
import { raw } from './raw.js'
import {
  string,
  uppercase
} from './string.js'
import {
  match,
  cases
} from './match.js'
import { params } from './params.js'
import {
  plural,
  forms
} from './plural.js'

const locale = 'en-US'

describe('intl', () => {
  describe('format', () => {
    describe('plural', () => {
      it('should select plural form by param value', () => {
        const format = plural('count', forms({
          one: string(),
          other: string()
        }))

        expect(format({
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 1
        })).toBe('1 item')

        expect(format({
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 2
        })).toBe('2 items')
      })

      it('should select input form without forms resolver', () => {
        const format = plural('count')

        expect(format({
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 2
        })).toBe('2 items')
      })

      it('should format the number of the form', () => {
        const format = plural('count')

        expect(format({
          other: '{count} items'
        }, locale)({
          count: 1284
        })).toBe('1,284 items')
      })

      it('should select input form with options without forms resolver', () => {
        const format = plural('place', {
          type: 'ordinal'
        })

        expect(format({
          one: '{place}st',
          two: '{place}nd',
          few: '{place}rd',
          other: '{place}th'
        }, locale)({
          place: 2
        })).toBe('2nd')
      })

      it('should use exact numeric forms before plural rules', () => {
        const format = plural('count', forms({
          0: string(),
          one: string(),
          other: string()
        }))

        expect(format({
          0: 'No items',
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 0
        })).toBe('No items')
      })

      it('should fallback to other form when selected form is missing', () => {
        const format = plural('count', forms({
          other: string()
        }))

        expect(format({
          other: '{count} items'
        }, locale)({
          count: 1
        })).toBe('1 items')
      })

      it('should fallback to many form when other form is missing', () => {
        const format = plural('count', forms({
          many: string()
        }))

        expect(format({
          many: '{count} items'
        }, locale)({
          count: 1
        })).toBe('1 items')
      })

      it('should skip declared forms that the translation does not have', () => {
        const format = plural('count', forms({
          0: string(),
          one: string(),
          few: string(),
          many: string(),
          other: string()
        }))
        const message = format({
          one: '{count} лайк',
          few: '{count} лайка',
          many: '{count} лайков'
        }, 'ru')

        expect(message({
          count: 0
        })).toBe('0 лайков')
        expect(message({
          count: 1.5
        })).toBe('1,5 лайков')
      })

      it('should use Intl.PluralRules options', () => {
        const format = plural(
          'place',
          {
            type: 'ordinal'
          },
          forms({
            one: string(),
            two: string(),
            few: string(),
            other: string()
          })
        )

        expect(format({
          one: '{place}st',
          two: '{place}nd',
          few: '{place}rd',
          other: '{place}th'
        }, locale)({
          place: 2
        })).toBe('2nd')
      })

      it('should compose nested plural and select formatters', () => {
        const format = plural('count', forms({
          one: match('gender', cases({
            male: string(),
            female: string(),
            other: string()
          })),
          other: match('gender', cases({
            male: string(),
            female: string(),
            other: string()
          }))
        }))({
          one: {
            male: 'He has one task',
            female: 'She has one task',
            other: 'They have one task'
          },
          other: {
            male: 'He has {count} tasks',
            female: 'She has {count} tasks',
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

      it('should compose select cases and input plural without resolver', () => {
        const format = match('gender', cases({
          male: plural('count'),
          female: plural('count')
        }))

        expect(format({
          male: {
            one: 'He has one task',
            other: 'He has {count} tasks'
          },
          female: {
            one: 'She has one task',
            other: 'She has {count} tasks'
          }
        }, locale)({
          gender: 'female',
          count: 3
        })).toBe('She has 3 tasks')
      })

      it('should use a string translation for every form', () => {
        const format = plural('count')

        expect(format('{count} going', locale)({
          count: 1
        })).toBe('1 going')
      })

      it('should use a string translation for every form with forms resolver', () => {
        const format = plural('count', forms({
          one: string(),
          other: string()
        }))

        expect(format('{count} going', locale)({
          count: 1
        })).toBe('1 going')
      })

      it('should put a string translation through the format of the form', () => {
        const format = plural('count', forms({
          other: uppercase(string())
        }))

        expect(format('{count} likes', locale)({
          count: 2
        })).toBe('2 LIKES')
      })

      it('should fill in the value of forms with transformed case', () => {
        const format = plural('count', forms({
          one: uppercase(string()),
          other: uppercase(string())
        }))

        expect(format({
          one: '{count} item',
          other: '{count} items'
        }, locale)({
          count: 3
        })).toBe('3 ITEMS')
      })

      it('should select the form of the number as it is shown', () => {
        const format = plural('rating', {
          minimumFractionDigits: 1
        })({
          one: '{rating} star',
          other: '{rating} stars'
        }, locale)

        expect(format({
          rating: 1
        })).toBe('1.0 stars')
        expect(format({
          rating: 4.5
        })).toBe('4.5 stars')
      })

      it('should round the number before selecting the form', () => {
        const format = plural('hours', {
          maximumFractionDigits: 0
        })({
          one: '{hours} hour',
          other: '{hours} hours'
        }, locale)

        expect(format({
          hours: 1.2
        })).toBe('1 hour')
      })

      it('should select the form of a compact number', () => {
        const format = plural('views', {
          notation: 'compact'
        })({
          one: '{views} vue',
          many: '{views} de vues',
          other: '{views} vues'
        }, 'fr')

        expect(format({
          views: 2_000_000
        })).toBe('2\u00a0M de vues')
      })

      it('should format the number in the digits of the locale', () => {
        const format = plural('count')({
          other: '{count} ماده'
        }, 'fa')

        expect(format({
          count: 12
        })).toBe('۱۲ ماده')
      })

      it('should format a year without a thousands separator in the digits of the locale', () => {
        const format = plural('year', {
          useGrouping: false
        })
        const translation = {
          other: 'Since {year}'
        }

        expect(format(translation, locale)({
          year: 2026
        })).toBe('Since 2026')
        expect(format(translation, 'fa')({
          year: 2026
        })).toBe('Since ۲۰۲۶')
      })

      it('should leave the number as it is for a param of its own', () => {
        const format = params({
          year: raw<number>()
        }, plural('year'))

        expect(format({
          other: 'Year {year}'
        }, locale)({
          year: 2026
        })).toBe('Year 2026')
      })

      it('should read the number from a signal', () => {
        const $count = signal(1)
        const format = plural('count')({
          one: '{count} item',
          other: '{count} items'
        }, locale)
        const $message = computed(() => format({
          count: $count
        }))

        expect($message()).toBe('1 item')

        $count(2)

        expect($message()).toBe('2 items')
      })

      it('should return undefined for empty input', () => {
        const format = plural('count')

        expect(format(undefined, locale)({
          count: 2
        })).toBeUndefined()
      })
    })
  })
})
