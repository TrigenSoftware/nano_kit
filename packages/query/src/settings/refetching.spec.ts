import {
  vi,
  describe,
  it,
  expect
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type InfinitePages,
  client,
  eachKeyBuilder,
  entities,
  entity,
  infinites,
  operationKey,
  operations,
  queryKey,
  refetching,
  required,
  revalidateOn
} from '../index.js'
import {
  fetchItem,
  manualFetcher
} from '../client.mock.js'

interface Post {
  id: number
  title: string
}

const ItemKey = queryKey<[id: number], string>('refetchedItem')
const PostKey = queryKey<[id: number], Post>('refetchedPost')
const PagesKey = queryKey<[], InfinitePages<number, number>>('refetchedPages')
const ReportKey = operationKey<[id: number], [], string>('refetchedReport')
const PostEntity = entity<Post>('refetchedPost')
const post: Post = {
  id: 1,
  title: 'Post'
}
const failure = new Error('failed')
const fetchPage = (page = 1) => Promise.resolve(page)
const getNext = (page: number) => page + 1

describe('query', () => {
  describe('settings', () => {
    describe('refetching', () => {
      it('should keep the settings of the queries that come before it', async () => {
        const $visible = signal(false)
        const { query } = client(revalidateOn($visible), refetching())
        const fetcher = vi.fn(fetchItem)
        const [$item] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)
        $visible(true)

        expect(fetcher).toHaveBeenCalledTimes(2)

        off()
      })

      describe('$refetching', () => {
        it('should be on until everything on screen is refetched', async () => {
          const { query, revalidate, $refetching } = client(refetching())
          const { requests, fetcher } = manualFetcher()
          const [$first] = query(ItemKey, [1], fetcher)
          const [$second] = query(ItemKey, [2], fetcher)
          const seen: boolean[] = []
          const offItems = effect(() => {
            $first()
            $second()
          })

          requests.forEach(request => request.resolve('loaded'))
          await waitTasks($first)
          await waitTasks($second)

          const off = effect(() => {
            seen.push($refetching())
          })

          eachKeyBuilder(revalidate)
          requests[2].resolve('refetched')
          await waitTasks($first)

          expect(seen).toEqual([false, true])

          requests[3].resolve('refetched')
          await waitTasks($second)

          expect(seen).toEqual([false, true, false])

          off()
          offItems()
        })

        it('should be off while a query loads for the first time', () => {
          const { query, $refetching } = client(refetching())
          const [$item, , $loading] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          expect($loading()).toBe(true)
          expect($refetching()).toBe(false)

          off()
        })

        it('should be on once a query comes on screen with cached data and asks for it again', () => {
          const { query, $data, $refetching } = client(refetching())
          const [$item] = query(ItemKey, [1], fetchItem)
          const seen: boolean[] = []
          const off = effect(() => {
            seen.push($refetching())
          })

          $data(ItemKey(1), 'cached')

          const offItem = effect(() => {
            $item()
          })

          expect(seen).toEqual([false, true])

          offItem()
          off()
        })

        it('should be on while a query that loads for the first time shows an entity', () => {
          const { query, $data, $refetching } = client(refetching())
          const [$post] = query(PostKey, [1], () => Promise.resolve(post), [entities(PostEntity, ([id]) => id)])
          const off = effect(() => {
            $post()
          })

          expect($refetching()).toBe(false)

          $data(PostEntity(1), post)

          expect($refetching()).toBe(true)

          off()
        })

        it('should be off once the query shows another key', async () => {
          const { query, revalidate, $refetching } = client(refetching())
          const $id = signal(1)
          const [$item] = query(ItemKey, [$id], fetchItem)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          revalidate(ItemKey(1))

          expect($refetching()).toBe(true)

          $id(2)

          expect($refetching()).toBe(false)

          off()
        })

        it('should be off once the query leaves the screen', async () => {
          const { query, revalidate, $refetching } = client(refetching())
          const [$item] = query(ItemKey, [1], fetchItem)
          const seen: boolean[] = []
          const offItem = effect(() => {
            $item()
          })

          await waitTasks($item)

          const off = effect(() => {
            seen.push($refetching())
          })

          revalidate(ItemKey(1))
          offItem()

          expect(seen).toEqual([false, true, false])

          off()
        })

        it('should be off while a required parameter has no value', () => {
          const { query, $refetching } = client(refetching())
          const [$post] = query(PostKey, [required(signal<number>())], () => Promise.resolve(post), [
            entities(PostEntity, ([id]) => id)
          ])
          const off = effect(() => {
            $post()
          })

          expect($refetching()).toBe(false)

          off()
        })

        it('should be off while an infinite query loads the next page', async () => {
          const { infinite, $refetching } = client(infinites(), refetching())
          const [fetchNext, $pages, , $loading] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          void fetchNext()

          expect($loading()).toBe(true)
          expect($refetching()).toBe(false)

          off()
        })

        it('should be on while an infinite query loads its pages again', async () => {
          const { infinite, revalidate, $refetching } = client(infinites(), refetching())
          const [, $pages] = infinite(PagesKey, [], getNext, fetchPage)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          revalidate(PagesKey())

          expect($refetching()).toBe(true)

          off()
        })

        it('should be off while an operation is called again', async () => {
          const { operation, $refetching } = client(operations(), refetching())
          const [fetch, $report, , $loading] = operation(ReportKey, [1], fetchItem)
          const off = effect(() => {
            $report()
          })

          await fetch()
          void fetch()

          expect($loading()).toBe(true)
          expect($refetching()).toBe(false)

          off()
        })
      })

      describe('$refetchFailed', () => {
        it('should be on after a refetch fails until the query is asked again', async () => {
          const { query, revalidate, $refetchFailed } = client(refetching())
          const { requests, fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher)
          const seen: boolean[] = []
          const offItem = effect(() => {
            $item()
          })
          const off = effect(() => {
            seen.push($refetchFailed())
          })

          requests[0].resolve('loaded')
          await waitTasks($item)
          revalidate(ItemKey(1))
          requests[1].reject(failure)
          await waitTasks($item)

          expect(seen).toEqual([false, true])

          revalidate(ItemKey(1))

          expect(seen).toEqual([false, true, false])

          off()
          offItem()
        })

        it('should be on when the error has an empty message', async () => {
          const { query, revalidate, $refetchFailed } = client(refetching())
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          fetcher.mockRejectedValueOnce(new Error())
          revalidate(ItemKey(1))
          await waitTasks($item)

          expect($refetchFailed()).toBe(true)

          off()
        })

        it('should be off when a query fails to load for the first time', async () => {
          const { query, $refetchFailed } = client(refetching())
          const [$item, $error] = query(ItemKey, [1], () => Promise.reject(failure))
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect($error()).toBe('failed')
          expect($refetchFailed()).toBe(false)

          off()
        })

        it('should be on when a query that fails to load for the first time shows an entity', async () => {
          const { query, $data, $refetchFailed } = client(refetching())
          const [$post] = query(PostKey, [1], () => Promise.reject(failure), [entities(PostEntity, ([id]) => id)])
          const off = effect(() => {
            $post()
          })

          $data(PostEntity(1), post)
          await waitTasks($post)

          expect($refetchFailed()).toBe(true)

          off()
        })

        it('should be off once the query shows another key', async () => {
          const { query, revalidate, $error, $refetchFailed } = client(refetching())
          const $id = signal(1)
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [$id], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          fetcher.mockRejectedValueOnce(failure)
          revalidate(ItemKey(1))
          await waitTasks($item)

          expect($refetchFailed()).toBe(true)

          $id(2)

          expect($error(ItemKey(1))).toBe('failed')
          expect($refetchFailed()).toBe(false)

          off()
        })

        it('should be off when an infinite query fails to load the next page', async () => {
          const { infinite, $refetchFailed } = client(infinites(), refetching())
          const fetcher = vi.fn(fetchPage)
          const [fetchNext, $pages, $error] = infinite(PagesKey, [], getNext, fetcher)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          fetcher.mockRejectedValueOnce(failure)
          await fetchNext()

          expect($error()).toBe('failed')
          expect($refetchFailed()).toBe(false)

          off()
        })

        it('should be on when an infinite query fails to load its pages again', async () => {
          const { infinite, revalidate, $refetchFailed } = client(infinites(), refetching())
          const fetcher = vi.fn(fetchPage)
          const [, $pages] = infinite(PagesKey, [], getNext, fetcher)
          const off = effect(() => {
            $pages()
          })

          await waitTasks($pages)
          fetcher.mockRejectedValueOnce(failure)
          revalidate(PagesKey())
          await waitTasks($pages)

          expect($refetchFailed()).toBe(true)

          off()
        })
      })
    })
  })
})
