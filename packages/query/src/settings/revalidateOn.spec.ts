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
  interval,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type InfinitePages,
  client,
  dedupe,
  infinites,
  operationKey,
  operations,
  queryKey,
  required,
  revalidateOn
} from '../index.js'
import {
  fetchItem,
  unmount
} from '../client.mock.js'

const ItemKey = queryKey<[id: number], string>('revalidateItem')
const ReportKey = operationKey<[id: number], [], string>('revalidateReport')
const PagesKey = queryKey<[], InfinitePages<number, number>>('revalidatePages')

describe('query', () => {
  describe('settings', () => {
    describe('revalidateOn', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })

      afterEach(() => {
        vi.useRealTimers()
      })

      it('should ask again when a condition becomes true', async () => {
        const { query } = client()
        const $visible = signal(true)
        const $online = signal(true)
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [revalidateOn($visible, $online)])
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect(fetcher).toHaveBeenCalledTimes(1)

        $visible(false)

        expect(fetcher).toHaveBeenCalledTimes(1)

        $visible(true)
        await waitTasks($item)

        expect(fetcher).toHaveBeenCalledTimes(2)

        $online(false)
        $online(true)

        expect(fetcher).toHaveBeenCalledTimes(3)

        off()
      })

      it('should ask again when a condition changes to another truthy value', async () => {
        const { query } = client()
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [revalidateOn(interval(1000))])
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)
        vi.advanceTimersByTime(1000)
        await waitTasks($item)
        vi.advanceTimersByTime(1000)

        expect(fetcher).toHaveBeenCalledTimes(3)

        off()
      })

      it('should ask for the key that is shown', async () => {
        const { query } = client()
        const $id = signal(1)
        const $visible = signal(false)
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [$id], fetcher, [revalidateOn($visible)])
        const off = effect(() => {
          $item()
        })

        $id(2)
        await waitTasks($item)
        fetcher.mockClear()
        $visible(true)

        expect(fetcher.mock.calls).toEqual([[2, expect.anything()]])

        off()
      })

      it('should not ask when nothing shows the query', async () => {
        const { query } = client()
        const $visible = signal(false)
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [revalidateOn($visible)])

        $visible(true)

        expect(fetcher).not.toHaveBeenCalled()

        unmount(effect(() => {
          $item()
        }))
        await waitTasks($item)
        $visible(false)
        $visible(true)

        expect(fetcher).toHaveBeenCalledTimes(1)
      })

      it('should listen to the conditions only while the query is shown', () => {
        const { query } = client()
        const [$item] = query(ItemKey, [1], fetchItem, [revalidateOn(interval(1000))])

        expect(vi.getTimerCount()).toBe(0)

        const off = effect(() => {
          $item()
        })

        expect(vi.getTimerCount()).toBe(1)

        unmount(off)
        vi.advanceTimersByTime(1000)

        expect(vi.getTimerCount()).toBe(0)
      })

      it('should leave a skipped query alone', async () => {
        const { query } = client()
        const $id = signal<number | undefined>()
        const $visible = signal(false)
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [required($id)], fetcher, [revalidateOn($visible)])
        const off = effect(() => {
          $item()
        })

        $visible(true)

        expect(fetcher).not.toHaveBeenCalled()

        $id(1)
        await waitTasks($item)

        expect(fetcher).toHaveBeenCalledTimes(1)

        off()
      })

      it('should add the conditions of the query to the ones of the client', async () => {
        const $visible = signal(false)
        const $online = signal(false)
        const { query } = client(revalidateOn($visible))
        const fetcher = vi.fn(fetchItem)
        const otherFetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher, [revalidateOn($online)])
        const [$other] = query(ItemKey, [2], otherFetcher)
        const off = effect(() => {
          $item()
          $other()
        })

        await waitTasks($item)
        await waitTasks($other)
        $online(true)
        await waitTasks($item)

        expect([fetcher.mock.calls.length, otherFetcher.mock.calls.length]).toEqual([2, 1])

        $visible(true)

        expect([fetcher.mock.calls.length, otherFetcher.mock.calls.length]).toEqual([3, 2])

        off()
      })

      it('should ask once when the client and the queries of one key have the same condition', async () => {
        const $visible = signal(false)
        const { query } = client(revalidateOn($visible))
        const fetcher = vi.fn(fetchItem)
        const [$first] = query(ItemKey, [1], fetcher, [revalidateOn($visible)])
        const [$second] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $first()
          $second()
        })

        await waitTasks($first)
        $visible(true)

        expect(fetcher).toHaveBeenCalledTimes(2)

        off()
      })

      it('should load the list of an infinite query again', async () => {
        const { infinite } = client(infinites())
        const $visible = signal(false)
        const fetcher = vi.fn((cursor = 1) => Promise.resolve(cursor))
        const [, $pages] = infinite(PagesKey, [], page => page + 1, fetcher, [revalidateOn($visible)])
        const off = effect(() => {
          $pages()
        })

        await waitTasks($pages)
        $visible(true)
        await waitTasks($pages)

        expect(fetcher).toHaveBeenCalledTimes(2)

        off()
      })

      it('should leave the answer of an operation as it is', async () => {
        const $visible = signal(false)
        const { operation } = client(operations(), revalidateOn($visible))
        const fetcher = vi.fn(() => Promise.resolve('report'))
        const [execute, $report] = operation(ReportKey, [1], fetcher, [dedupe(true)])
        const off = effect(() => {
          $report()
        })

        await execute()
        $visible(true)
        await execute()

        expect(fetcher).toHaveBeenCalledTimes(1)

        off()
      })
    })
  })
})
