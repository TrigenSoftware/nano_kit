import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf,
  beforeEach,
  afterEach
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type ClientSetting,
  type QueryClientContext,
  cacheTime,
  client,
  dedupe,
  dedupeTime,
  disabled,
  mapError,
  onEveryError,
  queryKey
} from './index.js'
import {
  cacheKeys,
  fetchItem,
  manualFetcher,
  unmount
} from './client.mock.js'

const ItemKey = queryKey<[id: number], string>('contextItem')
const OtherKey = queryKey<[id: number], string>('contextOther')

describe('query', () => {
  describe('context', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    describe('dedupeTime', () => {
      it('should not ask again within the default window and ask after it', async () => {
        const { query } = client()
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $item()
        })

        unmount(observe())
        await waitTasks($item)
        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(1)

        vi.advanceTimersByTime(4000)
        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(2)
      })

      it('should set the window of the client', async () => {
        const { query } = client(dedupeTime(100))
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $item()
        })

        unmount(observe())
        await waitTasks($item)
        vi.advanceTimersByTime(200)
        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(2)
      })

      it('should prefer the window of the query to the one of the client', async () => {
        const { query } = client(dedupeTime(100))
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [dedupeTime(60_000)])
        const observe = () => effect(() => {
          $item()
        })

        unmount(observe())
        await waitTasks($item)
        vi.advanceTimersByTime(10_000)
        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(1)
      })
    })

    describe('dedupe', () => {
      it('should not fit a mutation when the dedupe by time is set apart', () => {
        expectTypeOf(dedupe(false)).toEqualTypeOf<ClientSetting>()
        expectTypeOf(dedupe(true, false)).toEqualTypeOf<ClientSetting<QueryClientContext>>()
        expectTypeOf(dedupe(true, false)).not.toExtend<ClientSetting>()
      })

      it('should ask again for a key that is still loading when it is off', () => {
        const { query } = client(dedupe(false))
        const fetcher = vi.fn(fetchItem)
        const [$first] = query(ItemKey, [1], fetcher)
        const [$second] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $first()
          $second()
        })

        expect(fetcher).toHaveBeenCalledTimes(2)

        off()
      })

      it('should turn off the window of answers alone', async () => {
        const { query } = client(dedupe(true, false))
        const fetcher = vi.fn(fetchItem)
        const [$first] = query(ItemKey, [1], fetcher)
        const [$second] = query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $first()
          $second()
        })

        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(1)

        await waitTasks($first)
        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(2)
      })

      it('should ask once when the key is shown with it off', async () => {
        const { query } = client(dedupe(false))
        const { requests, fetcher } = manualFetcher()
        const [$item, , $loading] = query(ItemKey, [1], fetcher)
        const loadings: boolean[] = []
        const off = effect(() => {
          $item()
          loadings.push($loading())
        })

        requests[0].resolve('item')
        await waitTasks($item)

        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(loadings).toEqual([false, true, false])

        off()
      })
    })

    describe('disabled', () => {
      it('should not fetch until it is enabled', async () => {
        const { query } = client()
        const $disabled = signal(true)
        const $id = signal(1)
        const fetcher = vi.fn(fetchItem)
        const [$item, , $loading] = query(ItemKey, [$id], fetcher, [disabled($disabled)])
        const off = effect(() => {
          $item()
        })

        $id(2)

        expect($loading()).toBe(false)
        expect(fetcher).not.toHaveBeenCalled()

        $disabled(false)
        await waitTasks($item)

        expect(fetcher.mock.calls.map(([id]) => id)).toEqual([2])
        expect($item()).toBe('item 2')

        off()
      })

      it('should ask again once it is enabled after the dedupe window', async () => {
        const { query } = client(dedupeTime(100))
        const $disabled = signal(false)
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [disabled($disabled)])
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)
        $disabled(true)
        vi.advanceTimersByTime(200)

        expect(fetcher).toHaveBeenCalledTimes(1)

        $disabled(false)

        expect(fetcher).toHaveBeenCalledTimes(2)

        off()
      })
    })

    describe('mapError', () => {
      it('should give the message of the error signals', async () => {
        const { query } = client(mapError(error => `Failed: ${(error as Error).message}`))
        const [$item, $error] = query(ItemKey, [1], () => Promise.reject<string>(new Error('offline')))
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect($error()).toBe('Failed: offline')

        off()
      })
    })

    describe('onEveryError', () => {
      it('should call the callback of the client and then the one of the query', async () => {
        const calls: unknown[] = []
        const error = new Error('failed')
        const { query } = client(onEveryError((...args) => calls.push(['client', ...args])))
        const [$item] = query(ItemKey, [1], () => Promise.reject<string>(error), [
          onEveryError((...args) => calls.push(['query', ...args]))
        ])
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect(calls).toEqual([['client', error, false], ['query', error, false]])

        off()
      })
    })

    describe('cacheTime', () => {
      it('should not make an effect that writes data depend on the rest of the cache', () => {
        const { $data } = client(cacheTime(1000))
        const write = vi.fn(() => {
          $data(ItemKey(1), 'from the effect')
        })

        $data(ItemKey(2), 'other')
        vi.advanceTimersByTime(1000)

        const off = effect(write)

        $data(ItemKey(2), 'by hand')

        expect(write).toHaveBeenCalledTimes(1)

        off()
      })

      it('should keep the data forever by default', async () => {
        const { query } = client()
        const { requests, fetcher } = manualFetcher()
        const [$item, , $loading] = query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $item()
        })

        unmount(observe())
        requests[0].resolve('first')
        await waitTasks($item)
        vi.advanceTimersByTime(24 * 60 * 60 * 1000)

        const off = observe()

        expect($loading()).toBe(true)
        expect($item()).toBe('first')

        off()
      })

      it('should clear expired data once a request starts', async () => {
        const { query } = client(dedupeTime(0), cacheTime(5000))
        const { requests, fetcher } = manualFetcher()
        const [$item, , $loading] = query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $item()
        })

        unmount(observe())
        requests[0].resolve('first')
        await waitTasks($item)
        vi.advanceTimersByTime(2000)
        unmount(observe())

        // Still valid
        expect(fetcher).toHaveBeenCalledTimes(2)
        expect($item()).toBe('first')

        requests[1].resolve('second')
        await waitTasks($item)
        vi.advanceTimersByTime(6000)

        // Expired, but nothing has asked again yet
        expect($item()).toBe('second')

        const off = observe()

        expect(fetcher).toHaveBeenCalledTimes(3)
        expect($loading()).toBe(true)
        expect($item()).toBe(null)

        off()
      })

      it('should never show expired data as missing before its request starts', async () => {
        const { query } = client(dedupeTime(0), cacheTime(5000))
        const { requests, fetcher } = manualFetcher()
        const [$item, , $loading] = query(ItemKey, [1], fetcher)
        const seen: unknown[] = []
        const observe = () => effect(() => {
          seen.push([$item(), $loading()])
        })

        unmount(observe())
        requests[0].resolve('first')
        await waitTasks($item)
        vi.advanceTimersByTime(6000)
        seen.length = 0

        const off = observe()

        expect(seen).not.toContainEqual([null, false])
        expect(seen.at(-1)).toEqual([null, true])

        off()
      })

      it('should prefer the time of the query to the one of the client', async () => {
        const { query } = client(dedupeTime(0), cacheTime(1000))
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [cacheTime(60_000)])
        const observe = () => effect(() => {
          $item()
        })

        unmount(observe())
        await waitTasks($item)
        vi.advanceTimersByTime(10_000)
        unmount(observe())

        expect(fetcher).toHaveBeenCalledTimes(2)
        expect($item()).toBe('item 1')
      })

      describe('eviction', () => {
        it('should take expired entries that nothing shows out of the cache when a request settles', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query } = client(setting, cacheTime(1000))
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          $id(2)
          await waitTasks($item)
          vi.advanceTimersByTime(2000)

          // Time alone takes nothing out
          expect(keysOf(ItemKey)).toEqual(['[1]', '[2]'])

          $id(3)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[3]'])
          expect($item()).toBe('item 3')

          off()
        })

        it('should take them out when the requests fail as well', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query } = client(setting, cacheTime(1000))
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], () => Promise.reject(new Error('Failed')))
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          $id(2)
          await waitTasks($item)
          vi.advanceTimersByTime(1000)
          $id(3)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[3]'])

          off()
        })

        it('should look through the cache once per the given time', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query } = client(setting, cacheTime(1000))
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const off = effect(() => {
            $item()
          })

          // Looked through at 0, the next time is at 1000 or later. The entry of 1 expires at 1000
          await waitTasks($item)
          vi.advanceTimersByTime(600)
          // The entry of 2 expires at 1600
          $id(2)
          await waitTasks($item)
          vi.advanceTimersByTime(500)
          // Looked through at 1100, the next time is at 2100 or later
          $id(3)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[2]', '[3]'])

          vi.advanceTimersByTime(600)
          // The entry of 2 has expired, but it is 1700: not the time to look yet
          $id(4)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[2]', '[3]', '[4]'])

          vi.advanceTimersByTime(500)
          $id(5)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[4]', '[5]'])

          off()
        })

        it('should keep an expired entry that a query shows', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query } = client(setting, cacheTime(1000))
          const $id = signal(2)
          const [$shown] = query(ItemKey, [1], fetchItem)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const off = effect(() => {
            $shown()
            $item()
          })

          await waitTasks($item)
          vi.advanceTimersByTime(2000)
          $id(3)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[1]', '[3]'])
          expect($shown()).toBe('item 1')

          off()
        })

        it('should keep an expired entry whose loading state alone is read', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query, $loading } = client(setting, cacheTime(1000))
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const off = effect(() => {
            $item()
          })
          const offLoading = effect(() => {
            $loading(ItemKey(1))
          })

          await waitTasks($item)
          $id(2)
          await waitTasks($item)
          vi.advanceTimersByTime(2000)
          $id(3)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[1]', '[3]'])

          off()
          offLoading()
        })

        it('should keep an expired entry while a request of it is in flight', async () => {
          const { query, $data } = client(dedupeTime(0), cacheTime(1000))
          const { requests, fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher)
          const [$other] = query(OtherKey, [1], fetchItem)
          const observe = () => effect(() => {
            $item()
          })

          unmount(observe())
          requests[0].resolve('first')
          await waitTasks($item)
          vi.advanceTimersByTime(2000)
          // Nothing shows the entry, and its second request is in flight when the cache is looked through
          unmount(observe())

          const off = effect(() => {
            $other()
          })

          await waitTasks($other)
          requests[1].resolve('second')
          await waitTasks($item)

          expect($data(ItemKey(1))).toBe('second')

          off()
        })

        it('should keep the entry that has just settled even when its data expires at once', async () => {
          const { query, $data } = client(cacheTime(0))
          const [$item] = query(ItemKey, [1], fetchItem)

          unmount(effect(() => {
            $item()
          }))
          await waitTasks($item)

          expect($data(ItemKey(1))).toBe('item 1')
        })

        it('should take an entry that has no data and that nothing shows out of the cache', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query } = client(setting, cacheTime(1000))
          const $id = signal(1)
          // The request of 1 fails: its entry has neither data nor a time to expire at
          const [$item] = query(ItemKey, [$id], id => (id === 1 ? Promise.reject(new Error('failed')) : fetchItem(id)))
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          vi.advanceTimersByTime(500)
          $id(2)
          await waitTasks($item)
          vi.advanceTimersByTime(600)
          // The data of 2 is still valid when the cache is looked through
          $id(3)
          await waitTasks($item)

          expect(keysOf(ItemKey)).toEqual(['[2]', '[3]'])

          off()
        })

        it('should keep data written by its key to an entry that was never requested', async () => {
          const { query, $data } = client(cacheTime(1000))
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const off = effect(() => {
            $item()
          })

          $data(ItemKey(9), 'written')
          await waitTasks($item)
          vi.advanceTimersByTime(2000)
          $id(2)
          await waitTasks($item)

          expect($data(ItemKey(9))).toBe('written')

          off()
        })

        it('should leave the entries without a cache time in the cache', async () => {
          const [setting, keysOf] = cacheKeys()
          const { query } = client(setting)
          const $id = signal(1)
          const $otherId = signal(1)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const [$other] = query(OtherKey, [$otherId], fetchItem, [cacheTime(1000)])
          const off = effect(() => {
            $item()
            $other()
          })

          await waitTasks($item)
          $id(2)
          await waitTasks($item)
          await waitTasks($other)
          vi.advanceTimersByTime(2000)
          $otherId(2)
          await waitTasks($other)

          expect(keysOf(ItemKey)).toEqual(['[1]', '[2]'])
          expect(keysOf(OtherKey)).toEqual(['[2]'])

          off()
        })

        it('should fetch again for a query that comes back to a key taken out of the cache', async () => {
          const { query } = client(cacheTime(1000))
          const $id = signal(1)
          const fetcher = vi.fn(fetchItem)
          const [$item, , $loading] = query(ItemKey, [$id], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          $id(2)
          await waitTasks($item)
          vi.advanceTimersByTime(2000)
          $id(3)
          await waitTasks($item)
          $id(1)

          expect(fetcher).toHaveBeenCalledTimes(4)
          expect($loading()).toBe(true)
          expect($item()).toBe(null)

          await waitTasks($item)

          expect($item()).toBe('item 1')

          off()
        })
      })
    })
  })
})
