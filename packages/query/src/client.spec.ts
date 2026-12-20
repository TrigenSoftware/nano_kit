import {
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
  type ClientExtension,
  type MutationsExtension,
  type QueryClient,
  client,
  mapError,
  mutations,
  queryKey
} from './index.js'
import {
  cacheKeys,
  fetchItem,
  manualFetcher
} from './client.mock.js'

const ItemKey = queryKey<[id: number], string>('clientItem')
const OtherKey = queryKey<[id: number], string>('clientOther')

describe('query', () => {
  describe('client', () => {
    it('should apply settings in the order they are given in', async () => {
      const { query } = client(mapError(() => 'first'), mapError(() => 'second'))
      const [$item, $error] = query(ItemKey, [1], () => Promise.reject(new Error('failed')))
      const off = effect(() => {
        $item()
      })

      await waitTasks($item)

      expect($error()).toBe('second')

      off()
    })

    it('should add the members of an extension wherever it stands among the settings', async () => {
      const { query, mutation } = client(mapError(() => 'first'), mutations(), mapError(() => 'second'))
      const [mutate, , $error] = mutation(() => Promise.reject(new Error('failed')))

      await mutate()

      expect(query).toBeTypeOf('function')
      expect($error()).toBe('second')
    })

    it('should type the members of its extensions alone', () => {
      const names: ClientExtension<{ name: string }> = (_ctx, self) => {
        self.name = 'client'
      }
      const plain = client(mapError(String))
      const extended = client(mapError(String), mutations(), names)

      expect(extended.name).toBe('client')
      expectTypeOf(plain).toEqualTypeOf<QueryClient>()
      expectTypeOf(extended.name).toEqualTypeOf<string>()
      expectTypeOf(extended.mutation).toEqualTypeOf<MutationsExtension['mutation']>()
    })

    it('should keep the cache of one client apart from the cache of another', () => {
      const first = client()
      const second = client()

      first.$data(ItemKey(1), 'written')

      expect(second.$data(ItemKey(1))).toBe(null)
    })

    describe('$loading', () => {
      it('should be off for a key that only holds data', () => {
        const { $data, $loading } = client()

        $data(ItemKey(1), 'written')

        expect($loading(ItemKey(1))).toBe(false)
      })

      it('should tell a reader that came before the first request of the key', async () => {
        const { query, $loading } = client()
        const loadings: boolean[] = []
        const offLoading = effect(() => {
          loadings.push($loading(ItemKey(1)))
        })
        const [$item] = query(ItemKey, [1], fetchItem)
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect(loadings).toEqual([false, true, false])

        offLoading()
        off()
      })

      it('should not wake on a write of data', () => {
        const { $data, $loading } = client()
        let runs = 0
        const off = effect(() => {
          $loading(ItemKey(1))
          runs++
        })

        $data(ItemKey(1), 'written')

        expect(runs).toBe(1)

        off()
      })
    })

    describe('revalidate', () => {
      it('should ask again for the key on screen and keep its data meanwhile', async () => {
        const { query, revalidate } = client()
        const { requests, fetcher } = manualFetcher()
        const [$item, , $loading] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        requests[0].resolve('old')
        await waitTasks($item)
        revalidate(ItemKey(1))

        expect(fetcher).toHaveBeenCalledTimes(2)
        expect($loading()).toBe(true)
        expect($item()).toBe('old')

        requests[1].resolve('new')
        await waitTasks($item)

        expect($item()).toBe('new')

        off()
      })

      it('should ask again for every key of the shard on screen', async () => {
        const { query, revalidate } = client()
        const { requests, fetcher } = manualFetcher()
        const [$first] = query(ItemKey, [1], fetcher)
        const [$second] = query(ItemKey, [2], fetcher)
        const off = effect(() => {
          $first()
          $second()
        })

        requests.forEach(({ resolve }) => resolve('item'))
        await waitTasks($first)
        await waitTasks($second)
        fetcher.mockClear()
        revalidate(ItemKey)

        expect(fetcher.mock.calls.map(([id]) => id)).toEqual([1, 2])

        off()
      })

      it('should not put a key nobody has asked for in the cache', () => {
        const [setting, keysOf] = cacheKeys()
        const { revalidate } = client(setting)

        revalidate(ItemKey(1))

        expect(keysOf(ItemKey)).toEqual([])
      })
    })

    describe('invalidate', () => {
      it('should take one entry out of the cache', () => {
        const [setting, keysOf] = cacheKeys()
        const { $data, invalidate } = client(setting)

        $data(ItemKey(1), 'one')
        $data(ItemKey(2), 'two')
        invalidate(ItemKey(1))

        expect(keysOf(ItemKey)).toEqual(['[2]'])
        expect($data(ItemKey(2))).toBe('two')
      })

      it('should take every entry of the shard out of the cache and ask again for the one on screen', async () => {
        const [setting, keysOf] = cacheKeys()
        const { query, invalidate } = client(setting)
        const $id = signal(1)
        const [$item] = query(ItemKey, [$id], fetchItem)
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)
        $id(2)
        await waitTasks($item)

        expect(keysOf(ItemKey)).toEqual(['[1]', '[2]'])

        invalidate(ItemKey)

        expect(keysOf(ItemKey)).toEqual(['[2]'])
        expect($item()).toBe(null)

        await waitTasks($item)

        expect($item()).toBe('item 2')

        off()
      })

      it('should show no gap between the data and the request that replaces it', async () => {
        const { query, invalidate } = client()
        const [$item, , $loading] = query(ItemKey, [1], fetchItem)
        const seen: unknown[] = []
        const off = effect(() => {
          seen.push([$item(), $loading()])
        })

        await waitTasks($item)
        seen.length = 0
        invalidate(ItemKey(1))

        expect(seen).toEqual([[null, true]])

        off()
      })

      it('should let a reader of the data follow the entry that takes its place', () => {
        const { $data, invalidate } = client()
        const seen: unknown[] = []
        const off = effect(() => {
          seen.push($data(ItemKey(1)))
        })

        // The entry has no data when it is invalidated, so only its removal can tell the reader
        invalidate(ItemKey(1))
        $data(ItemKey(1), 'written')

        expect(seen.at(-1)).toBe('written')

        off()
      })

      it('should let a reader of the error follow the entry that takes its place', () => {
        const { $error, invalidate } = client()
        const seen: unknown[] = []
        const off = effect(() => {
          seen.push($error(ItemKey(1)))
        })

        invalidate(ItemKey(1))
        $error(ItemKey(1), 'failed')

        expect(seen.at(-1)).toBe('failed')

        off()
      })

      it('should let a query that was read without an observer follow the entry that takes its place', () => {
        const {
          query,
          $data,
          invalidate
        } = client()
        const [$item] = query(ItemKey, [signal(1)], fetchItem)

        expect($item()).toBe(null)

        invalidate(ItemKey(1))
        $data(ItemKey(1), 'written')

        expect($item()).toBe('written')
      })
    })

    describe('clear', () => {
      it('should take every entry out of the cache and ask again for the ones on screen', async () => {
        const [setting, keysOf] = cacheKeys()
        const { query, $data, clear } = client(setting)
        const { requests, fetcher } = manualFetcher()
        const [$item] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        requests[0].resolve('old')
        await waitTasks($item)
        $data(ItemKey(2), 'unseen')
        $data(OtherKey(1), 'unseen')
        await clear()

        expect(keysOf(ItemKey)).toEqual(['[1]'])
        expect(keysOf(OtherKey)).toEqual([])
        expect($item()).toBeNull()
        expect(fetcher).toHaveBeenCalledTimes(2)

        requests[1].resolve('new')
        await waitTasks($item)

        expect($item()).toBe('new')

        off()
      })

      it('should show no gap between the data and the requests to a reader of several shards', async () => {
        const { query, clear } = client()
        const [$item, , $itemLoading] = query(ItemKey, [1], fetchItem)
        const [$other, , $otherLoading] = query(OtherKey, [1], fetchItem)
        const seen: unknown[] = []
        const off = effect(() => {
          seen.push([$item(), $itemLoading(), $other(), $otherLoading()])
        })

        await waitTasks($item)
        await waitTasks($other)
        seen.length = 0
        void clear()

        expect(seen).toEqual([[null, true, null, true]])

        off()
      })
    })
  })
})
