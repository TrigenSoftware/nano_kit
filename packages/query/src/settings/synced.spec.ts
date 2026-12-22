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
  type WritableSignal,
  effect,
  external,
  mountable,
  onStart,
  signal
} from '@nano_kit/store'
import {
  type CacheChange,
  type ClientExtension,
  type InfinitePages,
  type PackedEntry,
  type QueryClient,
  type Storage,
  client,
  codec,
  dedupeTime,
  entities,
  entity,
  infinites,
  mutations,
  onSuccess,
  persistence,
  queryKey,
  synced
} from '../index.js'
import {
  cacheKeys,
  manualFetcher
} from '../client.mock.js'

interface Post {
  id: number
  title: string
}

const ItemKey = queryKey<[id: number], string>('syncedItem')
const PagesKey = queryKey<[], InfinitePages<number, number>>('syncedPages')
const PostsKey = queryKey<[], Post[]>('syncedPosts')
const PostEntity = entity<Post>('syncedPost')
const post: Post = {
  id: 1,
  title: 'Post'
}

/**
 * @param copy - What the channel does to a message on its way.
 * @returns The function that connects one more client to the channel, and the messages sent to it.
 */
function createChannel(copy: (changes: CacheChange[]) => CacheChange[] = structuredClone) {
  const messages: CacheChange[][] = []
  const signals: WritableSignal<CacheChange[] | undefined>[] = []

  return {
    messages,
    connect() {
      const $received = signal<CacheChange[] | undefined>()
      const $channel = external<CacheChange[] | undefined>((_, ops) => {
        ops.get = $received

        ops.set = (value) => {
          const changes = value as CacheChange[]

          messages.push(changes)
          $received(changes)
          signals.forEach($other => $other !== $received && $other(copy(changes)))
        }
      })

      signals.push($received)

      return $channel
    }
  }
}

/**
 * Waits for the fetchers that answer at once and for the changes to reach the other clients.
 * @returns A promise of it.
 */
function flush() {
  return vi.advanceTimersByTimeAsync(0)
}

/**
 * @returns A query of one client of the channel, on screen, and what stands around it.
 */
function showItem($channel: WritableSignal<CacheChange[] | undefined>, $active?: () => boolean) {
  const self = client($active ? synced($channel, $active) : synced($channel))
  const { requests, fetcher } = manualFetcher()
  const $id = signal(1)
  const [$item, $error, $loading] = self.query(ItemKey, [$id], fetcher)
  const off = effect(() => {
    $item()
  })

  return {
    ...self,
    requests,
    fetcher,
    $id,
    $item,
    $error,
    $loading,
    off
  }
}

/**
 * Shows the same loaded item in two clients of one channel.
 * @returns The channel and both clients.
 */
async function showItemTwice($active?: () => boolean) {
  const channel = createChannel()
  const one = showItem(channel.connect())
  const two = showItem(channel.connect(), $active)

  one.requests[0].resolve('old')
  two.requests[0].resolve('old')
  await flush()
  channel.messages.length = 0
  one.fetcher.mockClear()
  two.fetcher.mockClear()
  one.requests.length = two.requests.length = 0

  return {
    channel,
    one,
    two
  }
}

/**
 * @returns A storage that holds an item whose answer is not deduped any more.
 */
function createStorage(expiresAt: number | null = null): Storage {
  return {
    get: () => Promise.resolve([
      ItemKey(1),
      'stored',
      null,
      1,
      expiresAt,
      0
    ]),
    set: () => Promise.resolve(),
    delete: () => Promise.resolve(),
    clear: () => Promise.resolve()
  }
}

describe('query', () => {
  describe('settings', () => {
    describe('synced', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })

      afterEach(() => {
        vi.useRealTimers()
      })

      it('should be a setting of a client alone', () => {
        expectTypeOf(synced(signal<CacheChange[] | undefined>())).toEqualTypeOf<ClientExtension<QueryClient>>()
      })

      it('should take a version, a signal of activity or both', () => {
        const $channel = signal<CacheChange[] | undefined>()
        const $active = signal(true)

        synced($channel, 'v2')
        synced($channel, $active)
        synced($channel, $active, 2)

        // @ts-expect-error The version comes last
        synced($channel, 2, $active)
      })

      describe('data', () => {
        it('should bring an answer to the client that holds its key', async () => {
          const { one, two } = await showItemTwice()

          vi.advanceTimersByTime(5000)
          one.$id(2)
          one.$id(1)
          one.requests.at(-1)!.resolve('new')
          await flush()

          expect([two.$item(), two.$error(), two.$loading()]).toEqual(['new', null, false])
          expect(two.fetcher).not.toHaveBeenCalled()
        })

        it('should bring data written by hand, and its revert', async () => {
          const { one, two } = await showItemTwice()
          const revert = one.$data(ItemKey(1), 'written')

          await flush()

          expect(two.$item()).toBe('written')

          revert()
          await flush()

          expect(two.$item()).toBe('old')
          expect(two.fetcher).not.toHaveBeenCalled()
        })

        it('should not take the data away by an update of a key that has none', async () => {
          const channel = createChannel()
          const one = client(synced(channel.connect()))
          const two = showItem(channel.connect())

          two.requests[0].resolve('item')
          await flush()
          one.$data(ItemKey(1), item => item && `${item}, renamed`)
          await flush()

          expect(two.$item()).toBe('item')
        })

        it('should not take the data away by an update of a key whose stored data has expired', async () => {
          const channel = createChannel()
          const one = client(persistence(createStorage(1), 1000), synced(channel.connect()))
          const two = showItem(channel.connect())
          const [$item] = one.query(ItemKey, [1], manualFetcher().fetcher)
          const off = effect(() => {
            $item()
          })

          two.requests[0].resolve('item')
          await flush()
          one.$data(ItemKey(1), item => item && `${item}, renamed`)
          await flush()

          expect(two.$item()).toBe('item')

          off()
        })

        it('should take away by hand the data that has come from the storage and is asked for again', async () => {
          const channel = createChannel()
          const one = client(persistence(createStorage(), 1000), synced(channel.connect()))
          const two = showItem(channel.connect())
          const [$item] = one.query(ItemKey, [1], manualFetcher().fetcher)
          const off = effect(() => {
            $item()
          })

          two.requests[0].resolve('item')
          await flush()
          one.$data(ItemKey(1), null)
          await flush()

          expect(two.$item()).toBeNull()

          off()
        })

        it('should take away by hand the data that has come from another client', async () => {
          const channel = createChannel()
          const one = client(synced(channel.connect()))
          const two = client(synced(channel.connect()))

          two.$data(ItemKey(1))
          one.$data(ItemKey(1), 'written')
          await flush()
          two.$data(ItemKey(1), null)
          await flush()

          expect([one.$data(ItemKey(1)), two.$data(ItemKey(1))]).toEqual([null, null])
        })

        it('should bring an answer that there is no data', async () => {
          const channel = createChannel()
          const one = showItem(channel.connect())
          const two = showItem(channel.connect())

          two.requests[0].resolve('item')
          await flush()
          one.requests[0].resolve(null as never)
          await flush()

          expect([one.$item(), two.$item()]).toEqual([null, null])
        })

        it('should bring the time the answer is deduped until', async () => {
          const { one, two } = await showItemTwice()

          two.off()
          vi.advanceTimersByTime(5000)
          one.revalidate(ItemKey(1))
          one.requests[0].resolve('new')
          await flush()

          const off = effect(() => {
            two.$item()
          })

          expect(two.$item()).toBe('new')
          expect(two.fetcher).not.toHaveBeenCalled()

          off()
        })

        it('should not bring a key the client does not hold', async () => {
          const channel = createChannel()
          const one = showItem(channel.connect())
          const [setting, getKeys] = cacheKeys()

          client(synced(channel.connect()), setting)
          one.requests[0].resolve('item')
          await flush()

          expect(channel.messages).toHaveLength(1)
          expect(getKeys(ItemKey)).toEqual([])
        })

        it('should not bring a failure', async () => {
          const { channel, one, two } = await showItemTwice()

          one.$id(2)
          one.requests[0].reject(new Error('Failed'))
          await flush()

          expect(one.$error()).toBe('Failed')
          expect(two.$error()).toBeNull()
          expect(channel.messages).toEqual([])
        })

        it('should keep the answer to a request of its own over what comes while it is in flight', async () => {
          const { one, two } = await showItemTwice()

          vi.advanceTimersByTime(5000)
          two.$id(2)
          two.$id(1)
          one.$data(ItemKey(1), 'written')
          await flush()

          expect([two.$item(), two.$loading()]).toEqual(['old', true])

          two.requests.at(-1)!.resolve('answer')
          await flush()

          expect(two.$item()).toBe('answer')
          expect(one.$item()).toBe('answer')
        })

        it('should show all the changes of a message at once', async () => {
          const { one, two } = await showItemTwice()
          const seen: unknown[] = []

          two.$data(ItemKey(2), 'old')
          await flush()

          const off = effect(() => {
            seen.push([two.$data(ItemKey(1)), two.$data(ItemKey(2))])
          })

          one.$data(ItemKey(1), 'new')
          one.$data(ItemKey(2), 'new')
          await flush()

          expect(seen).toEqual([
            ['old', 'old'],
            ['new', 'new']
          ])

          off()
        })

        it('should not send back what has come', async () => {
          const { channel, one, two } = await showItemTwice()

          one.$data(ItemKey(1), 'written')
          await flush()

          expect(two.$item()).toBe('written')
          expect(channel.messages).toHaveLength(1)
        })

        it('should encode and decode data with the codec', async () => {
          const channel = createChannel()
          const dateCodec = codec({
            encode: (date: Date) => date.getTime(),
            decode: (time: number) => new Date(time)
          })
          const DateKey = queryKey<[], Date>('syncedDate')
          const one = client(dateCodec, synced(channel.connect()))
          const two = client(dateCodec, synced(channel.connect()))

          two.$data(DateKey(), new Date(1))
          await flush()
          one.$data(DateKey(), new Date(2))
          await flush()

          expect((channel.messages[1][0] as PackedEntry)[1]).toBe(2)
          expect(two.$data(DateKey())).toEqual(new Date(2))
        })

        it('should go through a channel that carries JSON', async () => {
          const channel = createChannel(changes => JSON.parse(JSON.stringify(changes)) as CacheChange[])
          const one = client(dedupeTime(Infinity), synced(channel.connect()))
          const two = showItem(channel.connect())
          const [$item] = one.query(ItemKey, [1], () => Promise.resolve('endless'))

          two.requests[0].resolve('old')
          await flush()

          const offOne = effect(() => {
            $item()
          })

          await flush()

          expect(two.$item()).toBe('endless')

          two.off()
          vi.advanceTimersByTime(1_000_000)
          two.fetcher.mockClear()

          const off = effect(() => {
            two.$item()
          })

          expect(two.fetcher).not.toHaveBeenCalled()

          offOne()
          one.revalidate(ItemKey)
          await flush()

          expect(two.fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should take an empty channel for no changes', async () => {
          const $channel = signal<CacheChange[] | undefined>()
          const { $data } = client(synced($channel))

          $data(ItemKey(1), 'written')
          await flush()
          $channel(undefined)

          expect($data(ItemKey(1))).toBe('written')
        })
      })

      describe('with a version', () => {
        /**
         * Holds the same key in two clients of one channel, whose data formats have the versions given.
         * @returns Both clients.
         */
        async function holdTwice(version?: number | string, otherVersion?: number | string) {
          const channel = createChannel()
          const one = client(synced(channel.connect(), version))
          const two = client(synced(channel.connect(), otherVersion))

          two.$data(ItemKey(1), 'old')
          await flush()

          return {
            one,
            two
          }
        }

        it('should bring data of the same version', async () => {
          const { one, two } = await holdTwice('v2', 'v2')

          one.$data(ItemKey(1), 'new')
          await flush()

          expect(two.$data(ItemKey(1))).toBe('new')
        })

        it('should not bring data of another version', async () => {
          const { one, two } = await holdTwice(2)

          one.$data(ItemKey(1), 'new')
          await flush()

          expect(two.$data(ItemKey(1))).toBe('old')
        })

        it('should reset the keys of a client with another version', async () => {
          const { one, two } = await holdTwice(2, 1)

          one.invalidate(ItemKey)
          await flush()

          expect(two.$data(ItemKey(1))).toBeNull()
        })

        it('should take the version after the signal of activity', async () => {
          const channel = createChannel()
          const one = client(synced(channel.connect(), 2))
          const same = client(synced(channel.connect(), () => false, 2))
          const other = client(synced(channel.connect(), () => false))

          same.$data(ItemKey(1), 'old')
          await flush()
          other.$data(ItemKey(1), 'old')
          await flush()
          one.$data(ItemKey(1), 'old')
          one.$data(ItemKey(1), 'new')
          await flush()

          expect(same.$data(ItemKey(1))).toBe('new')
          expect(other.$data(ItemKey(1))).toBe('old')
        })
      })

      describe('entities', () => {
        it('should bring an entity to the lists that show it', async () => {
          const channel = createChannel()
          const one = client(synced(channel.connect()))
          const two = client(synced(channel.connect()))
          const [$posts] = two.query(PostsKey, [], () => Promise.resolve([post]), [
            entities((capture, posts) => posts.map(capture(PostEntity)))
          ])
          const off = effect(() => {
            $posts()
          })

          await flush()
          one.$data(PostEntity(1), {
            id: 1,
            title: 'Updated'
          })
          await flush()

          expect($posts()).toEqual([
            {
              id: 1,
              title: 'Updated'
            }
          ])

          off()
        })

        it('should send an answer along with its entities, each of them once', async () => {
          const channel = createChannel()
          const { query } = client(synced(channel.connect()))
          const [$posts] = query(PostsKey, [], () => Promise.resolve([post, post]), [
            entities((capture, posts) => posts.map(capture(PostEntity)))
          ])
          const off = effect(() => {
            $posts()
          })

          await flush()

          expect(channel.messages.map(changes => changes.map(([key]) => key.shard))).toEqual([
            ['syncedPosts', '#syncedPost']
          ])

          off()
        })

        it('should not send an entity that was invalidated since', async () => {
          const channel = createChannel()
          const { mutation, invalidate } = client(mutations(), synced(channel.connect()))
          const [save] = mutation<[], Post>((ctx) => {
            onSuccess(ctx, () => invalidate(PostEntity))

            return Promise.resolve(post)
          }, [entities(PostEntity)])

          await save()
          await flush()

          expect(channel.messages).toEqual([
            [
              [
                {
                  shard: '#syncedPost',
                  key: undefined
                },
                true
              ]
            ]
          ])
        })
      })

      describe('resets', () => {
        it('should ask again for what was revalidated and keep the data meanwhile', async () => {
          const { one, two } = await showItemTwice()

          one.revalidate(ItemKey(1))
          await flush()

          expect(one.fetcher).toHaveBeenCalledTimes(1)
          expect([two.$item(), two.$loading()]).toEqual(['old', true])

          two.requests[0].resolve('new')
          await flush()

          expect(two.$item()).toBe('new')
          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should take away what was invalidated and ask for it, with no gap before the request', async () => {
          const { one, two } = await showItemTwice()
          const seen: unknown[] = []
          const off = effect(() => {
            seen.push([two.$item(), two.$loading()])
          })

          one.invalidate(ItemKey(1))
          await flush()

          expect(one.fetcher).toHaveBeenCalledTimes(1)
          expect(two.fetcher).toHaveBeenCalledTimes(1)
          expect(seen).toEqual([
            ['old', false],
            [null, true]
          ])

          off()
        })

        it('should reset every key of a shard', async () => {
          const { one, two } = await showItemTwice()

          two.$data(ItemKey(2), 'another')
          await flush()
          one.invalidate(ItemKey)
          await flush()

          expect(two.$data(ItemKey(1))).toBeNull()
          expect(two.$data(ItemKey(2))).toBeNull()
          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should let go of the invalidated keys that nothing shows', async () => {
          const channel = createChannel()
          const [setting, getKeys] = cacheKeys()
          const one = client(synced(channel.connect()))
          const two = client(synced(channel.connect()), setting)

          two.$data(ItemKey(1), 'one')
          two.$data(ItemKey(2), 'two')
          one.invalidate(ItemKey(1))
          await flush()

          expect(getKeys(ItemKey)).toEqual(['[2]'])

          one.invalidate(ItemKey)
          await flush()

          expect(getKeys(ItemKey)).toEqual([])
        })

        it('should drop the answer to a request sent before the key was invalidated', async () => {
          const channel = createChannel()
          const one = client(synced(channel.connect()))
          const two = showItem(channel.connect(), () => false)

          one.invalidate(ItemKey)
          await flush()
          two.requests[0].resolve('of the previous user')
          await flush()

          expect(two.$item()).toBeNull()
        })

        it('should drop the error of an invalidated key', async () => {
          const channel = createChannel()
          const one = client(synced(channel.connect()))
          const two = showItem(channel.connect(), () => false)

          two.requests[0].reject(new Error('Failed'))
          await flush()

          expect(two.$error()).toBe('Failed')

          one.invalidate(ItemKey)
          await flush()

          expect(two.$error()).toBeNull()
        })
      })

      describe('clear', () => {
        it('should take away what the others hold in the shards the client itself does not know', async () => {
          const channel = createChannel(changes => JSON.parse(JSON.stringify(changes)) as CacheChange[])
          const [setting, getKeys] = cacheKeys()
          const two = client(synced(channel.connect()), setting)

          two.$data(ItemKey(1), 'one')
          two.$data(PostEntity(1), post)
          await flush()

          // It comes later, so it has heard of none of these keys
          const one = client(synced(channel.connect()))

          await one.clear()
          await flush()

          expect(getKeys(ItemKey)).toEqual([])
          expect(getKeys(PostEntity)).toEqual([])
        })

        it('should ask again only once the client is active', async () => {
          const $active = signal(false)
          const { one, two } = await showItemTwice($active)

          await one.clear()
          await flush()

          expect(two.$item()).toBeNull()
          expect(two.fetcher).not.toHaveBeenCalled()

          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should tell the others before it resolves, so the page can be left', async () => {
          const { channel, one } = await showItemTwice()

          await one.clear()

          expect(channel.messages).toEqual([[[{}, true]]])
        })

        it('should wait for the storage, on whichever side of it `persistence()` stands', async () => {
          const channel = createChannel()
          const storage = {
            get: () => Promise.resolve(null),
            set: () => Promise.resolve(),
            delete: () => Promise.resolve(),
            clear: () => Promise.reject(new Error('no storage'))
          } satisfies Storage
          const one = client(persistence(storage, 1000), synced(channel.connect()))
          const two = client(synced(channel.connect()), persistence(storage, 1000))

          await expect(one.clear()).rejects.toThrow('no storage')
          await expect(two.clear()).rejects.toThrow('no storage')
          expect(channel.messages).toHaveLength(2)
        })
      })

      describe('activity', () => {
        it('should ask for what was reset once the client is active', async () => {
          const $active = signal(false)
          const { one, two } = await showItemTwice($active)

          one.revalidate(ItemKey(1))
          await flush()

          expect(two.$item()).toBe('old')

          one.invalidate(ItemKey(1))
          await flush()

          expect(two.$item()).toBeNull()
          expect(two.fetcher).not.toHaveBeenCalled()

          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(1)
          expect(two.$loading()).toBe(true)
        })

        it('should not ask for what has come before the client is active', async () => {
          const $active = signal(false)
          const { one, two } = await showItemTwice($active)

          one.invalidate(ItemKey(1))
          await flush()
          one.requests[0].resolve('new')
          await flush()
          $active(true)

          expect(two.$item()).toBe('new')
          expect(two.fetcher).not.toHaveBeenCalled()
        })

        it('should ask once, and not each time the client is active', async () => {
          const $active = signal(false)
          const { one, two } = await showItemTwice($active)

          one.revalidate(ItemKey(1))
          await flush()
          $active(true)
          two.requests[0].reject(new Error('Failed'))
          await flush()
          $active(false)
          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should listen to the signal only while something waits', async () => {
          const $visible = mountable(signal(false))
          const stopped = vi.fn()
          const started = vi.fn(() => stopped)

          onStart($visible, started)

          const { one, two } = await showItemTwice($visible)

          expect(started).not.toHaveBeenCalled()

          one.invalidate(ItemKey(1))
          await flush()

          expect(started).toHaveBeenCalledOnce()

          $visible(true)
          await flush()

          expect(two.fetcher).toHaveBeenCalledOnce()
          expect(stopped).toHaveBeenCalledOnce()
        })

        it('should ask for a key shown for the first time while the client is not active', async () => {
          const { one, two } = await showItemTwice(() => false)

          one.revalidate(ItemKey)
          await flush()
          two.$id(2)

          expect(two.fetcher.mock.calls.map(([id]) => id)).toEqual([2])
        })

        it('should wait with an invalidated key when the cache is kept in a storage', async () => {
          const $active = signal(false)
          const channel = createChannel()
          const storage = {
            get: vi.fn(() => Promise.resolve(null)),
            set: vi.fn(() => Promise.resolve()),
            delete: vi.fn(() => Promise.resolve()),
            clear: vi.fn(() => Promise.resolve())
          } satisfies Storage
          const one = client(synced(channel.connect()))
          const two = client(persistence(storage, 1000), synced(channel.connect(), $active))
          const { requests, fetcher } = manualFetcher()
          const [$item] = two.query(ItemKey, [1], fetcher)
          const off = effect(() => {
            $item()
          })

          await flush()
          requests[0].resolve('item')
          await flush()
          fetcher.mockClear()
          storage.get.mockClear()

          one.invalidate(ItemKey)
          await flush()

          expect($item()).toBeNull()
          expect(fetcher).not.toHaveBeenCalled()
          // The client that invalidates has deleted it, and by now may have stored the new answer
          expect(storage.delete).not.toHaveBeenCalled()

          $active(true)

          expect(fetcher).toHaveBeenCalledTimes(1)
          expect(storage.get).not.toHaveBeenCalled()

          off()
        })
      })

      describe('infinite', () => {
        function showPages($channel: WritableSignal<CacheChange[] | undefined>) {
          const fetcher = vi.fn((cursor = 1) => Promise.resolve(cursor))
          const [fetchNext, $pages] = client(infinites(), synced($channel))
            .infinite(PagesKey, [], page => page < 9 && page + 1, fetcher)
          const off = effect(() => {
            $pages()
          })

          return {
            fetchNext,
            fetcher,
            $pages,
            off
          }
        }

        it('should take a list that is as long or longer', async () => {
          const channel = createChannel()
          const one = showPages(channel.connect())
          const two = showPages(channel.connect())

          await flush()
          await one.fetchNext()
          await flush()

          expect(two.$pages()).toEqual({
            pages: [1, 2],
            next: 3,
            more: true
          })
          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should ask again for the loaded pages instead of taking a shorter list', async () => {
          const channel = createChannel()
          const one = showPages(channel.connect())

          await flush()
          await one.fetchNext()
          one.fetcher.mockClear()

          const seen: (number[] | undefined)[] = []
          const off = effect(() => {
            seen.push(one.$pages()?.pages)
          })

          showPages(channel.connect())
          await flush()

          expect(one.fetcher.mock.calls.map(([cursor]) => cursor)).toEqual([undefined, 2])
          expect(seen).toEqual([
            [1, 2],
            [1, 2]
          ])

          off()
        })

        it('should not mix the pages of another list with the next one it is loading', async () => {
          const channel = createChannel()
          const one = showPages(channel.connect())
          const two = showPages(channel.connect())

          await flush()

          let resolve: (page: number) => void

          two.fetcher.mockImplementation(() => new Promise<number>((fn) => {
            resolve = fn
          }))

          const loading = two.fetchNext()

          await one.fetchNext()
          await one.fetchNext()
          await flush()
          resolve!(2)
          await loading

          expect(two.$pages()?.pages).toEqual([1, 2])
        })
      })
    })
  })
})
