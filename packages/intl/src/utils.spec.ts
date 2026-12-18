import {
  vi,
  describe,
  expect,
  it
} from 'vitest'
import { signal } from '@nano_kit/store'
import {
  $read,
  cached
} from './utils.js'

describe('intl', () => {
  describe('utils', () => {
    describe('$read', () => {
      it('should read the signals of a plain object', () => {
        expect($read({
          name: signal('Ada'),
          count: () => 2,
          unit: 'kg'
        })).toEqual({
          name: 'Ada',
          count: 2,
          unit: 'kg'
        })
      })

      it('should leave undefined values out', () => {
        expect($read({
          name: undefined,
          count: () => undefined,
          unit: null
        })).toStrictEqual({
          unit: null
        })
      })

      it('should read a value that is no plain object as it is', () => {
        const date = new Date()

        expect($read(date)).toBe(date)
        expect($read(signal(date))).toBe(date)
        expect($read(undefined)).toBeUndefined()
      })
    })

    describe('cached', () => {
      it('should make a value once', () => {
        const cache = new Map<string, string[]>()
        const create = vi.fn((): string[] => [])

        expect(cached(cache, 'a', create)).toBe(cached(cache, 'a', create))
        expect(create).toHaveBeenCalledOnce()
      })

      it('should start the cache anew once it is full', () => {
        const cache = new Map<string, number>()

        for (let i = 1; i <= 100_000; i++) {
          cached(cache, `${i}`, () => i)
        }

        expect(cache.size).toBeLessThanOrEqual(500)
        expect(cache.get('100000')).toBe(100_000)
      })
    })
  })
})
