import {
  describe,
  expect,
  expectTypeOf,
  it
} from 'vitest'
import {
  resolved,
  signal
} from '@nano_kit/store'
import {
  displayname,
  format,
  intl,
  params
} from '../index.js'

const ctx = {
  $locale: () => 'en-US'
}
const currency = {
  type: 'currency'
} as const

describe('intl', () => {
  describe('format', () => {
    describe('displayname', () => {
      it('should follow the locale and the code of a callable message', () => {
        const $locale = signal('en')
        const $code = signal('GBP')
        const { messages } = intl($locale, resolved({
          priceForm: {}
        }))
        const [$t] = messages('priceForm', {
          currencyName: format(displayname(currency))
        })
        const $name = $t.currencyName($code)

        expect($name()).toBe('British Pound')

        $code('EUR')

        expect($name()).toBe('Euro')

        $locale('ja')

        expect($name()).toBe('ユーロ')
      })

      it('should honor the language display option', () => {
        const name = displayname({
          type: 'language',
          languageDisplay: 'standard'
        })

        expect(name(ctx, 'en-GB')).toBe('English (United Kingdom)')
      })

      it('should return undefined for a missing code without a fallback', () => {
        const name = displayname(currency)

        expect(name(ctx)).toBeUndefined()
      })

      it('should format the fallback code for a missing value', () => {
        const name = format(displayname('GB', {
          type: 'region'
        }))(ctx)

        expectTypeOf(name(null)).toEqualTypeOf<string>()
        expect(name(null)).toBe('United Kingdom')
      })

      it('should return the code by default when it has no name', () => {
        const name = displayname(currency)

        expect(name(ctx, 'QZZ')).toBe('QZZ')
      })

      it('should reflect a fallback override in the result of a direct call', () => {
        const name = displayname('GBP', currency)
        const missing = name(ctx, 'QZZ', {
          fallback: 'none'
        })

        expectTypeOf(missing).toEqualTypeOf<string | undefined>()
        expect(missing).toBeUndefined()
        expectTypeOf(name(ctx, 'QZZ')).toEqualTypeOf<string>()
        expect(name(ctx, 'QZZ')).toBe('QZZ')
      })

      it('should allow one call to disable the code fallback without repeating the type', () => {
        const { messages } = intl(signal('en'), resolved({
          priceForm: {}
        }))
        const [$t] = messages('priceForm', {
          currencyName: format(displayname('GBP', currency))
        })
        const options = {
          fallback: 'none'
        } as const
        const $fallback = signal<'code' | 'none'>('none')
        const $name = $t.currencyName('QZZ', {
          fallback: $fallback
        })

        expectTypeOf($name()).toEqualTypeOf<string | undefined>()
        expect($name()).toBeUndefined()

        $fallback('code')

        expect($name()).toBe('QZZ')
        expectTypeOf($t.currencyName('QZZ', {
          fallback: signal<'code'>('code')
        })()).toEqualTypeOf<string>()
        expectTypeOf($t().currencyName('QZZ', options)).toEqualTypeOf<string | undefined>()
        expectTypeOf($t.currencyName('QZZ')()).toEqualTypeOf<string>()
        expectTypeOf($t().currencyName('GBP', {
          style: 'short'
        })).toEqualTypeOf<string>()
        expect($t().currencyName('QZZ')).toBe('QZZ')
      })

      it('should distinguish a missing code from a code without a name', () => {
        const name = displayname('GBP', {
          type: 'currency',
          fallback: 'none'
        })

        expectTypeOf(name).returns.toEqualTypeOf<string | undefined>()
        expect(name(ctx)).toBe('British Pound')
        expect(name(ctx, 'QZZ')).toBeUndefined()
      })

      it('should use a fallback code for an omitted parameter', () => {
        const message = params({
          currency: displayname('GBP', currency)
        })(ctx, 'Currency: {currency}')

        expect(message({})).toBe('Currency: British Pound')
      })

      it('should leave the surrounding text intact when a code has no name', () => {
        const message = params({
          currency: displayname({
            type: 'currency',
            fallback: 'none'
          })
        })(ctx, 'Currency: {currency}')

        expect(message({
          currency: 'QZZ'
        })).toBe('Currency: ')
      })

      it('should throw for a malformed code even with fallback disabled', () => {
        const name = displayname({
          type: 'currency',
          fallback: 'none'
        })

        expect(() => name(ctx, 'GB')).toThrow(RangeError)
      })

      it('should return the raw code when formatting is disabled', () => {
        expect(displayname(false)(ctx, 'GBP')).toBe('GBP')
      })

      it('should return the raw fallback when formatting is disabled', () => {
        expect(displayname('GBP', false)(ctx)).toBe('GBP')
      })
    })
  })
})
