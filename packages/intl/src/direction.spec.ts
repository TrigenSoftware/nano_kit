import {
  describe,
  expect,
  it
} from 'vitest'
import { signal } from '@nano_kit/store'
import {
  direction,
  getDirection
} from './direction.js'

describe('intl', () => {
  describe('direction', () => {
    describe('getDirection', () => {
      it.each([
        'ar',
        'he',
        'iw',
        'fa-IR',
        'ur',
        'ckb',
        'sd',
        'ug',
        'dv',
        'yi',
        'nqo',
        'arc'
      ])('should return rtl for %s', (locale) => {
        expect(getDirection(locale)).toBe('rtl')
      })

      it.each([
        'en',
        'ja',
        'ru',
        'tr',
        'ha',
        'ku'
      ])('should return ltr for %s', (locale) => {
        expect(getDirection(locale)).toBe('ltr')
      })

      it('should follow the script a locale names', () => {
        expect(getDirection('pa')).toBe('ltr')
        expect(getDirection('pa-Arab')).toBe('rtl')
        expect(getDirection('uz-Arab-AF')).toBe('rtl')
        expect(getDirection('az-Latn')).toBe('ltr')
      })
    })

    it('should follow the locale', () => {
      const $locale = signal('en')
      const $direction = direction($locale)

      expect($direction()).toBe('ltr')

      $locale('he')

      expect($direction()).toBe('rtl')
    })
  })
})
