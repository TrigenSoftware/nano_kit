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
  type RequestContext,
  abortPrevious,
  cacheTime,
  client,
  dedupe,
  dedupeTime,
  disabled,
  mapError,
  mutations,
  onEveryError,
  onSuccess,
  queryKey,
  retryOnError,
  revalidateOn,
  revalidateOnRace
} from '../index.js'
import {
  fetchItem,
  manualFetcher
} from '../client.mock.js'

describe('query', () => {
  describe('queries', () => {
    describe('mutation', () => {
      it('should do nothing until it is called', () => {
        const { mutation } = client(mutations())
        const fn = vi.fn(fetchItem)
        const [, $item, $error, $loading] = mutation(fn)
        const off = effect(() => {
          $item()
        })

        expect(fn).not.toHaveBeenCalled()
        expect([$item(), $error(), $loading()]).toEqual([null, null, false])

        off()
      })

      it('should give the data by its signal and by the promise of the call', async () => {
        const { mutation } = client(mutations())
        const fn = vi.fn(fetchItem)
        const [mutate, $item, $error, $loading] = mutation(fn)
        const promise = mutate(1)

        expect(fn).toHaveBeenCalledWith(1, expect.anything())
        expect($loading()).toBe(true)
        expect(await promise).toEqual(['item 1', undefined])
        expect([$item(), $error(), $loading()]).toEqual(['item 1', null, false])
      })

      it('should give the error by its signal and by the promise of the call', async () => {
        const { mutation } = client(mutations())
        const error = new Error('failed')
        const [mutate, $item, $error, $loading] = mutation(() => Promise.reject(error))

        expect(await mutate()).toEqual([undefined, error])
        expect([$item(), $error(), $loading()]).toEqual([null, 'failed', false])
      })

      it('should keep the data and drop the error when it is called again', async () => {
        const { mutation } = client(mutations())
        const { requests, fetcher } = manualFetcher()
        const [mutate, $item, $error, $loading] = mutation(fetcher)
        const seen: unknown[] = []
        const first = mutate(1)

        requests[0].resolve('first')
        await first

        const off = effect(() => {
          seen.push([$item(), $error(), $loading()])
        })
        const second = mutate(2)

        requests[1].reject(new Error('failed'))
        await second

        void mutate(3)

        expect(seen).toEqual([
          ['first', null, false],
          ['first', null, true],
          ['first', 'failed', false],
          ['first', null, true]
        ])

        off()
      })

      it('should keep the data however long ago it has come', async () => {
        vi.useFakeTimers()

        const { mutation } = client(cacheTime(1000), mutations())
        const [mutate, $item] = mutation(fetchItem)

        await mutate(1)
        vi.advanceTimersByTime(5000)
        void mutate(2)

        expect($item()).toBe('item 1')

        vi.useRealTimers()
      })

      it('should send nothing while a call is in flight', async () => {
        const { mutation } = client(mutations())
        const fn = vi.fn(fetchItem)
        const [mutate, $item] = mutation(fn)

        expect(await Promise.all([mutate(1), mutate(2)])).toEqual([['item 1', undefined], undefined])
        expect(fn).toHaveBeenCalledTimes(1)
        expect($item()).toBe('item 1')
      })

      it('should send a call right after the answer to the one before', async () => {
        const { mutation } = client(dedupeTime(1000), mutations())
        const fn = vi.fn(fetchItem)
        const [mutate, $item] = mutation(fn)

        await mutate(1)
        await mutate(2)

        expect(fn).toHaveBeenCalledTimes(2)
        expect($item()).toBe('item 2')
      })

      it('should show the last call alone and call back for every one when they overlap', async () => {
        const { mutation } = client(mutations())
        const { requests, fetcher } = manualFetcher()
        const succeeded: string[] = []
        const [mutate, $item, , $loading] = mutation((id: number, ctx: RequestContext<string>) => {
          onSuccess(ctx, item => succeeded.push(item))

          return fetcher(id)
        }, [dedupe(false)])
        const first = mutate(1)
        const second = mutate(2)

        requests[1].resolve('second')

        expect(await second).toEqual(['second', undefined])
        expect([$item(), $loading()]).toEqual(['second', false])

        requests[0].resolve('first')

        expect(await first).toEqual(['first', undefined])
        expect($item()).toBe('second')
        expect(succeeded).toEqual(['second', 'first'])
      })

      it('should send nothing while it is disabled', async () => {
        const { mutation } = client(mutations())
        const $disabled = signal(true)
        const fn = vi.fn(fetchItem)
        const [mutate, $item, , $loading] = mutation(fn, [disabled($disabled)])

        expect(await mutate(1)).toBe(undefined)
        expect(fn).not.toHaveBeenCalled()
        expect($loading()).toBe(false)

        $disabled(false)
        await mutate(1)

        expect($item()).toBe('item 1')
      })

      it('should not subscribe the effect that calls it', async () => {
        const { mutation } = client(mutations())
        const $disabled = signal(false)
        const $id = signal(1)
        const fn = vi.fn(() => fetchItem($id()))
        const [mutate, $item] = mutation(fn, [disabled($disabled), dedupe(false)])
        const off = effect(() => {
          void mutate()
        })

        await waitTasks($item)
        $id(2)
        $disabled(true)
        $disabled(false)

        expect(fn).toHaveBeenCalledTimes(1)

        off()
      })

      it('should write its settings to a context of its own', async () => {
        const errors: unknown[] = []
        const { mutation } = client(mapError(() => 'client'), onEveryError(error => errors.push(error)), mutations())
        const fail = () => Promise.reject(new Error('failed'))
        const [mutate, , $error] = mutation(fail, [mapError(() => 'mutation')])
        const [mutateOther, , $otherError] = mutation(fail)

        await mutate()
        await mutateOther()

        expect([$error(), $otherError()]).toEqual(['mutation', 'client'])
        expect(errors).toHaveLength(2)
      })

      it('should be waited for by the tasks of its data', async () => {
        const { mutation } = client(mutations())
        const [mutate, $item] = mutation(fetchItem)

        void mutate(1)
        await waitTasks($item)

        expect($item()).toBe('item 1')
      })

      it('should let a call abort the one before', async () => {
        const { mutation } = client(mutations())
        const { requests, fetcher } = manualFetcher()
        const [mutate, $item] = mutation((id: number, ctx: RequestContext<string>) => {
          abortPrevious(ctx)

          return fetcher(id)
        }, [dedupe(false)])
        const first = mutate(1)
        const second = mutate(2)

        requests[0].resolve('first')
        requests[1].resolve('second')

        expect(await Promise.all([first, second])).toEqual([undefined, ['second', undefined]])
        expect($item()).toBe('second')
      })

      it('should give signals that can not be written', () => {
        const { mutation } = client(mutations())
        const [, ...signals] = mutation(fetchItem)

        expect(signals.map(isWritable)).toEqual([false, false, false])
      })

      it('should not take a setting that means something for queries alone', () => {
        const { query, mutation } = client(cacheTime(1000), mutations())
        const ItemKey = queryKey<[id: number], string>('mutationItem')

        query(ItemKey, [1], fetchItem, [cacheTime(1000), dedupe(false)])
        mutation(fetchItem, [dedupe(false)])
        // @ts-expect-error the data of a mutation is in no cache
        mutation(fetchItem, [cacheTime(1000)])
        // @ts-expect-error an answer does not dedupe the next call of a mutation
        mutation(fetchItem, [dedupeTime(1000)])
        // @ts-expect-error a mutation is never sent again by itself
        mutation(fetchItem, [retryOnError()])
        // @ts-expect-error a mutation is never sent again by itself
        mutation(fetchItem, [revalidateOn(signal(true))])
        // @ts-expect-error the data of a mutation is its own, so no answer races with it
        mutation(fetchItem, [revalidateOnRace(false)])
      })

      it('should infer its types from the mutator', () => {
        const { mutation } = client(mutations())
        const [mutate, $item] = mutation(fetchItem)
        const [mutateWithCtx] = mutation((id: number, ctx: RequestContext<string>) => {
          onSuccess(ctx, () => {})

          return fetchItem(id)
        })

        expectTypeOf(mutate).parameters.toEqualTypeOf<[id: number]>()
        expectTypeOf(mutateWithCtx).parameters.toEqualTypeOf<[id: number]>()
        expectTypeOf($item).returns.toEqualTypeOf<string | null>()
      })
    })
  })
})
