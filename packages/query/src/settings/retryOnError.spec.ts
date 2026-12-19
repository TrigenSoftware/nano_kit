import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type InfinitePages,
  client,
  defaultCalcRetryDelay,
  infinites,
  mutations,
  operationKey,
  operations,
  queryKey,
  retryOnError
} from '../index.js'
import {
  fetchItem,
  manualFetcher,
  unmount
} from '../client.mock.js'

const ItemKey = queryKey<[id: number], string>('retryItem')
const PagesKey = queryKey<[], InfinitePages<number, number>>('retryPages')
const failure = new Error('failed')

describe('query', () => {
  describe('settings', () => {
    describe('retryOnError', () => {
      describe('defaultCalcRetryDelay', () => {
        afterEach(() => {
          vi.restoreAllMocks()
        })

        it('should double with every failure', () => {
          vi.spyOn(Math, 'random').mockReturnValue(0.5)

          expect([1, 2, 3].map(defaultCalcRetryDelay)).toEqual([4000, 8000, 16_000])
        })

        it('should stop growing after eight failures', () => {
          vi.spyOn(Math, 'random').mockReturnValue(0.5)

          expect([8, 9, 100].map(defaultCalcRetryDelay)).toEqual([512_000, 512_000, 512_000])
        })

        it('should differ by a half to either side', () => {
          vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(1)

          expect([1, 1].map(defaultCalcRetryDelay)).toEqual([2000, 6000])
        })
      })

      describe('retryOnError', () => {
        beforeEach(() => {
          vi.useFakeTimers()
        })

        afterEach(() => {
          vi.useRealTimers()
        })

        it('should ask again after the delay', async () => {
          const { query } = client()
          const fetcher = vi.fn(fetchItem).mockRejectedValueOnce(failure)
          const [$item, $error] = query(ItemKey, [1], fetcher, [retryOnError(() => 1000)])
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          vi.advanceTimersByTime(999)

          expect(fetcher).toHaveBeenCalledTimes(1)
          expect($error()).toBe('failed')

          vi.advanceTimersByTime(1)
          await waitTasks($item)

          expect(fetcher).toHaveBeenCalledTimes(2)
          expect([$item(), $error()]).toEqual(['item 1', null])

          off()
        })

        it('should back off by default', async () => {
          const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
          const { query } = client(retryOnError())
          const fetcher = vi.fn(fetchItem).mockRejectedValueOnce(failure)
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          vi.advanceTimersByTime(3999)

          expect(fetcher).toHaveBeenCalledTimes(1)

          vi.advanceTimersByTime(1)

          expect(fetcher).toHaveBeenCalledTimes(2)

          random.mockRestore()
          off()
        })

        it('should calculate the delay by the failures in a row and the error', async () => {
          const { query, revalidate } = client()
          const calcDelay = vi.fn(() => 1000)
          const fetcher = vi.fn(fetchItem)
            .mockRejectedValueOnce(failure)
            .mockRejectedValueOnce(failure)
            .mockResolvedValueOnce('item')
            .mockRejectedValueOnce(failure)
          const [$item] = query(ItemKey, [1], fetcher, [retryOnError(calcDelay)])
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          vi.advanceTimersByTime(1000)
          await waitTasks($item)
          vi.advanceTimersByTime(1000)
          await waitTasks($item)

          expect(calcDelay.mock.calls).toEqual([[1, failure], [2, failure]])

          revalidate(ItemKey(1))
          await waitTasks($item)

          expect(calcDelay).toHaveBeenLastCalledWith(1, failure)

          off()
        })

        it('should count the failures of every key on their own', async () => {
          const { query } = client()
          const calcDelay = vi.fn(() => 1000)
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], () => Promise.reject(failure), [retryOnError(calcDelay)])
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          $id(2)
          await waitTasks($item)

          expect(calcDelay.mock.calls).toEqual([[1, failure], [1, failure]])

          off()
        })

        it('should keep the data while it retries', async () => {
          const { query, revalidate } = client()
          const { requests, fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher, [retryOnError(() => 1000)])
          const off = effect(() => {
            $item()
          })

          requests[0].resolve('item')
          await waitTasks($item)
          revalidate(ItemKey(1))
          requests[1].reject(failure)
          await waitTasks($item)
          vi.advanceTimersByTime(1000)

          expect(requests).toHaveLength(3)
          expect($item()).toBe('item')

          off()
        })

        it('should not retry what has been asked for again since', async () => {
          const { query, revalidate } = client()
          const fetcher = vi.fn(fetchItem).mockRejectedValueOnce(failure)
          const [$item] = query(ItemKey, [1], fetcher, [retryOnError(() => 1000)])
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          revalidate(ItemKey(1))
          await waitTasks($item)
          vi.advanceTimersByTime(1000)

          expect(fetcher).toHaveBeenCalledTimes(2)

          off()
        })

        it('should not retry a request whose key was invalidated meanwhile', async () => {
          const { query, invalidate } = client()
          const { requests, fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher, [retryOnError(() => 1000)])
          const off = effect(() => {
            $item()
          })

          invalidate(ItemKey(1))
          requests[0].reject(failure)
          requests[1].resolve('item')
          await waitTasks($item)
          vi.advanceTimersByTime(1000)

          expect(requests).toHaveLength(2)

          off()
        })

        it('should leave a key that nothing shows until it is shown again', async () => {
          const { query } = client()
          const fetcher = vi.fn(fetchItem).mockRejectedValueOnce(failure)
          const [$item] = query(ItemKey, [1], fetcher, [retryOnError(() => 2000)])
          const observe = () => effect(() => {
            $item()
          })

          unmount(observe())
          await waitTasks($item)
          vi.advanceTimersByTime(2000)

          expect(fetcher).toHaveBeenCalledTimes(1)

          const off = observe()

          expect(fetcher).toHaveBeenCalledTimes(2)

          off()
        })

        it('should prefer the delay of the query to the one of the client', async () => {
          const { query } = client(retryOnError(() => 1000))
          const fetcher = vi.fn(fetchItem).mockRejectedValueOnce(failure)
          const [$item] = query(ItemKey, [1], fetcher, [retryOnError(() => 5000)])
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          vi.advanceTimersByTime(4999)

          expect(fetcher).toHaveBeenCalledTimes(1)

          vi.advanceTimersByTime(1)

          expect(fetcher).toHaveBeenCalledTimes(2)

          off()
        })

        it('should load the pages of an infinite query again when the next one has failed', async () => {
          const { infinite } = client(infinites())
          const fetcher = vi.fn((cursor = 1) => Promise.resolve(cursor))
          const [fetchNext, $pages] = infinite(PagesKey, [], page => page + 1, fetcher, [retryOnError(() => 1000)])
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          fetcher.mockRejectedValueOnce(failure)
          await fetchNext()
          fetcher.mockClear()
          vi.advanceTimersByTime(1000)
          await waitTasks($pages)

          expect(fetcher).toHaveBeenCalledTimes(2)
          expect($pages()?.pages).toEqual([1, 2])

          off()
        })

        it('should not call an operation and a mutation again', async () => {
          const calcDelay = vi.fn(() => 1000)
          const { operation, mutation } = client(retryOnError(calcDelay), operations(), mutations())
          const fail = vi.fn(() => Promise.reject(failure))
          const [call] = operation(operationKey<[], [], string>('retryCall'), [], fail)
          const [save] = mutation(fail)

          await call()
          await save()

          // The key of an operation may be shown by a query as well
          expect(calcDelay).toHaveBeenCalledTimes(1)

          vi.advanceTimersByTime(1000)

          expect(fail).toHaveBeenCalledTimes(2)
        })
      })
    })
  })
})
