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
  StaticHydrator,
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type CacheKey,
  type CacheShardKey,
  type ClientExtension,
  type ClientSetting,
  type InfinitePages,
  type QueryClient,
  type QueryClientContext,
  type Storage,
  type StorageEntry,
  cacheTime,
  client,
  codec,
  dedupe,
  dedupeTime,
  disabled,
  entities,
  entity,
  hydratable,
  infinites,
  mutations,
  operationKey,
  operations,
  persistence,
  queryKey,
  required,
  revalidateOn
} from '../index.js'
import {
  fetchItem,
  manualFetcher,
  unmount
} from '../client.mock.js'

interface Post {
  id: number
  title: string
}

const LIFETIME = 60_000
const ItemKey = queryKey<[id: number], string>('persistedItem')
const OtherKey = queryKey<[id: number], string>('persistedOther')
const NullableKey = queryKey<[], string | null>('persistedNullable')
const ReportKey = operationKey<[id: number], [], string>('persistedReport')
const PagesKey = queryKey<[], InfinitePages<number, number>>('persistedPages')
const PostKey = queryKey<[id: number], Post>('persistedPost')
const PostsKey = queryKey<[], Post[]>('persistedPosts')
const PostEntity = entity<Post>('persistedPost')
const post: Post = {
  id: 1,
  title: 'Post'
}
const updated: Post = {
  id: 1,
  title: 'Updated'
}

/**
 * @returns A storage that keeps its entries as JSON and answers on the next tick.
 */
function jsonStorage() {
  const entries = new Map<string, string>()
  const getId = ({ shard, key }: CacheKey | CacheShardKey) => `${shard}:${key}`

  return {
    entries,
    getId,
    read: (key: CacheKey) => JSON.parse(entries.get(getId(key)) ?? 'null') as StorageEntry | null,
    get: vi.fn((key: CacheKey) => Promise.resolve(JSON.parse(entries.get(getId(key)) ?? 'null') as StorageEntry | null)),
    set: vi.fn((key: CacheKey, entry: StorageEntry, _lifetime: number) => {
      entries.set(getId(key), JSON.stringify(entry))

      return Promise.resolve()
    }),
    delete: vi.fn((key: CacheKey | CacheShardKey) => {
      for (const id of entries.keys()) {
        if (key.key === undefined ? id.startsWith(`${key.shard}:`) : id === getId(key)) {
          entries.delete(id)
        }
      }

      return Promise.resolve()
    }),
    clear: vi.fn(() => {
      entries.clear()

      return Promise.resolve()
    })
  }
}

/**
 * @returns A storage whose first search the test answers by hand.
 */
function manualStorage() {
  const storage = jsonStorage()
  let answer: (entry: StorageEntry) => void

  storage.get.mockImplementationOnce(() => new Promise((resolve) => {
    answer = resolve
  }))

  return {
    ...storage,
    answer: (key: CacheKey, data: unknown) => answer([key, data, null, null, null, 0, Date.now()])
  }
}

/**
 * Waits for the storages and the fetchers, which answer at once.
 * @returns A promise of it.
 */
function flush() {
  return vi.advanceTimersByTimeAsync(0)
}

/** Stores an answer the way the page before has left it. */
async function storeItem(storage: Storage, data = 'stored', version?: number | string) {
  const { query } = client(persistence(storage, LIFETIME, version))
  const [$item] = query(ItemKey, [1], () => Promise.resolve(data))
  const off = effect(() => {
    $item()
  })

  await waitTasks($item)
  unmount(off)
}

/**
 * Opens a page that shows an item and dedupes its answers for good.
 * @returns What it has shown and how many requests it has sent.
 */
async function visit(storage: Storage, key = ItemKey, id = 1, fetch = fetchItem) {
  const { query } = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
  const fetcher = vi.fn(fetch)
  const [$item] = query(key, [id], fetcher)
  const seen: unknown[] = []

  // An answer takes time, so it is later than what was done before the page was opened
  vi.advanceTimersByTime(1)

  const off = effect(() => {
    seen.push($item())
  })

  await flush()
  unmount(off)

  return {
    seen,
    requests: fetcher.mock.calls.length
  }
}

describe('query', () => {
  describe('settings', () => {
    describe('persistence', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })

      afterEach(() => {
        vi.useRealTimers()
      })

      it('should be a setting of a client alone', () => {
        expectTypeOf(persistence(null, LIFETIME)).toEqualTypeOf<ClientExtension<QueryClient>>()
        expectTypeOf(persistence(null, LIFETIME)).not.toExtend<ClientSetting<QueryClientContext>>()
      })

      describe('search', () => {
        it('should show the stored answer and ask for nothing while it is deduped', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME))
          const fetcher = vi.fn(fetchItem)
          const [$item, $error, $loading] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect([$item(), $error(), $loading()]).toEqual(['stored', null, false])
          expect(fetcher).not.toHaveBeenCalled()

          off()
        })

        it('should show the stored answer and ask again once its window has passed', async () => {
          const storage = jsonStorage()

          await storeItem(storage)
          vi.advanceTimersByTime(4000)

          const { query } = client(persistence(storage, LIFETIME))
          const [$item, , $loading] = query(ItemKey, [1], fetchItem)
          const seen: unknown[] = []
          const off = effect(() => {
            seen.push([$item(), $loading()])
          })

          await waitTasks($item)

          expect(seen).toEqual([
            [null, false],
            [null, true],
            ['stored', false],
            ['stored', true],
            ['item 1', false]
          ])

          off()
        })

        it('should keep an endless dedupe time', async () => {
          const storage = jsonStorage()
          const { $data, query: firstQuery } = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
          const [$first] = firstQuery(ItemKey, [1], fetchItem)
          const offFirst = effect(() => {
            $first()
          })

          await waitTasks($first)
          offFirst()

          expect($data(ItemKey(1))).toBe('item 1')

          vi.advanceTimersByTime(1_000_000)

          const { query } = client(persistence(storage, LIFETIME))
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect(fetcher).not.toHaveBeenCalled()

          off()
        })

        it('should ask when there is nothing in the storage', async () => {
          const { query } = client(persistence(jsonStorage(), LIFETIME))
          const fetcher = vi.fn(fetchItem)
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          expect($loading()).toBe(true)
          expect(fetcher).not.toHaveBeenCalled()

          await waitTasks($item)

          expect([$item(), $loading()]).toEqual(['item 1', false])
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should look for every key the query shows', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME))
          const $id = signal(2)
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [$id], fetcher)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          $id(1)
          await waitTasks($item)

          expect($item()).toBe('stored')
          expect(fetcher.mock.calls).toEqual([[2, expect.anything()]])

          off()
        })

        it('should look for nothing while a required parameter has no value', () => {
          const storage = jsonStorage()
          const { query } = client(persistence(storage, LIFETIME))
          const [$item] = query(ItemKey, [required(() => undefined)], fetchItem)
          const off = effect(() => {
            $item()
          })

          expect(storage.get).not.toHaveBeenCalled()

          off()
        })

        it('should not look for an answer the server has brought', () => {
          const storage = jsonStorage()
          const { query } = client(
            persistence(storage, LIFETIME),
            hydratable(new StaticHydrator([['@nano_kit/query', [[ItemKey(1), 'from the server', null, 0, null]]]]))
          )
          const [$item] = query(ItemKey, [1], () => new Promise<string>(() => {}))
          const off = effect(() => {
            $item()
          })

          expect($item()).toBe('from the server')
          expect(storage.get).not.toHaveBeenCalled()

          off()
        })

        it('should not look for an answer of null the server has brought', () => {
          const storage = jsonStorage()
          const { query } = client(
            persistence(storage, LIFETIME),
            hydratable(new StaticHydrator([['@nano_kit/query', [[NullableKey(), null, null, Date.now() + 1000, null]]]]))
          )
          const [$item] = query(NullableKey, [], () => Promise.resolve('new'))
          const off = effect(() => {
            $item()
          })

          expect(storage.get).not.toHaveBeenCalled()

          off()
        })

        it('should look for a key once', async () => {
          const storage = jsonStorage()
          const { query } = client(persistence(storage, LIFETIME), disabled(() => true))
          const [$item] = query(ItemKey, [1], fetchItem)
          const observe = () => effect(() => {
            $item()
          })

          unmount(observe())
          await flush()
          unmount(observe())

          expect(storage.get).toHaveBeenCalledTimes(1)
        })

        it('should look for nothing else when the stored answer is asked for again anyway', async () => {
          const storage = jsonStorage()

          await storeItem(storage)
          vi.advanceTimersByTime(4000)
          storage.get.mockClear()

          const { query } = client(persistence(storage, LIFETIME))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect($item()).toBe('item 1')
          expect(storage.get).toHaveBeenCalledTimes(1)

          off()
        })

        it('should show the stored answer while the requests are disabled', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME), disabled(() => true))
          const [$item, , $loading] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect([$item(), $loading()]).toEqual(['stored', false])

          off()
        })

        it('should ask at once without the dedupe and show the stored answer meanwhile', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME), dedupe(false))
          const { requests, fetcher } = manualFetcher()
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          expect(fetcher).toHaveBeenCalledTimes(1)

          await flush()

          expect([$item(), $loading()]).toEqual(['stored', true])

          requests[0].resolve('answer')
          await flush()

          expect([$item(), $loading()]).toEqual(['answer', false])

          off()
        })

        it('should ask for a deduped answer when the query does not dedupe by time', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME))
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [1], fetcher, [dedupe(true, false)])
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect($item()).toBe('item 1')
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should not show stored data that has expired', async () => {
          const storage = jsonStorage()
          const first = client(cacheTime(1000), persistence(storage, LIFETIME))
          const [$first] = first.query(ItemKey, [1], fetchItem)
          const offFirst = effect(() => {
            $first()
          })

          await waitTasks($first)
          offFirst()
          vi.advanceTimersByTime(1000)

          const { query } = client(persistence(storage, LIFETIME), disabled(() => true))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect($item()).toBeNull()

          off()
        })

        it('should not take the place of data written by hand meanwhile', async () => {
          const storage = manualStorage()
          const { query, $data } = client(persistence(storage, LIFETIME))
          const { fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          $data(ItemKey(1), 'written')
          storage.answer(ItemKey(1), 'stored')
          await flush()

          expect($item()).toBe('written')
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should not take the place of an answer of null that has come meanwhile', async () => {
          const storage = manualStorage()
          const { query } = client(persistence(storage, LIFETIME), dedupe(false))
          const [$item] = query(NullableKey, [], () => Promise.resolve(null))
          const off = effect(() => {
            $item()
          })

          await flush()
          storage.answer(NullableKey(), 'stored')
          await flush()

          expect($item()).toBeNull()

          off()
        })

        it('should leave the entry to a request that was sent meanwhile', async () => {
          const storage = manualStorage()
          const { query, revalidate } = client(persistence(storage, LIFETIME))
          const { requests, fetcher } = manualFetcher()
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          revalidate(ItemKey(1))

          expect(fetcher).toHaveBeenCalledTimes(1)

          storage.answer(ItemKey(1), 'stored')
          await flush()

          expect([$item(), $loading()]).toEqual(['stored', true])

          requests[0].resolve('answer')
          await flush()

          expect([$item(), $loading()]).toEqual(['answer', false])
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should keep a key stale when it was marked so meanwhile', async () => {
          const storage = manualStorage()
          const { query, revalidate } = client(persistence(storage, LIFETIME))
          const fetcher = vi.fn(fetchItem)
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const observe = () => effect(() => {
            $item()
          })

          unmount(observe())
          revalidate(ItemKey(1))
          storage.answer(ItemKey(1), 'stored')
          await flush()

          expect([$item(), $loading()]).toEqual(['stored', false])

          const off = observe()

          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should ask when the codec cannot decode the stored data', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME), codec({
            encode: (data: string) => data,
            decode: (): string => {
              throw new Error('old format')
            }
          }))
          const [$item, , $loading] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect([$item(), $loading()]).toEqual(['item 1', false])

          off()
        })

        it('should ask when the storage fails', async () => {
          const fail = () => Promise.reject(new Error('no storage'))
          const { query, revalidate, invalidate } = client(persistence({
            get: fail,
            set: fail,
            delete: fail,
            clear: fail
          }, LIFETIME))
          const unhandled = vi.fn()
          const [$item] = query(ItemKey, [1], fetchItem)

          process.on('unhandledRejection', unhandled)

          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect($item()).toBe('item 1')

          off()
          revalidate(ItemKey(1))
          invalidate(ItemKey(1))
          vi.useRealTimers()
          await new Promise(resolve => setTimeout(resolve))
          process.off('unhandledRejection', unhandled)

          expect(unhandled).not.toHaveBeenCalled()
        })

        it('should do nothing without a storage', async () => {
          const { query, invalidate } = client(persistence(null, LIFETIME))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect($item()).toBe('item 1')

          off()
          invalidate(ItemKey(1))

          expect($item()).toBeNull()
        })

        it('should show the stored pages of an infinite query and ask for all of them again', async () => {
          const storage = jsonStorage()
          const fetchPage = vi.fn((cursor = 1) => Promise.resolve(cursor))
          const first = client(infinites(), persistence(storage, LIFETIME))
          const [fetchNext, $first] = first.infinite(PagesKey, [], page => page + 1, fetchPage)
          const offFirst = effect(() => {
            $first()
          })

          await waitTasks($first)
          await fetchNext()
          offFirst()
          fetchPage.mockClear()
          vi.advanceTimersByTime(4000)

          const { infinite } = client(infinites(), persistence(storage, LIFETIME))
          const [, $pages] = infinite(PagesKey, [], page => page + 1, fetchPage)
          const seen: unknown[] = []
          const off = effect(() => {
            seen.push($pages()?.pages)
          })

          await waitTasks($pages)

          expect(seen).toEqual([undefined, [1, 2], [1, 2]])
          expect(fetchPage).toHaveBeenCalledTimes(2)

          off()
        })
      })

      it('should keep the settings of the queries that come before it', async () => {
        const $visible = signal(false)
        const { query } = client(revalidateOn($visible), persistence(jsonStorage(), LIFETIME))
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

      describe('storing', () => {
        it('should store an answer for the lifetime', async () => {
          const storage = jsonStorage()

          await storeItem(storage, 'answer')

          expect(storage.read(ItemKey(1))?.[1]).toBe('answer')
          expect(storage.set).toHaveBeenCalledWith(ItemKey(1), expect.anything(), LIFETIME)
        })

        it('should encode the data', async () => {
          const storage = jsonStorage()
          const { $data } = client(persistence(storage, LIFETIME), codec({
            encode: (data: string) => [data],
            decode: ([data]: [string]) => data
          }))

          $data(ItemKey(1), 'written')

          expect(storage.read(ItemKey(1))?.[1]).toEqual(['written'])

          const { query } = client(persistence(storage, LIFETIME), codec({
            encode: (data: string) => [data],
            decode: ([data]: [string]) => data
          }), disabled(() => true))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect($item()).toBe('written')

          off()
        })

        it('should store data written by hand', () => {
          const storage = jsonStorage()
          const { $data } = client(persistence(storage, LIFETIME))
          const revert = $data(ItemKey(1), 'written')

          expect(storage.read(ItemKey(1))?.[1]).toBe('written')

          $data(ItemKey(2), 'two')
          $data(ItemKey, item => `${item}!`)

          expect(storage.read(ItemKey(1))?.[1]).toBe('written!')
          expect(storage.read(ItemKey(2))?.[1]).toBe('two!')

          revert()

          expect(storage.read(ItemKey(1))?.[1]).toBeNull()
        })

        it('should not make an effect that writes data depend on it', () => {
          const { $data } = client(persistence(jsonStorage(), LIFETIME))
          const write = vi.fn(() => {
            $data(ItemKey(1), 'from the effect')
          })
          const off = effect(write)

          $data(ItemKey(1), 'by hand')

          expect(write).toHaveBeenCalledTimes(1)
          expect($data(ItemKey(1))).toBe('by hand')

          off()
        })

        it('should store `null` written over data that has come from the storage', async () => {
          const storage = jsonStorage()

          client(persistence(storage, LIFETIME)).$data(ItemKey(1), 'written')

          const { query, $data } = client(persistence(storage, LIFETIME), disabled(() => true))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()
          $data(ItemKey(1), null)

          expect(storage.read(ItemKey(1))?.[1]).toBeNull()

          off()
        })

        it('should store an answer that there is no data', async () => {
          const storage = jsonStorage()
          const { query } = client(persistence(storage, LIFETIME))
          const [$item] = query(NullableKey, [], () => Promise.resolve(null))
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect(storage.read(NullableKey())?.[1]).toBeNull()

          off()
        })

        const update = (item: string | null) => item && `${item}!`

        describe('an update of a key that is not loaded', () => {
          it('should keep the stored data', async () => {
            const storage = jsonStorage()

            await storeItem(storage)
            client(persistence(storage, LIFETIME)).$data(ItemKey(1), update)
            await flush()

            expect(storage.read(ItemKey(1))?.[1]).toBe('stored')
          })

          it('should keep the stored data when the server could not load the key', async () => {
            const storage = jsonStorage()

            await storeItem(storage)

            const { query, $data } = client(
              hydratable(new StaticHydrator([['@nano_kit/query', [[ItemKey(1), null, 'failed', 0, null]]]])),
              persistence(storage, LIFETIME),
              dedupe(false)
            )
            const [$item] = query(ItemKey, [1], manualFetcher().fetcher)
            const off = effect(() => {
              $item()
            })

            $data(ItemKey(1), update)
            await flush()

            expect(storage.read(ItemKey(1))?.[1]).toBe('stored')

            off()
          })

          it('should keep the stored data while the error of the server is shown', async () => {
            const storage = jsonStorage()

            await storeItem(storage)

            const { $data } = client(
              hydratable(new StaticHydrator([['@nano_kit/query', [[ItemKey(1), null, 'failed', 0, null]]]])),
              persistence(storage, LIFETIME)
            )

            $data(ItemKey(1), update)

            expect(storage.read(ItemKey(1))?.[1]).toBe('stored')
          })

          it('should make the stored data asked for as soon as it is shown', async () => {
            const storage = jsonStorage()

            await storeItem(storage)

            const { query, $data } = client(persistence(storage, LIFETIME))
            const { fetcher } = manualFetcher()
            const [$item] = query(ItemKey, [1], fetcher)

            $data(ItemKey(1), update)

            const off = effect(() => {
              $item()
            })

            await flush()

            expect($item()).toBe('stored')
            expect(fetcher).toHaveBeenCalledTimes(1)

            off()
          })

          it.for([
            ['the stored data', 5],
            ['what was revalidated', 15]
          ] as const)('should make it asked for when the query is already looking for %s', async ([, time]) => {
            const storage = jsonStorage()

            await storeItem(storage)
            // Finds in 10 ms what was stored at the time of the call
            storage.get.mockImplementation((key) => {
              const entry = storage.read(key)

              return new Promise((resolve) => {
                setTimeout(() => resolve(entry), 10)
              })
            })

            const { query, $data } = client(persistence(storage, LIFETIME))
            const { fetcher } = manualFetcher()
            const [$item] = query(ItemKey, [1], fetcher)
            const off = effect(() => {
              $item()
            })

            await vi.advanceTimersByTimeAsync(time)
            $data(ItemKey(1), update)
            await vi.advanceTimersByTimeAsync(20 - time)

            expect($item()).toBe('stored')
            expect(fetcher).toHaveBeenCalledTimes(1)

            off()
          })

          it('should make it asked for on the next page as well, even when it was deduped for good', async () => {
            const storage = jsonStorage()
            const first = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
            const [$first] = first.query(ItemKey, [1], () => Promise.resolve('stored'))
            const offFirst = effect(() => {
              $first()
            })

            await waitTasks($first)
            unmount(offFirst)
            client(persistence(storage, LIFETIME)).$data(ItemKey(1), update)
            await flush()

            const { query } = client(persistence(storage, LIFETIME))
            const { fetcher } = manualFetcher()
            const [$item] = query(ItemKey, [1], fetcher)
            const off = effect(() => {
              $item()
            })

            await flush()

            expect($item()).toBe('stored')
            expect(fetcher).toHaveBeenCalledTimes(1)

            off()
          })

          it('should leave an answer that is stored after it deduped', async () => {
            const storage = jsonStorage()

            await storeItem(storage)
            client(persistence(storage, LIFETIME)).$data(ItemKey(1), update)
            vi.advanceTimersByTime(4000)
            await storeItem(storage, 'newer')

            const { query } = client(persistence(storage, LIFETIME))
            const { fetcher } = manualFetcher()
            const [$item] = query(ItemKey, [1], fetcher)
            const off = effect(() => {
              $item()
            })

            await flush()

            expect($item()).toBe('newer')
            expect(fetcher).not.toHaveBeenCalled()

            off()
          })
        })

        describe('an update of a whole shard', () => {
          it('should make the stored data of a key that is not loaded asked for as soon as it is shown', async () => {
            const storage = jsonStorage()

            await storeItem(storage)

            const { query, $data } = client(persistence(storage, LIFETIME))
            const { fetcher } = manualFetcher()
            const [$item] = query(ItemKey, [1], fetcher)

            $data(ItemKey, update)

            const off = effect(() => {
              $item()
            })

            await flush()

            expect($item()).toBe('stored')
            expect(fetcher).toHaveBeenCalledTimes(1)

            off()
          })

          it('should make the next page ask for it as well', async () => {
            const storage = jsonStorage()

            await visit(storage)
            client(persistence(storage, LIFETIME)).$data(ItemKey, update)

            expect(await visit(storage)).toEqual({
              seen: [null, 'item 1'],
              requests: 1
            })
          })

          it('should leave the data of a loaded key deduped', async () => {
            const storage = jsonStorage()
            const { query, $data } = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
            const [$item] = query(ItemKey, [1], fetchItem)
            const off = effect(() => {
              $item()
            })

            await waitTasks($item)
            $data(ItemKey, update)
            unmount(off)

            expect(await visit(storage)).toEqual({
              seen: [null, 'item 1!'],
              requests: 0
            })
          })

          it('should give the function that undoes it', () => {
            const { $data } = client(persistence(jsonStorage(), LIFETIME))

            $data(ItemKey(1), 'written')

            const revert = $data(ItemKey, update, (current, prev) => `${current} ${prev}`)

            revert()

            expect($data(ItemKey(1))).toBe('written! written')
          })
        })

        it('should store nothing when data is read', () => {
          const storage = jsonStorage()
          const { $data } = client(persistence(storage, LIFETIME))

          $data(ItemKey(1))

          expect(storage.set).not.toHaveBeenCalled()
        })

        it('should keep the stored answer when the next request fails', async () => {
          const storage = jsonStorage()

          await storeItem(storage)
          vi.advanceTimersByTime(4000)
          storage.set.mockClear()

          const { query } = client(persistence(storage, LIFETIME))
          const [$item, $error] = query(ItemKey, [1], () => Promise.reject(new Error('offline')))
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)

          expect([$item(), $error()]).toEqual(['stored', 'offline'])
          expect(storage.set).not.toHaveBeenCalled()

          off()
        })

        describe('after a failed request', () => {
          /**
           * Opens a page that shows the stored item, but has no network to ask for it again.
           * @returns The client of the page.
           */
          async function openOffline(storage: Storage) {
            await storeItem(storage)
            vi.advanceTimersByTime(4000)

            const self = client(persistence(storage, LIFETIME))
            const [$item] = self.query(ItemKey, [1], () => Promise.reject(new Error('offline')))

            effect(() => {
              $item()
            })
            await waitTasks($item)

            return self
          }

          it('should store data written by hand', async () => {
            const storage = jsonStorage()
            const { $data, $error } = await openOffline(storage)

            $data(ItemKey(1), update)

            expect([$data(ItemKey(1)), $error(ItemKey(1))]).toEqual(['stored!', 'offline'])
            expect(storage.read(ItemKey(1))?.[1]).toBe('stored!')
          })

          it('should not bring its error to the next page', async () => {
            const storage = jsonStorage()
            const { $data } = await openOffline(storage)

            $data(ItemKey(1), update)

            const { query } = client(persistence(storage, LIFETIME), disabled(() => true))
            const [$item, $error] = query(ItemKey, [1], fetchItem)
            const off = effect(() => {
              $item()
            })

            await flush()

            expect([$item(), $error()]).toEqual(['stored!', null])

            off()
          })
        })

        it('should not store the answer of a mutation', async () => {
          const storage = jsonStorage()
          const { mutation } = client(mutations(), persistence(storage, LIFETIME))
          const [mutate] = mutation(fetchItem)

          await mutate(1)

          expect(storage.set).not.toHaveBeenCalled()
        })

        it.for([
          ['before', (storage: Storage) => [persistence(storage, LIFETIME), cacheTime(1000)] as const],
          ['after', (storage: Storage) => [cacheTime(1000), persistence(storage, LIFETIME)] as const]
        ] as const)('should keep what the cache evicts when it is set %s the cache time', async ([, getSettings]) => {
          const storage = jsonStorage()
          const { query, $data } = client(...getSettings(storage))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          unmount(off)
          vi.advanceTimersByTime(1000)
          $data(ItemKey(2), 'two')

          expect($data(ItemKey(1))).toBeNull()
          expect(storage.read(ItemKey(1))?.[1]).toBe('item 1')
          expect(storage.read(ItemKey(2))?.[1]).toBe('two')
        })
      })

      describe('invalidate', () => {
        it('should delete a key from the storage and ask for it at once', async () => {
          const storage = jsonStorage()
          const { query, invalidate } = client(persistence(storage, LIFETIME))
          const { requests, fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await flush()
          requests[0].resolve('one')
          await flush()
          invalidate(ItemKey(1))

          expect(storage.read(ItemKey(1))).toBeNull()
          expect($item()).toBeNull()
          expect(fetcher).toHaveBeenCalledTimes(2)

          requests[1].resolve('two')
          await flush()

          expect(storage.read(ItemKey(1))?.[1]).toBe('two')

          off()
        })

        it('should delete a whole shard from the storage', () => {
          const storage = jsonStorage()
          const { $data, invalidate } = client(persistence(storage, LIFETIME))

          $data(ItemKey(1), 'one')
          $data(ItemKey(2), 'two')
          invalidate(ItemKey)

          expect(storage.entries.size).toBe(0)
        })

        it('should not bring back what was deleted', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query, invalidate } = client(persistence(storage, LIFETIME), disabled(() => true))

          invalidate(ItemKey(1))

          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect($item()).toBeNull()

          off()
        })

        it('should not store an answer that comes after it', async () => {
          const storage = jsonStorage()
          const { query, invalidate } = client(persistence(storage, LIFETIME))
          const { requests, fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await flush()
          unmount(off)
          invalidate(ItemKey(1))
          requests[0].resolve('late')
          await flush()

          expect(storage.entries.size).toBe(0)
        })

        it('should ask once for a key it was still looking for', async () => {
          const storage = manualStorage()
          const { query, invalidate } = client(persistence(storage, LIFETIME))
          const { fetcher } = manualFetcher()
          const [$item, , $loading] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          invalidate(ItemKey(1))
          storage.answer(ItemKey(1), 'stored')
          await flush()

          expect([$item(), $loading()]).toEqual([null, true])
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })
      })

      describe('revalidate', () => {
        it('should make the stored data asked for as soon as it is shown', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query, revalidate } = client(persistence(storage, LIFETIME))
          const { fetcher } = manualFetcher()
          const [$item] = query(ItemKey, [1], fetcher)

          revalidate(ItemKey(1))

          const off = effect(() => {
            $item()
          })

          await flush()

          expect($item()).toBe('stored')
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should make the next page ask for it as well', async () => {
          const storage = jsonStorage()

          await visit(storage)

          expect(await visit(storage)).toEqual({
            seen: [null, 'item 1'],
            requests: 0
          })

          client(persistence(storage, LIFETIME)).revalidate(ItemKey(1))

          expect(await visit(storage, ItemKey, 1, () => Promise.resolve('new'))).toEqual({
            seen: [null, 'item 1', 'new'],
            requests: 1
          })
        })

        it('should make the next page ask for a key that is loaded but not on screen', async () => {
          const storage = jsonStorage()
          const { query, revalidate } = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          unmount(off)
          revalidate(ItemKey(1))

          expect(await visit(storage)).toEqual({
            seen: [null, 'item 1'],
            requests: 1
          })
        })

        it('should reach one key alone', async () => {
          const storage = jsonStorage()

          await visit(storage)
          await visit(storage, ItemKey, 2)
          client(persistence(storage, LIFETIME)).revalidate(ItemKey(1))

          expect((await visit(storage)).requests).toBe(1)
          expect((await visit(storage, ItemKey, 2)).requests).toBe(0)
        })

        it('should reach every key of one shard alone', async () => {
          const storage = jsonStorage()

          await visit(storage)
          await visit(storage, ItemKey, 2)
          await visit(storage, OtherKey)
          client(persistence(storage, LIFETIME)).revalidate(ItemKey)

          expect((await visit(storage)).requests).toBe(1)
          expect((await visit(storage, ItemKey, 2)).requests).toBe(1)
          expect((await visit(storage, OtherKey)).requests).toBe(0)
        })

        it.for([
          ['a key', ItemKey(1)],
          ['a shard', ItemKey]
        ] as const)('should leave an answer that is stored after it deduped when it was called with %s', async ([, key]) => {
          const storage = jsonStorage()

          await visit(storage)
          client(persistence(storage, LIFETIME)).revalidate(key)
          await visit(storage)

          expect((await visit(storage)).requests).toBe(0)
        })

        it('should make every page ask until an answer comes', async () => {
          const storage = jsonStorage()
          const fail = () => Promise.reject(new Error('offline'))

          await visit(storage)
          client(persistence(storage, LIFETIME)).revalidate(ItemKey(1))

          expect(await visit(storage, ItemKey, 1, fail)).toEqual({
            seen: [null, 'item 1'],
            requests: 1
          })
          expect(await visit(storage, ItemKey, 1, fail)).toEqual({
            seen: [null, 'item 1'],
            requests: 1
          })
        })

        it('should reach an answer that was stored in the same millisecond', async () => {
          const storage = jsonStorage()
          const { query, revalidate } = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            $item()
          })

          await waitTasks($item)
          off()
          revalidate(ItemKey(1))

          expect((await visit(storage)).requests).toBe(1)
        })

        it('should reach an answer that an earlier version of the package stored without its time', async () => {
          const storage = jsonStorage()

          await storage.set(ItemKey(1), [ItemKey(1), 'stored', null, null, null, 0], LIFETIME)

          expect(await visit(storage)).toEqual({
            seen: [null, 'stored'],
            requests: 0
          })

          client(persistence(storage, LIFETIME)).revalidate(ItemKey(1))

          expect(await visit(storage)).toEqual({
            seen: [null, 'stored', 'item 1'],
            requests: 1
          })
        })

        it('should leave nothing in the storage once the shard is invalidated', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { revalidate, invalidate } = client(persistence(storage, LIFETIME))

          revalidate(ItemKey(1))
          revalidate(ItemKey)
          invalidate(ItemKey)

          expect(storage.entries.size).toBe(0)
        })
      })

      describe('clear', () => {
        it('should empty the storage, the keys this page has no builders for among the rest', async () => {
          const storage = jsonStorage()

          await storeItem(storage)
          storage.entries.set('unloaded:[1]', '[]')

          const { clear } = client(persistence(storage, LIFETIME))

          await clear()

          expect(storage.entries.size).toBe(0)
        })

        it('should not bring back what was deleted', async () => {
          const storage = jsonStorage()
          // With nothing to ask, the query on screen looks in the storage again as soon as its data is gone
          const { query, $data, clear } = client(persistence(storage, LIFETIME), disabled(() => true))
          const [$item] = query(ItemKey, [1], fetchItem)

          $data(ItemKey(1), 'written')

          const off = effect(() => {
            $item()
          })

          expect($item()).toBe('written')

          await clear()
          await flush()

          expect($item()).toBeNull()

          off()
        })

        it('should not store an answer that comes after it, nor its entities', async () => {
          const storage = jsonStorage()
          const { query, clear } = client(persistence(storage, LIFETIME))
          let resolve!: (post: Post) => void
          const [$post] = query(PostKey, [1], () => new Promise<Post>((fn) => {
            resolve = fn
          }), [entities(PostEntity)])
          const off = effect(() => {
            $post()
          })

          await flush()
          unmount(off)
          await clear()
          resolve(post)
          await flush()

          expect(storage.entries.size).toBe(0)
        })

        it('should reject when the storage could not be emptied, with the cache empty all the same', async () => {
          const storage = jsonStorage()
          const { $data, clear } = client(persistence(storage, LIFETIME))

          storage.clear.mockRejectedValue(new Error('no storage'))
          $data(ItemKey(1), 'one')

          await expect(clear()).rejects.toThrow('no storage')
          expect($data(ItemKey(1))).toBeNull()
        })
      })

      describe('with a version', () => {
        it('should show the answer stored under the same version', async () => {
          const storage = jsonStorage()

          await storeItem(storage, 'stored', 'v2')

          const { query } = client(persistence(storage, LIFETIME, 'v2'))
          const fetcher = vi.fn(fetchItem)
          const [$item] = query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await flush()

          expect($item()).toBe('stored')
          expect(fetcher).not.toHaveBeenCalled()

          off()
        })

        it('should never show the answer stored under another version and ask at once', async () => {
          const storage = jsonStorage()

          await storeItem(storage)

          const { query } = client(persistence(storage, LIFETIME, 1))
          const seen: unknown[] = []
          const [$item] = query(ItemKey, [1], fetchItem)
          const off = effect(() => {
            seen.push($item())
          })

          await flush()

          expect(seen).toEqual([null, 'item 1'])

          off()
        })

        it('should store the new answer in place of the one of another version', async () => {
          const storage = jsonStorage()

          await storeItem(storage)
          await storeItem(storage, 'new format', 1)

          expect(storage.entries.size).toBe(1)
          expect(storage.read(ItemKey(1))?.[1]).toBe('new format')
        })
      })

      describe('with an operation', () => {
        it('should show the stored answer of the last call', async () => {
          const storage = jsonStorage()
          const first = client(operations(), persistence(storage, LIFETIME))
          const [execute] = first.operation(ReportKey, [1], () => Promise.resolve('report'))

          await execute()

          const { operation } = client(operations(), persistence(storage, LIFETIME))
          const fetcher = vi.fn(() => Promise.resolve('new report'))
          const [, $report, , $loading] = operation(ReportKey, [1], fetcher)
          const off = effect(() => {
            $report()
          })

          expect($loading()).toBe(false)

          await flush()

          expect([$report(), $loading()]).toEqual(['report', false])
          expect(fetcher).not.toHaveBeenCalled()

          off()
        })

        it('should send a call without waiting for the storage', async () => {
          const storage = manualStorage()
          const { operation } = client(operations(), persistence(storage, LIFETIME))
          const [execute, $report] = operation(ReportKey, [1], () => Promise.resolve('new report'))
          const off = effect(() => {
            $report()
          })

          expect(await execute()).toEqual(['new report', undefined])

          storage.answer(ReportKey(1), 'report')
          await flush()

          expect($report()).toBe('new report')

          off()
        })
      })

      describe('with entities', () => {
        it('should show the stored updates of the entities of a stored answer', async () => {
          const storage = jsonStorage()
          const settings = [entities<Post[]>((capture, posts) => posts.map(capture(PostEntity)))]
          const first = client(persistence(storage, LIFETIME))
          const [$first] = first.query(PostsKey, [], () => Promise.resolve([post]), settings)
          const offFirst = effect(() => {
            $first()
          })

          await waitTasks($first)
          first.$data(PostEntity(1), updated)
          offFirst()

          const { query } = client(persistence(storage, LIFETIME))
          const [$posts] = query(PostsKey, [], () => Promise.resolve([post]), settings)
          const off = effect(() => {
            $posts()
          })

          await flush()

          expect($posts()).toEqual([updated])

          off()
        })

        it('should store the entities of an answer', async () => {
          const storage = jsonStorage()
          const { query } = client(persistence(storage, LIFETIME))
          const [$post] = query(PostKey, [1], () => Promise.resolve(post), [entities(PostEntity)])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)

          expect(storage.read(PostEntity(1))?.[1]).toEqual(post)

          off()
        })

        it('should show the stored entity that the parameters name', async () => {
          const storage = jsonStorage()

          client(persistence(storage, LIFETIME)).$data(PostEntity(1), post)

          const { query } = client(persistence(storage, LIFETIME))
          const [$post] = query(PostKey, [1], () => new Promise<Post>(() => {}), [entities(PostEntity, ([id]) => id)])
          const off = effect(() => {
            $post()
          })

          await flush()

          expect($post()).toEqual(post)

          off()
        })

        it('should look for an entity once', async () => {
          const storage = jsonStorage()
          const { query, $data } = client(persistence(storage, LIFETIME))
          const [$posts] = query(PostsKey, [], () => Promise.resolve([post]), [
            entities((capture, posts) => posts.map(capture(PostEntity)))
          ])

          $data(PostsKey(), [post])
          $posts()
          await flush()
          $data(PostsKey(), [post, post])
          $posts()
          await flush()

          expect(storage.get).toHaveBeenCalledTimes(1)
          expect(storage.get).toHaveBeenCalledWith(PostEntity(1))
        })
      })
    })
  })
})
