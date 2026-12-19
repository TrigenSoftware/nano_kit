import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest'
import {
  type AnyAccessor,
  ActiveHydrator,
  Hydratables$,
  Hydrator$,
  InjectionContext,
  StaticHydrator,
  effect,
  provide,
  run,
  waitTasks
} from '@nano_kit/store'
import {
  cacheTime,
  client,
  dedupeTime,
  entities,
  entity,
  hydratable,
  keys,
  queryKey
} from '../index.js'
import {
  cacheKeys,
  fetchItem,
  manualFetcher
} from '../client.mock.js'

interface Post {
  id: number
  title: string
}

const ID = '@nano_kit/query'
const ItemKey = queryKey<[id: number], string>('hydratableItem')
const PostKey = queryKey<[id: number], Post | null>('hydratablePost')
const PostEntity = entity<Post>('hydratablePost')
const post: Post = {
  id: 1,
  title: 'Post'
}

/**
 * @returns The state of the server as the page brings it: through JSON.
 */
function dehydrate(hydratables: Map<string, AnyAccessor>) {
  return JSON.parse(JSON.stringify([[ID, hydratables.get(ID)!()]])) as [string, unknown][]
}

describe('query', () => {
  describe('settings', () => {
    describe('hydratable', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })

      afterEach(() => {
        vi.useRealTimers()
      })

      it('should show in the browser what the server has loaded and ask for nothing', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const [$item] = server.query(ItemKey, [1], fetchItem)

        effect(() => {
          $item()
        })
        await waitTasks($item)

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const fetcher = vi.fn(fetchItem)
        const [$hydrated, $error, $loading] = browser.query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $hydrated()
        })

        expect([$hydrated(), $error(), $loading()]).toEqual(['item 1', null, false])
        expect(fetcher).not.toHaveBeenCalled()

        off()
      })

      it('should take the hydrator and the map of hydratables from the injection context', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = run(
          new InjectionContext([provide(Hydratables$, hydratables)]),
          () => client(hydratable())
        )
        const [$item] = server.query(ItemKey, [1], fetchItem)

        effect(() => {
          $item()
        })
        await waitTasks($item)

        const browser = run(
          new InjectionContext([provide(Hydrator$, new StaticHydrator(dehydrate(hydratables)))]),
          () => client(hydratable())
        )

        expect(browser.$data(ItemKey(1))).toBe('item 1')
      })

      it('should do nothing without a hydrator and a map', () => {
        const { $data } = run(new InjectionContext(), () => client(hydratable()))

        $data(ItemKey(1), 'written')

        expect($data(ItemKey(1))).toBe('written')
      })

      it('should not register the cache when the map is null', () => {
        const hydratables = new Map<string, AnyAccessor>()

        run(
          new InjectionContext([provide(Hydratables$, hydratables)]),
          () => client(hydratable(null, null))
        )

        expect(hydratables.size).toBe(0)
      })

      it('should not register the cache that it fills', () => {
        const hydratables = new Map<string, AnyAccessor>()

        client(hydratable(new StaticHydrator([[ID, []]]), hydratables))

        expect(hydratables.size).toBe(0)
      })

      it('should ask in the browser for a key the server was still loading', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const [$item] = server.query(ItemKey, [1], manualFetcher().fetcher)

        effect(() => {
          $item()
        })

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const [$hydrated] = browser.query(ItemKey, [1], fetchItem)
        const off = effect(() => {
          $hydrated()
        })

        await waitTasks($hydrated)

        expect($hydrated()).toBe('item 1')

        off()
      })

      it('should show the data of a key the server was asking again and ask for it too', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const { requests, fetcher } = manualFetcher()
        const [$item] = server.query(ItemKey, [1], fetcher)

        effect(() => {
          $item()
        })
        requests[0].resolve('loaded')
        await waitTasks($item)
        server.revalidate(ItemKey(1))

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const browserFetcher = vi.fn(fetchItem)
        const [$hydrated] = browser.query(ItemKey, [1], browserFetcher)
        const off = effect(() => {
          $hydrated()
        })

        expect($hydrated()).toBe('loaded')
        expect(browserFetcher).toHaveBeenCalledTimes(1)

        off()
      })

      it('should show data written by hand on the server and ask for it', () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))

        server.$data(ItemKey(1), 'written')

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const fetcher = vi.fn(fetchItem)
        const [$hydrated] = browser.query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $hydrated()
        })

        expect($hydrated()).toBe('written')
        expect(fetcher).toHaveBeenCalledTimes(1)

        off()
      })

      it('should not ask again for an answer of null', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const [$post] = server.query(PostKey, [1], () => Promise.resolve(null))

        effect(() => {
          $post()
        })
        await waitTasks($post)

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const fetcher = vi.fn(() => Promise.resolve(post))
        const [$hydrated] = browser.query(PostKey, [1], fetcher)
        const off = effect(() => {
          $hydrated()
        })

        expect($hydrated()).toBeNull()
        expect(fetcher).not.toHaveBeenCalled()

        off()
      })

      it('should keep an error of the server for the dedupe time of the browser', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const [$item] = server.query(ItemKey, [1], () => Promise.reject(new Error('failed')))

        effect(() => {
          $item()
        })
        await waitTasks($item)

        const dehydrated = dehydrate(hydratables)

        // The page was on its way longer than that
        vi.advanceTimersByTime(60_000)

        const browser = client(dedupeTime(1000), hydratable(new StaticHydrator(dehydrated)))
        const fetcher = vi.fn(fetchItem)
        const [$hydrated, $error] = browser.query(ItemKey, [1], fetcher)
        const observe = () => effect(() => {
          $hydrated()
        })

        observe()()

        expect($error()).toBe('failed')
        expect(fetcher).not.toHaveBeenCalled()

        vi.advanceTimersByTime(1000)
        observe()()

        expect(fetcher).toHaveBeenCalledTimes(1)
      })

      it('should keep an endless dedupe time', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(dedupeTime(Infinity), hydratable(null, hydratables))
        const [$item] = server.query(ItemKey, [1], fetchItem)

        effect(() => {
          $item()
        })
        await waitTasks($item)

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const fetcher = vi.fn(fetchItem)
        const [$hydrated] = browser.query(ItemKey, [1], fetcher)

        vi.advanceTimersByTime(1_000_000_000)
        effect(() => {
          $hydrated()
        })()

        expect(fetcher).not.toHaveBeenCalled()
      })

      it('should keep the data of a client without a cache time when it is asked again', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const [$item] = server.query(ItemKey, [1], fetchItem)

        effect(() => {
          $item()
        })
        await waitTasks($item)

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const [$hydrated, , $loading] = browser.query(ItemKey, [1], fetchItem)

        vi.advanceTimersByTime(1_000_000_000)

        const off = effect(() => {
          $hydrated()
        })

        expect([$hydrated(), $loading()]).toEqual(['item 1', true])

        off()
      })

      it('should keep the time the data expires at', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(cacheTime(10_000), hydratable(null, hydratables))
        const [$item] = server.query(ItemKey, [1], fetchItem)

        effect(() => {
          $item()
        })
        await waitTasks($item)

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const [$hydrated, , $loading] = browser.query(ItemKey, [1], fetchItem)

        vi.advanceTimersByTime(10_000)

        const off = effect(() => {
          $hydrated()
        })

        expect([$hydrated(), $loading()]).toEqual([null, true])

        off()
      })

      it('should keep the parameters of the keys', () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))

        server.$data(ItemKey(1), 'one')
        server.$data(ItemKey(2), 'two')

        const browser = client(keys(), hydratable(new StaticHydrator(dehydrate(hydratables))))
        const params: unknown[] = []

        browser.eachKey(ItemKey, key => params.push(key.params))

        expect(params).toEqual([[1], [2]])
      })

      it('should bring the entities along with the queries', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(hydratable(null, hydratables))
        const [$post] = server.query(PostKey, [1], () => Promise.resolve(post), [entities(PostEntity)])

        effect(() => {
          $post()
        })
        await waitTasks($post)

        const updated = {
          id: 1,
          title: 'Updated'
        }

        server.$data(PostEntity(1), updated)

        const browser = client(hydratable(new StaticHydrator(dehydrate(hydratables))))
        const [$hydrated] = browser.query(PostKey, [1], () => Promise.resolve(post), [entities(PostEntity)])

        expect($hydrated()).toEqual(updated)
        expect(browser.$data(PostEntity(1))).toEqual(updated)
      })

      it('should leave out the entries with nothing in them', () => {
        const hydratables = new Map<string, AnyAccessor>()
        const { $data, $error } = client(hydratable(null, hydratables))

        $data(ItemKey(1))
        $data(ItemKey(2), '')
        $error(ItemKey(3), '')

        const browser = cacheKeys()

        client(browser[0], hydratable(new StaticHydrator(dehydrate(hydratables))))

        expect(browser[1](ItemKey)).toEqual(['[2]', '[3]'])
      })

      describe('with a hydrator that is pushed to', () => {
        it('should show the data pushed to a query on screen', () => {
          const hydratables = new Map<string, AnyAccessor>()
          const server = client(hydratable(null, hydratables))
          const hydrator = new ActiveHydrator()
          const browser = client(hydratable(hydrator))
          const { fetcher } = manualFetcher()
          const [$item] = browser.query(ItemKey, [1], fetcher)
          const seen: unknown[] = []
          const off = effect(() => {
            seen.push($item())
          })

          server.$data(ItemKey(1), 'pushed')
          hydrator.push(dehydrate(hydratables))

          expect(seen).toEqual([null, 'pushed'])

          off()
        })

        it('should show the error pushed to a query on screen', () => {
          const hydratables = new Map<string, AnyAccessor>()
          const server = client(hydratable(null, hydratables))
          const hydrator = new ActiveHydrator()
          const { $error } = client(hydratable(hydrator))
          const seen: unknown[] = []
          const off = effect(() => {
            seen.push($error(ItemKey(1)))
          })

          server.$error(ItemKey(1), 'failed')
          hydrator.push(dehydrate(hydratables))

          expect(seen).toEqual([null, 'failed'])

          off()
        })

        it('should keep the data of the browser for a key the server has only read', () => {
          const hydratables = new Map<string, AnyAccessor>()
          const server = client(hydratable(null, hydratables))
          const hydrator = new ActiveHydrator()
          const browser = client(hydratable(hydrator))

          browser.$data(ItemKey(1), 'browser')
          server.$data(ItemKey(1))
          hydrator.push(dehydrate(hydratables))

          expect(browser.$data(ItemKey(1))).toBe('browser')
        })
      })
    })
  })
})
