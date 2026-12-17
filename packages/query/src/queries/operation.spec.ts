import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  effect,
  isWritable,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type QueryContext,
  abort,
  cacheTime,
  client,
  dedupe,
  dedupeTime,
  disabled,
  onSuccess,
  operationKey,
  operations,
  queryKey,
  required
} from '../index.js'
import {
  fetchItem,
  manualFetcher
} from '../client.mock.js'

const ItemKey = queryKey<[id: number], string>('operationItem')
const ReportKey = operationKey<[id: number], [format: string], string>('operationReport')

describe('query', () => {
  describe('queries', () => {
    describe('operation', () => {
      it('should ask for nothing until it is called', () => {
        const { operation, revalidate } = client(operations())
        const $id = signal(1)
        const fetcher = vi.fn(fetchItem)
        const [, $item, $error, $loading] = operation(ItemKey, [$id], fetcher)
        const off = effect(() => {
          $item()
        })

        $id(2)
        revalidate(ItemKey)

        expect(fetcher).not.toHaveBeenCalled()
        expect([$item(), $error(), $loading()]).toEqual([null, null, false])

        off()
      })

      it('should give the data by its signal and by the promise of the call', async () => {
        const { operation } = client(operations())
        const [fetch, $item, $error, $loading] = operation(ItemKey, [1], fetchItem)
        const promise = fetch()

        expect($loading()).toBe(true)
        expect(await promise).toEqual(['item 1', undefined])
        expect([$item(), $error(), $loading()]).toEqual(['item 1', null, false])
      })

      it('should give the error by its signal and by the promise of the call', async () => {
        const { operation } = client(operations())
        const error = new Error('failed')
        const [fetch, $item, $error, $loading] = operation(ItemKey, [1], () => Promise.reject(error))

        expect(await fetch()).toEqual([undefined, error])
        expect([$item(), $error(), $loading()]).toEqual([null, 'failed', false])
      })

      it('should give the fetcher the parameters of the key, the ones of the call and the context', async () => {
        const { operation } = client(operations())
        const fetcher = vi.fn((id: number, format: string, _ctx: QueryContext<[id: number], string>) => Promise.resolve(`${format} ${id}`))
        const [fetch, $report] = operation(ReportKey, [signal(1)], fetcher)

        await fetch('pdf')

        expect(fetcher).toHaveBeenCalledWith(1, 'pdf', expect.objectContaining(ReportKey(1)))
        expect($report()).toBe('pdf 1')
      })

      it('should keep the data of every key in the cache', async () => {
        const { operation, $data } = client(operations())
        const $id = signal(1)
        const fetcher = vi.fn(fetchItem)
        const [fetch, $item, , , $key] = operation(ItemKey, [$id], fetcher)

        await fetch()
        $id(2)

        expect($item()).toBe(null)

        await fetch()
        $id(1)

        expect($key().key).toBe('[1]')
        expect($item()).toBe('item 1')
        expect($data(ItemKey(2))).toBe('item 2')
        expect(fetcher).toHaveBeenCalledTimes(2)
      })

      it('should write the answer to the key it was called with', async () => {
        const { operation, $data } = client(operations())
        const { requests, fetcher } = manualFetcher()
        const $id = signal(1)
        const [fetch, $item, , $loading] = operation(ItemKey, [$id], fetcher)
        const first = fetch()

        $id(2)

        expect($loading()).toBe(false)

        requests[0].resolve('first')
        await first

        expect($item()).toBe(null)
        expect($data(ItemKey(1))).toBe('first')
      })

      it('should show the answer to a call whose key was revalidated meanwhile, as a stale one', async () => {
        const { operation, revalidate } = client(operations())
        const { requests, fetcher } = manualFetcher()
        const [fetch, $item, , $loading] = operation(ItemKey, [1], fetcher, [dedupe(true)])
        const first = fetch()

        revalidate(ItemKey(1))
        requests[0].resolve('first')
        await first

        expect([$item(), $loading()]).toEqual(['first', false])

        void fetch()

        expect(fetcher).toHaveBeenCalledTimes(2)
      })

      it('should show the error of a call whose key was revalidated meanwhile', async () => {
        const { operation, revalidate } = client(operations())
        const { requests, fetcher } = manualFetcher()
        const [fetch, , $error, $loading] = operation(ItemKey, [1], fetcher)
        const first = fetch()

        revalidate(ItemKey(1))
        requests[0].reject(new Error('failed'))
        await first

        expect([$error(), $loading()]).toEqual(['failed', false])
      })

      it('should not show the answer to a call whose key was invalidated meanwhile', async () => {
        const { operation, invalidate, $data } = client(operations())
        const { requests, fetcher } = manualFetcher()
        const [fetch, $item] = operation(ItemKey, [1], fetcher)
        const first = fetch()

        invalidate(ItemKey(1))
        requests[0].resolve('first')

        expect(await first).toEqual(['first', undefined])
        expect([$item(), $data(ItemKey(1))]).toEqual([null, null])
      })

      it('should clear expired data once it is called again', async () => {
        vi.useFakeTimers()

        const { operation } = client(cacheTime(1000), operations())
        const [fetch, $item] = operation(ItemKey, [1], fetchItem)

        await fetch()
        vi.advanceTimersByTime(1000)

        expect($item()).toBe('item 1')

        void fetch()

        expect($item()).toBe(null)

        vi.useRealTimers()
      })

      it('should send nothing while a call with the same key is in flight', async () => {
        const { operation } = client(operations())
        const $id = signal(1)
        const fetcher = vi.fn(fetchItem)
        const [fetch] = operation(ItemKey, [$id], fetcher)
        const calls = [fetch(), fetch()]

        $id(2)
        calls.push(fetch())

        expect(await Promise.all(calls)).toEqual([['item 1', undefined], undefined, ['item 2', undefined]])
        expect(fetcher).toHaveBeenCalledTimes(2)
      })

      it('should send a call right after the answer to the one before', async () => {
        const { operation } = client(dedupeTime(1000), operations())
        const fetcher = vi.fn((id: number, format: string) => Promise.resolve(`${format} ${id}`))
        const [fetch, $report] = operation(ReportKey, [1], fetcher)

        await fetch('pdf')
        await fetch('html')

        expect(fetcher).toHaveBeenCalledTimes(2)
        expect($report()).toBe('html 1')
      })

      it('should dedupe by the answer when its settings say so', async () => {
        vi.useFakeTimers()

        const { operation } = client(dedupeTime(1000), operations())
        const fetcher = vi.fn(fetchItem)
        const [fetch, $item] = operation(ItemKey, [1], fetcher, [dedupe(true)])

        await fetch()

        expect(await fetch()).toBe(undefined)
        expect($item()).toBe('item 1')
        expect(fetcher).toHaveBeenCalledTimes(1)

        vi.advanceTimersByTime(1000)
        await fetch()

        expect(fetcher).toHaveBeenCalledTimes(2)

        vi.useRealTimers()
      })

      it('should show the last call alone when they overlap', async () => {
        const { operation } = client(dedupe(false), operations())
        const { requests, fetcher } = manualFetcher()
        const [fetch, $item, , $loading] = operation(ItemKey, [1], fetcher)
        const first = fetch()
        const second = fetch()

        requests[1].resolve('second')

        expect(await second).toEqual(['second', undefined])
        expect([$item(), $loading()]).toEqual(['second', false])

        requests[0].resolve('first')

        expect(await first).toEqual(['first', undefined])
        expect($item()).toBe('second')
      })

      it('should send nothing while a required parameter has no value', async () => {
        const { operation } = client(operations())
        const $id = signal<number | undefined>(undefined)
        const fetcher = vi.fn(fetchItem)
        const [fetch, $item, , $loading] = operation(ItemKey, [required($id)], fetcher)

        expect(await fetch()).toBe(undefined)
        expect(fetcher).not.toHaveBeenCalled()
        expect($loading()).toBe(false)

        $id(1)
        await fetch()

        expect($item()).toBe('item 1')
      })

      it('should send nothing while it is disabled', async () => {
        const { operation } = client(operations())
        const $disabled = signal(true)
        const fetcher = vi.fn(fetchItem)
        const [fetch, $item] = operation(ItemKey, [1], fetcher, [disabled($disabled)])

        await expect(fetch()).resolves.toBe(undefined)
        expect(fetcher).not.toHaveBeenCalled()

        $disabled(false)
        await fetch()

        expect($item()).toBe('item 1')
      })

      it('should not subscribe the effect that calls it', async () => {
        const { operation } = client(dedupe(false), operations())
        const $id = signal(1)
        const $format = signal('pdf')
        const $disabled = signal(false)
        const fetcher = vi.fn((id: number) => Promise.resolve(`${$format()} ${id}`))
        const [fetch, $item] = operation(ItemKey, [$id], fetcher, [disabled($disabled)])
        const off = effect(() => {
          void fetch()
        })

        await waitTasks($item)
        $id(2)
        $format('html')
        $disabled(true)
        $disabled(false)

        expect(fetcher).toHaveBeenCalledTimes(1)

        off()
      })

      it('should be waited for by the tasks of its data', async () => {
        const { operation } = client(operations())
        const [fetch, $item] = operation(ItemKey, [1], fetchItem)

        void fetch()
        await waitTasks($item)

        expect($item()).toBe('item 1')
      })

      it('should let a call be aborted by its promise', async () => {
        const { operation } = client(operations())
        const { requests, fetcher } = manualFetcher()
        const [fetch, $item, , $loading] = operation(ItemKey, [1], fetcher)
        const promise = fetch()

        abort(promise)
        requests[0].resolve('first')

        expect(await promise).toBe(undefined)
        expect([$item(), $loading()]).toEqual([null, false])
      })

      it('should share its entry with a query of the same key', async () => {
        const { query, operation } = client(operations())
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher)
        const [fetch] = operation(ItemKey, [1], () => Promise.resolve('by hand'))

        await fetch()

        const off = effect(() => {
          $item()
        })

        expect($item()).toBe('by hand')
        expect(fetcher).not.toHaveBeenCalled()

        off()
      })

      it('should give signals that can not be written', () => {
        const { operation } = client(operations())
        const [, ...signals] = operation(ItemKey, [1], fetchItem)

        expect(signals.map(isWritable)).toEqual([false, false, false, false])
      })

      it('should infer the parameters of a call from its key', () => {
        const { operation } = client(operations())
        const fetchReport = (id: number, format: string) => Promise.resolve(`${format} ${id}`)
        const [fetch, $report] = operation(ReportKey, [1], fetchReport)
        const [fetchWithCtx] = operation(ReportKey, [1], (id, format, ctx) => {
          onSuccess(ctx, () => {})
          expectTypeOf(ctx).toEqualTypeOf<QueryContext<[id: number], string>>()

          return fetchReport(id, format)
        })
        const [fetchByQueryKey] = operation(ItemKey, [1], fetchItem)

        expectTypeOf(fetch).parameters.toEqualTypeOf<[format: string]>()
        expectTypeOf(fetchWithCtx).parameters.toEqualTypeOf<[format: string]>()
        expectTypeOf(fetchByQueryKey).parameters.toEqualTypeOf<[]>()
        expectTypeOf($report).returns.toEqualTypeOf<string | null>()
        // @ts-expect-error a cache key of a query has no parameters of a call
        operation(ItemKey, [1], fetchReport)
      })

      describe('operationKey', () => {
        it('should build a key of the parameters of the cache alone', () => {
          const SearchKey = operationKey<[search: string], [limit: number], string>('operationSearch', ([search]) => [search?.trim()])

          expect(SearchKey.shard).toBe('operationSearch')
          expect(SearchKey(' text ')).toEqual({
            shard: 'operationSearch',
            key: '["text"]',
            params: [' text ']
          })
        })
      })
    })
  })
})
