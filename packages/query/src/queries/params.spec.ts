import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  client,
  queryKey,
  required
} from '../index.js'
import {
  cacheKeys,
  fetchItem
} from '../client.mock.js'

const ItemKey = queryKey<[id: number], string>('paramsItem')

describe('query', () => {
  describe('queries', () => {
    describe('params', () => {
      describe('required', () => {
        it('should not fetch while a required parameter has no value', async () => {
          const { query } = client()
          const $id = signal<number | undefined>(undefined)
          const fetcher = vi.fn(fetchItem)
          const [$item, $error, $loading] = query(ItemKey, [required($id)], fetcher)
          const off = effect(() => {
            $item()
          })

          expect($item()).toBe(null)
          expect($error()).toBe(null)
          expect($loading()).toBe(false)
          expect(fetcher).not.toHaveBeenCalled()

          $id(1)

          expect($loading()).toBe(true)

          await waitTasks($item)

          expect(fetcher).toHaveBeenCalledTimes(1)
          expect(fetcher).toHaveBeenCalledWith(1, expect.anything())
          expect($item()).toBe('item 1')

          off()
        })

        it('should skip again when the parameter loses its value', async () => {
          const { query } = client()
          const $id = signal<number | null>(1)
          const fetcher = vi.fn(fetchItem)
          const [$item, , $loading] = query(ItemKey, [required($id)], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          $id(null)

          expect($item()).toBe(null)
          expect($loading()).toBe(false)

          $id(1)

          expect($item()).toBe('item 1')
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should not create a cache entry while the parameter has no value', () => {
          const [setting, keysOf] = cacheKeys()
          const { query, revalidate } = client(setting)
          const [$item, , , $key] = query(ItemKey, [required(signal<number | undefined>(undefined))], fetchItem)
          const off = effect(() => {
            $item()
          })

          revalidate($key())

          expect(keysOf(ItemKey)).toEqual([])

          off()
        })

        it('should give the key filter no value while the parameter has none', () => {
          const { query } = client()
          const SearchKey = queryKey<[search: string], string>('search', ([search]) => [search?.trim()])
          const $search = signal<string | undefined>(undefined)
          const [, , , $key] = query(SearchKey, [required($search)], search => Promise.resolve(search))

          expect($key().key).toBe('[null]')
        })

        it('should pass a missing value of a parameter that is not required', async () => {
          const { query } = client()
          const TaggedKey = queryKey<[id: number, author: number | undefined, tag: string | null], string>('tagged')
          const fetcher = vi.fn((id: number, _author: number | undefined, _tag: string | null) => fetchItem(id))
          const [$item] = query(TaggedKey, [required(signal<number | undefined>(1)), signal(undefined), null], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect(fetcher).toHaveBeenCalledWith(1, undefined, null, expect.anything())
          expect($item()).toBe('item 1')

          off()
        })

        it('should type the parameter as its value or a mark', () => {
          const $id = required(signal<number | undefined>(1))

          expectTypeOf($id).returns.extract<number>().toEqualTypeOf<number>()
          expectTypeOf($id).returns.exclude<number>().toBeSymbol()
        })
      })
    })
  })
})
