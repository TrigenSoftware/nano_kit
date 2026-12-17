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
  type InfinitePages,
  type QueryContext,
  cacheTime,
  client,
  dedupe,
  dedupeTime,
  infinites,
  mapError,
  onError,
  onSettled,
  onSuccess,
  queryKey,
  required
} from '../index.js'
import { unmount } from '../client.mock.js'

const PagesKey = queryKey<[], InfinitePages<number, number>>('infinitePages')
const TagPagesKey = queryKey<[tag: string], InfinitePages<string, number>>('infiniteTagPages')
const failure = new Error('failed')
// A page is its own cursor, and there are three of them
const getNext = (page: number) => page < 3 && page + 1
const fetchPage = (cursor = 1) => Promise.resolve(cursor)
const fetchTagPage = (tag: string, cursor = 1) => Promise.resolve(`${tag} ${cursor}`)

describe('query', () => {
  describe('queries', () => {
    describe('infinite', () => {
      it('should load the first page when it is observed', async () => {
        const { infinite } = client(infinites())
        const fetcher = vi.fn(fetchPage)
        const [, $pages, $error, $loading] = infinite(PagesKey, [], getNext, fetcher)

        expect([$pages(), $error(), $loading()]).toEqual([null, null, false])

        const off = effect(() => {
          $pages()
        })

        expect($loading()).toBe(true)

        await waitTasks($pages)

        expect(fetcher).toHaveBeenCalledWith(undefined, expect.objectContaining(PagesKey()))
        expect([$pages(), $error(), $loading()]).toEqual([
          {
            pages: [1],
            next: 2,
            more: true
          },
          null,
          false
        ])

        off()
      })

      it('should give the fetcher the parameters of the key, the cursor and the context', async () => {
        const { infinite } = client(infinites())
        const fetcher = vi.fn(fetchTagPage)
        const [fetchNext, $pages] = infinite(TagPagesKey, [signal('new')], () => 2, fetcher)
        const off = effect(() => {
          $pages()
        })

        await waitTasks($pages)
        await fetchNext()

        expect(fetcher.mock.calls).toEqual([
          ['new', undefined, expect.objectContaining(TagPagesKey('new'))],
          ['new', 2, expect.objectContaining(TagPagesKey('new'))]
        ])
        expect($pages()?.pages).toEqual(['new 1', 'new 2'])

        off()
      })

      it('should start over for new parameters and keep the pages of the ones before', async () => {
        const { infinite } = client(infinites())
        const $tag = signal('new')
        const [fetchNext, $pages] = infinite(TagPagesKey, [$tag], () => 2, fetchTagPage)
        const off = effect(() => {
          $pages()
        })

        await waitTasks($pages)
        await fetchNext()
        $tag('old')
        await waitTasks($pages)

        expect($pages()?.pages).toEqual(['old 1'])

        $tag('new')

        expect($pages()?.pages).toEqual(['new 1', 'new 2'])

        off()
      })

      it('should not load while a required parameter has no value', async () => {
        const { infinite } = client(infinites())
        const $tag = signal<string | undefined>(undefined)
        const fetcher = vi.fn(fetchTagPage)
        const [fetchNext, $pages, , $loading] = infinite(TagPagesKey, [required($tag)], () => 2, fetcher)
        const off = effect(() => {
          $pages()
        })

        expect(await fetchNext()).toBe(undefined)
        expect($loading()).toBe(false)
        expect(fetcher).not.toHaveBeenCalled()

        $tag('new')
        await waitTasks($pages)

        expect($pages()?.pages).toEqual(['new 1'])

        off()
      })

      it.each([
        undefined,
        null,
        false,
        0,
        ''
      ])('should end the pages without a cursor when next gives %j', async (end) => {
        const { infinite } = client(infinites())
        const [, $pages] = infinite(PagesKey, [], (): number | null | undefined => end as undefined, fetchPage)
        const off = effect(() => {
          $pages()
        })

        await waitTasks($pages)

        expect($pages()).toEqual({
          pages: [1],
          next: undefined,
          more: false
        })

        off()
      })

      it('should take settings of its own', async () => {
        const { infinite } = client(mapError(() => 'client'), infinites())
        const [, $pages, $error] = infinite(PagesKey, [], getNext, () => Promise.reject(failure), [mapError(() => 'infinite')])
        const off = effect(() => {
          $pages()
        })

        await waitTasks($pages)

        expect($error()).toBe('infinite')

        off()
      })

      it('should give signals that can not be written', () => {
        const { infinite } = client(infinites())
        const [, ...signals] = infinite(PagesKey, [], getNext, fetchPage)

        expect(signals.map(isWritable)).toEqual(signals.map(() => false))
      })

      it('should infer its types from the key', () => {
        const { infinite } = client(infinites())
        const [fetchNext, $pages] = infinite(TagPagesKey, ['new'], () => 2, (tag, cursor, ctx) => {
          expectTypeOf(cursor).toEqualTypeOf<number | undefined>()
          expectTypeOf(ctx).toEqualTypeOf<QueryContext<[tag: string], InfinitePages<string, number>>>()

          return fetchTagPage(tag, cursor)
        })

        expectTypeOf(fetchNext).parameters.toEqualTypeOf<[]>()
        expectTypeOf($pages).returns.toEqualTypeOf<InfinitePages<string, number> | null>()
        // @ts-expect-error a cursor of another type
        infinite(PagesKey, [], () => 'next', fetchPage)
      })

      describe('fetchNext', () => {
        it('should add the next page and give the pages by the promise of the call', async () => {
          const { infinite } = client(infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetcher)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          fetcher.mockClear()

          const pages = {
            pages: [1, 2, 3],
            next: undefined,
            more: false
          }

          expect(await fetchNext()).toEqual([pages, undefined])
          expect($pages()).toEqual(pages)
          expect(fetcher.mock.calls).toEqual([[3, expect.anything()]])

          off()
        })

        it('should load one page however many are loaded', async () => {
          const { infinite } = client(infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages] = infinite(PagesKey, [], page => page + 1, fetcher)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          await fetchNext()
          fetcher.mockClear()
          await fetchNext()

          expect($pages()?.pages).toEqual([1, 2, 3, 4])
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should add the page to the list it was asked for when the parameters change meanwhile', async () => {
          const { infinite, $data } = client(infinites())
          const $tag = signal('new')
          const [fetchNext, $pages] = infinite(TagPagesKey, [$tag], () => 2, fetchTagPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)

          const promise = fetchNext()

          $tag('old')
          await Promise.all([promise, waitTasks($pages)])

          expect($data(TagPagesKey('new'))?.pages).toEqual(['new 1', 'new 2'])
          expect($pages()?.pages).toEqual(['old 1'])

          off()
        })

        it('should send nothing until the first page has come and after the last one', async () => {
          const { infinite } = client(infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages] = infinite(PagesKey, [], () => undefined, fetcher)

          await expect(fetchNext()).resolves.toBe(undefined)
          expect(fetcher).not.toHaveBeenCalled()

          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)

          await expect(fetchNext()).resolves.toBe(undefined)
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should load the page once when it is asked for twice', async () => {
          const { infinite } = client(infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)

          const [, second] = await Promise.all([fetchNext(), fetchNext()])

          expect(second).toBe(undefined)
          expect($pages()?.pages).toEqual([1, 2])

          off()
        })

        it('should keep the pages and load the same one again after a failure', async () => {
          const { infinite } = client(infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages, $error] = infinite(PagesKey, [], getNext, fetcher)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          fetcher.mockRejectedValueOnce(failure)

          expect(await fetchNext()).toEqual([undefined, failure])
          expect([$pages()?.pages, $error()]).toEqual([[1], 'failed'])

          await fetchNext()

          expect([$pages()?.pages, $error()]).toEqual([[1, 2], null])

          off()
        })

        it('should keep what is written while the page loads', async () => {
          const { infinite, $data } = client(infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)

          const promise = fetchNext()

          $data(PagesKey(), pages => pages && {
            ...pages,
            pages: [10]
          })
          await promise

          expect($pages()?.pages).toEqual([10, 2])

          off()
        })

        it('should keep pages that have expired while the next one loads', async () => {
          vi.useFakeTimers()

          const { infinite } = client(cacheTime(1000), infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          vi.advanceTimersByTime(1000)

          const promise = fetchNext()

          expect($pages()?.pages).toEqual([1])

          await promise

          expect($pages()?.pages).toEqual([1, 2])

          off()
          vi.useRealTimers()
        })

        it('should drop the page when the list is asked again meanwhile', async () => {
          const { infinite, revalidate } = client(infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)

          const promise = fetchNext()

          revalidate(PagesKey())
          await Promise.all([promise, waitTasks($pages)])

          expect($pages()?.pages).toEqual([1])

          off()
        })

        it('should not subscribe the effect that calls it', async () => {
          const { infinite, $data } = client(dedupe(false), infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetcher)

          $data(PagesKey(), {
            pages: [1],
            next: 2,
            more: true
          })

          const off = effect(() => {
            void fetchNext()
          })

          await waitTasks($pages)

          expect($pages()?.pages).toEqual([1, 2])
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })
      })

      describe('refetch', () => {
        it('should load as many pages as are loaded and replace them at once', async () => {
          const { infinite, revalidate } = client(infinites())
          let version = 1
          const [fetchNext, $pages] = infinite(
            TagPagesKey,
            ['new'],
            page => (page.endsWith('1') ? 2 : 3),
            (tag, cursor) => fetchTagPage(`${tag} v${version}`, cursor)
          )
          const seen: unknown[] = []
          const off = effect(() => {
            seen.push($pages()?.pages)
          })

          await waitTasks($pages)
          await fetchNext()
          version++
          revalidate(TagPagesKey('new'))
          await waitTasks($pages)

          expect(seen).toEqual([
            undefined,
            ['new v1 1'],
            ['new v1 1', 'new v1 2'],
            ['new v2 1', 'new v2 2']
          ])
          expect($pages()?.next).toBe(3)

          off()
        })

        it('should end with the last page when the list has become shorter', async () => {
          const { infinite, revalidate } = client(infinites())
          const next = vi.fn(getNext)
          const [fetchNext, $pages] = infinite(PagesKey, [], next, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          next.mockReturnValue(false)
          revalidate(PagesKey())
          await waitTasks($pages)

          expect($pages()).toEqual({
            pages: [1],
            next: undefined,
            more: false
          })

          off()
        })

        it('should keep the length of the list when it is observed again after the dedupe window', async () => {
          vi.useFakeTimers()

          const { infinite } = client(dedupeTime(0), infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetcher)
          const observe = () => effect(() => {
            $pages()
          })
          const off = observe()

          await waitTasks($pages)
          await fetchNext()
          unmount(off)
          fetcher.mockClear()

          const offAgain = observe()

          await waitTasks($pages)

          expect($pages()?.pages).toEqual([1, 2])
          expect(fetcher).toHaveBeenCalledTimes(2)

          offAgain()
          vi.useRealTimers()
        })

        it('should start over when the pages have expired', async () => {
          vi.useFakeTimers()

          const { infinite, revalidate } = client(cacheTime(1000), infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          vi.advanceTimersByTime(1000)
          revalidate(PagesKey())

          expect($pages()).toBe(null)

          await waitTasks($pages)

          expect($pages()?.pages).toEqual([1])

          off()
          vi.useRealTimers()
        })

        it('should start over when the pages are invalidated', async () => {
          const { infinite, invalidate } = client(infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          invalidate(PagesKey())

          expect($pages()).toBe(null)

          await waitTasks($pages)

          expect($pages()?.pages).toEqual([1])

          off()
        })

        it('should keep the loaded pages when one of them fails', async () => {
          const { infinite, revalidate } = client(infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages, $error] = infinite(PagesKey, [], getNext, fetcher)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          fetcher.mockImplementation(cursor => (cursor ? Promise.reject(failure) : fetchPage(cursor)))
          revalidate(PagesKey())
          await waitTasks($pages)

          expect([$pages()?.pages, $error()]).toEqual([[1, 2], 'failed'])

          off()
        })

        it('should call back once, with the callbacks of the first page', async () => {
          const { infinite, revalidate } = client(infinites())
          const called: unknown[] = []
          let failing = false
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, (cursor, ctx) => {
            onSuccess(ctx, ({ pages }) => called.push(['success', cursor, pages]))
            onError(ctx, () => called.push(['error', cursor]))
            onSettled(ctx, () => called.push(['settled', cursor]))

            return cursor && failing ? Promise.reject(failure) : fetchPage(cursor)
          })
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          await fetchNext()
          called.length = 0
          revalidate(PagesKey())
          await waitTasks($pages)
          failing = true
          revalidate(PagesKey())
          await waitTasks($pages)

          expect(called).toEqual([
            ['settled', undefined],
            ['success', undefined, [1, 2]],
            ['settled', undefined],
            ['error', undefined]
          ])

          off()
        })
      })

      describe('$nextLoading', () => {
        it('should be on along with the loading state of the list while the next page loads', async () => {
          const { infinite, revalidate } = client(infinites())
          const [fetchNext, $pages, , $loading, , $nextLoading] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })
          const seen: unknown[] = []
          const offLoading = effect(() => {
            seen.push([$loading(), $nextLoading()])
          })

          await waitTasks($pages)
          await fetchNext()
          revalidate(PagesKey())
          await waitTasks($pages)

          expect(seen).toEqual([
            [true, false],
            [false, false],
            [true, true],
            [false, false],
            [true, false],
            [false, false]
          ])

          offLoading()
          off()
        })

        it('should be off once a refetch takes the place of the next page', async () => {
          const { infinite, revalidate } = client(infinites())
          const [fetchNext, $pages, , $loading, , $nextLoading] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          void fetchNext()

          expect([$loading(), $nextLoading()]).toEqual([true, true])

          revalidate(PagesKey())

          expect([$loading(), $nextLoading()]).toEqual([true, false])

          off()
        })

        it('should be on for every infinite query of the key', async () => {
          const { infinite } = client(infinites())
          const [fetchNext, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const [, , , , , $nextLoading] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          void fetchNext()

          expect($nextLoading()).toBe(true)

          off()
        })
      })

      describe('$nextError', () => {
        it('should be the error of the next page alone', async () => {
          const { infinite, revalidate } = client(infinites())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages, $error, , $nextError] = infinite(PagesKey, [], getNext, fetcher)
          const off = effect(() => {
            $pages()
          })
          const seen: unknown[] = []
          const offError = effect(() => {
            seen.push([$error(), $nextError()])
          })

          await waitTasks($pages)
          fetcher.mockRejectedValueOnce(failure)
          await fetchNext()
          fetcher.mockRejectedValueOnce(failure)
          revalidate(PagesKey())
          await waitTasks($pages)
          await fetchNext()

          expect(seen).toEqual([
            [null, null],
            ['failed', 'failed'],
            [null, null],
            ['failed', null],
            [null, null]
          ])

          offError()
          off()
        })
      })
    })
  })
})
