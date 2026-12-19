import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  effect,
  waitTasks
} from '@nano_kit/store'
import {
  type CacheKey,
  client,
  keys,
  queryKey
} from '../index.js'
import { fetchItem } from '../client.mock.js'

const ItemKey = queryKey<[id: number], string>('keysItem')
const OtherKey = queryKey<[id: number], string>('keysOther')

describe('query', () => {
  describe('settings', () => {
    describe('keys', () => {
      it('should call back with every cached key of the builder and its parameters', () => {
        const { $data, eachKey } = client(keys())
        const callback = vi.fn()

        $data(ItemKey(1), 'first')
        $data(ItemKey(2), 'second')
        $data(OtherKey(3), 'other')
        eachKey(ItemKey, callback)

        expect(callback.mock.calls).toEqual([[ItemKey(1)], [ItemKey(2)]])
      })

      it('should not call back when there are no keys of the builder', () => {
        const { eachKey } = client(keys())
        const callback = vi.fn()

        eachKey(ItemKey, callback)

        expect(callback).not.toHaveBeenCalled()
      })

      it('should let the callback revalidate the keys it picks by their parameters', async () => {
        const { query, revalidate, eachKey } = client(keys())
        const fetcher = vi.fn(fetchItem)
        const [$first] = query(ItemKey, [1], fetcher)
        const [$second] = query(ItemKey, [2], fetcher)
        const off = effect(() => {
          $first()
          $second()
        })

        await waitTasks($first)
        await waitTasks($second)
        fetcher.mockClear()
        eachKey(ItemKey, (key) => {
          if (key.params[0] === 2) {
            revalidate(key)
          }
        })

        expect(fetcher.mock.calls).toEqual([[2, expect.anything()]])

        off()
      })

      it('should batch the changes made by the callback', () => {
        const { $data, eachKey } = client(keys())
        const seen: unknown[] = []

        $data(ItemKey(1), 'first')
        $data(ItemKey(2), 'second')

        const off = effect(() => {
          seen.push([$data(ItemKey(1)), $data(ItemKey(2))])
        })

        eachKey(ItemKey, key => $data(key, 'updated'))

        expect(seen).toEqual([['first', 'second'], ['updated', 'updated']])

        off()
      })

      it('should end when the callback puts back what it has removed', () => {
        const { $data, invalidate, eachKey } = client(keys())
        const callback = vi.fn((key: CacheKey<[id: number], string>) => {
          // With no end to the iteration the test would hang
          if (callback.mock.calls.length < 10) {
            invalidate(key)
            $data(key, 'again')
          }
        })

        $data(ItemKey(1), 'first')
        eachKey(ItemKey, callback)

        expect(callback).toHaveBeenCalledTimes(1)
      })

      it('should type a key by its builder', () => {
        const { eachKey } = client(keys())

        eachKey(ItemKey, key => expectTypeOf(key).toEqualTypeOf<CacheKey<[id: number], string>>())
      })
    })
  })
})
