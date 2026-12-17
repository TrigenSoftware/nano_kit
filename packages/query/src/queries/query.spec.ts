import {
  vi,
  describe,
  it,
  expect
} from 'vitest'
import {
  batch,
  effect,
  mountable,
  onStart,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  client,
  dedupe,
  dedupeTime,
  disabled,
  queryKey
} from '../index.js'
import {
  fetchItem,
  manualFetcher
} from '../client.mock.js'

const ItemKey = queryKey<[id: number], string>('item')
const flush = () => new Promise(done => setTimeout(done))

describe('query', () => {
  describe('queries', () => {
    describe('query', () => {
      it('should fetch when it is observed', async () => {
        const { query } = client()
        const { requests, fetcher } = manualFetcher()
        const [$item, $error, $loading] = query(ItemKey, [1], fetcher)
        const seen: unknown[] = []

        expect($loading()).toBe(false)
        expect(fetcher).not.toHaveBeenCalled()

        const off = effect(() => {
          seen.push($item())
        })

        expect($loading()).toBe(true)

        requests[0].resolve('item')
        await waitTasks($item)

        expect(seen).toEqual([null, 'item'])
        expect($error()).toBe(null)
        expect($loading()).toBe(false)

        off()
      })

      it('should fetch when a parameter changes', async () => {
        const { query } = client()
        const $id = signal(1)
        const [$item, , $loading, $key] = query(ItemKey, [$id], fetchItem)
        const seen: unknown[] = []
        const off = effect(() => {
          seen.push($item())
        })

        await waitTasks($item)
        $id(2)

        expect($loading()).toBe(true)
        expect($key().key).toBe('[2]')

        await waitTasks($item)

        expect(seen).toEqual([null, 'item 1', null, 'item 2'])

        off()
      })

      it('should show the error of a failed request', async () => {
        const { query } = client()
        const [$item, $error, $loading] = query(ItemKey, [1], () => Promise.reject<string>(new Error('failed')))
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect($item()).toBe(null)
        expect($error()).toBe('failed')
        expect($loading()).toBe(false)

        off()
      })

      it('should show an error that is not an object', async () => {
        const { query } = client()
        const { requests, fetcher } = manualFetcher()
        const [$item, $error] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        requests[0].reject('offline')
        await waitTasks($item)

        expect($error()).toBe('offline')

        off()
      })

      it('should clear the error once it asks again', async () => {
        const { query, revalidate } = client()
        const { requests, fetcher } = manualFetcher()
        const [$item, $error] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        requests[0].reject(new Error('failed'))
        await waitTasks($item)

        expect($error()).toBe('failed')

        revalidate(ItemKey(1))

        expect($error()).toBe(null)

        off()
      })

      it('should ask for a failed key again when it is observed again', async () => {
        const { query } = client()
        const fetcher = vi.fn(() => Promise.reject<string>(new Error('failed')))
        const [$item] = query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $item()
        })
        const off = observe()

        await waitTasks($item)
        off()

        const offAgain = observe()

        expect(fetcher).toHaveBeenCalledTimes(2)

        offAgain()
      })

      it('should keep data written before the first answer while the first request loads', async () => {
        const { query, $data } = client()
        const { requests, fetcher } = manualFetcher()
        const [$item, , $loading] = query(ItemKey, [1], fetcher)

        $data(ItemKey(1), 'written')

        const off = effect(() => {
          $item()
        })

        expect($loading()).toBe(true)
        expect($item()).toBe('written')

        requests[0].resolve('answer')
        await waitTasks($item)

        expect($item()).toBe('answer')

        off()
      })

      it('should not ask again when the error of its key is written', async () => {
        const { query, $error } = client(dedupeTime(0))
        const fetcher = vi.fn(fetchItem)
        const [$item, $itemError] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)
        $error(ItemKey(1), 'failed')

        expect($itemError()).toBe('failed')
        expect(fetcher).toHaveBeenCalledTimes(1)

        off()
      })

      it('should not subscribe to what the fetcher reads', () => {
        const { query } = client()
        const $token = mountable(signal('token'))
        const start = vi.fn()
        const [$item] = query(ItemKey, [1], id => Promise.resolve(`${$token()} ${id}`))

        onStart($token, start)

        const off = effect(() => {
          $item()
        })

        expect(start).not.toHaveBeenCalled()

        off()
      })

      it('should make the request a task of the data', async () => {
        const { query } = client()
        const [$item] = query(ItemKey, [1], id => new Promise<string>((resolve) => {
          setTimeout(resolve, 10, `item ${id}`)
        }))
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect($item()).toBe('item 1')

        off()
      })

      it('should wake the readers of the error and of the loading state alike', async () => {
        const { query } = client()
        const [$item, $error, $loading] = query(ItemKey, [1], () => Promise.reject<string>(new Error('failed')))
        const errors: unknown[] = []
        const loadings: unknown[] = []
        const off = effect(() => {
          $item()
        })
        const offError = effect(() => {
          errors.push($error())
        })
        const offLoading = effect(() => {
          loadings.push($loading())
        })

        await waitTasks($item)

        expect(errors).toEqual([null, 'failed'])
        expect(loadings).toEqual([true, false])

        off()
        offError()
        offLoading()
      })

      it('should give the fetcher a context that is the cache key of the request', async () => {
        const { query, $data } = client()
        const PageKey = queryKey<[page: number], string>('page', () => [])
        const $page = signal(1)
        const [$pages] = query(PageKey, [$page], (page, ctx) => {
          const pages = $data(ctx)

          return Promise.resolve(pages ? `${pages}, ${page}` : `${page}`)
        }, [dedupe(false)])
        const off = effect(() => {
          $pages()
        })

        await waitTasks($pages)
        $page(2)
        await waitTasks($pages)

        expect($pages()).toBe('1, 2')

        off()
      })

      describe('dedupe', () => {
        it('should ask once for a key two queries show', () => {
          const { query } = client()
          const fetcher = vi.fn(fetchItem)
          const [$first] = query(ItemKey, [1], fetcher)
          const [$second] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $first()
            $second()
          })

          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should not ask again for a key that is still loading', async () => {
          const { query } = client()
          const $id = signal(1)
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [$id], fetcher)
          const off = effect(() => {
            $item()
          })

          $id(2)
          $id(1)

          expect(fetcher.mock.calls.map(([id]) => id)).toEqual([1, 2])

          await waitTasks($item)

          expect($item()).toBe('item 1')

          off()
        })
      })

      describe('revalidation', () => {
        it('should leave the other keys of the shard alone when one is revalidated', async () => {
          const { query, revalidate } = client(dedupeTime(0))
          const fetcher = vi.fn(fetchItem)
          const [$first] = query(ItemKey, [1], fetcher)
          const [$second] = query(ItemKey, [2], fetcher)
          const off = effect(() => {
            $first()
            $second()
          })

          await flush()
          fetcher.mockClear()
          // The window of both is closed: only what is revalidated is asked again
          await new Promise(done => setTimeout(done, 5))
          revalidate(ItemKey(1))

          expect(fetcher.mock.calls.map(([id]) => id)).toEqual([1])

          off()
        })

        it('should ask for a new key when another one of the shard is revalidated along with the change', async () => {
          const {
            query,
            revalidate,
            $data
          } = client(dedupeTime(0))
          const $id = signal(1)
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [$id], fetcher)
          const off = effect(() => {
            $item()
          })

          await flush()
          $id(2)
          await flush()
          fetcher.mockClear()
          await new Promise(done => setTimeout(done, 5))
          $data(ItemKey(3), 'written')
          batch(() => {
            $id(1)
            revalidate(ItemKey(3))
          })

          expect(fetcher.mock.calls.map(([id]) => id)).toEqual([1])

          off()
        })

        it('should drop the answer of the request it replaces and stay loading between the two', async () => {
          const { query, revalidate } = client()
          const { requests, fetcher } = manualFetcher()
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const loadings: boolean[] = []
          const off = effect(() => {
            $item()
            loadings.push($loading())
          })

          revalidate(ItemKey(1))

          expect(fetcher).toHaveBeenCalledTimes(2)

          requests[0].resolve('old')
          await flush()

          expect($item()).toBe(null)

          requests[1].resolve('new')
          await flush()

          expect($item()).toBe('new')
          expect(loadings).toEqual([false, true, false])

          off()
        })

        it('should keep the error of a later request when an older one settles', async () => {
          const { query, revalidate } = client()
          const { requests, fetcher } = manualFetcher()
          const [$item, $error, $loading] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          revalidate(ItemKey(1))
          requests[1].reject(new Error('failed'))
          await flush()
          requests[0].resolve('old')
          await flush()

          expect($error()).toBe('failed')
          expect($loading()).toBe(false)
          expect($item()).toBe(null)

          off()
        })

        it('should show the answer when nobody has asked again and ask once it is observed', async () => {
          const { query, revalidate } = client()
          const { requests, fetcher } = manualFetcher()
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const observe = () => effect(() => {
            $item()
          })

          observe()()
          revalidate(ItemKey(1))

          expect($loading()).toBe(true)

          requests[0].resolve('old')
          await flush()

          expect([$item(), $loading()]).toEqual(['old', false])
          expect(fetcher).toHaveBeenCalledTimes(1)

          const off = observe()

          expect([$item(), $loading()]).toEqual(['old', true])
          expect(fetcher).toHaveBeenCalledTimes(2)

          off()
        })
      })

      describe('settings', () => {
        it('should leave the context of the client alone', async () => {
          const { query } = client()
          const fetcher = vi.fn(fetchItem)
          const [$off] = query(ItemKey, [1], fetcher, [disabled(() => true)])
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $off()
          })

          expect(fetcher).not.toHaveBeenCalled()

          const offItem = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect(fetcher).toHaveBeenCalledTimes(1)
          // Both show the same entry
          expect($off()).toBe('item 1')

          off()
          offItem()
        })
      })
    })
  })
})
