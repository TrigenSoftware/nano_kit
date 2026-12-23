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
  type RequestContext,
  type Storage,
  client,
  codec,
  dedupe,
  dedupeTime,
  entities,
  entity,
  infinites,
  mapPages,
  mutations,
  onError,
  onSuccess,
  persistence,
  queryKey,
  revalidateOnRace,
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
 * @param delay - How long a message is on its way in milliseconds. It arrives at once by default.
 * @returns The function that connects one more client to the channel, and the messages sent to it.
 */
function createChannel(copy: (changes: CacheChange[]) => CacheChange[] = structuredClone, delay?: number) {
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
          signals.forEach(($other) => {
            if ($other === $received) {
              return
            }

            if (delay) {
              setTimeout(() => $other(copy(changes)), delay)
            } else {
              $other(copy(changes))
            }
          })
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
 * Shows an item that the other client of the channel has not loaded, while each of them holds the first one.
 * @returns The channel, the client that updates the items, and the one that shows them.
 */
async function showAnotherItem($active?: () => boolean) {
  const {
    channel,
    one,
    two
  } = await showItemTwice($active)

  two.$id(2)
  two.requests[0].resolve('another')
  await flush()
  channel.messages.length = 0
  two.fetcher.mockClear()
  two.requests.length = 0

  return {
    channel,
    one,
    two
  }
}

/**
 * @returns The new title of an item, nothing when there is no item.
 */
function rename(item: string | null) {
  return item && `${item}, renamed`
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

/**
 * @param settings - What the client has besides the setting that keeps what is written.
 * @returns A query of one client of the channel, on screen, along with a mutation that writes it before it is saved.
 */
function showRacedItem($channel: WritableSignal<CacheChange[] | undefined>, ...settings: ClientExtension<QueryClient>[]) {
  const self = client(mutations(), dedupeTime(0), revalidateOnRace(), ...settings, synced($channel))
  const { requests, fetcher } = manualFetcher()
  const { requests: saves, fetcher: send } = manualFetcher()
  const $id = signal(1)
  const [$item, , $loading] = self.query(ItemKey, [$id], fetcher)
  const [save] = self.mutation((write: (item: string | null) => string | null, ctx: RequestContext<string>) => {
    onError(ctx, self.$data(ItemKey(1), write))

    return send(1)
  }, [dedupe(false)])

  effect(() => {
    $item()
  })

  return {
    ...self,
    requests,
    fetcher,
    saves,
    save,
    $item,
    $loading,
    // Asks here alone, as a return to the page does, and gives the request
    ask() {
      $id(2)
      $id(1)

      return requests.at(-1)!
    }
  }
}

/**
 * Shows the same loaded item in two clients of one channel, both of which keep what is written.
 * @returns The channel and both clients.
 */
async function showRacedItemTwice(channel = createChannel()) {
  const one = showRacedItem(channel.connect())
  const two = showRacedItem(channel.connect())

  one.requests[0].resolve('old')
  two.requests[0].resolve('old')
  await vi.advanceTimersByTimeAsync(100)
  channel.messages.length = 0
  one.fetcher.mockClear()
  two.fetcher.mockClear()

  return {
    channel,
    one,
    two
  }
}

/**
 * @param settings - What the client has besides the channel.
 * @returns An infinite list of one client of the channel, on screen: a page is the number of itself.
 */
function showPages($channel: WritableSignal<CacheChange[] | undefined>, ...settings: ClientExtension<QueryClient>[]) {
  const self = client(infinites(), ...settings, synced($channel))
  const fetcher = vi.fn((cursor = 1) => Promise.resolve(cursor))
  const [fetchNext, $pages] = self.infinite(PagesKey, [], page => page < 9 && page + 1, fetcher)
  const off = effect(() => {
    $pages()
  })

  return {
    ...self,
    fetchNext,
    fetcher,
    $pages,
    off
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

        it('should bring data written by hand after a failure, without the error', async () => {
          const { one, two } = await showItemTwice()

          vi.advanceTimersByTime(5000)
          one.$id(2)
          one.$id(1)
          one.requests.at(-1)!.reject(new Error('Failed'))
          await flush()
          one.$data(ItemKey(1), 'written')
          await flush()

          expect(one.$error()).toBe('Failed')
          expect([two.$item(), two.$error()]).toEqual(['written', null])
        })

        it('should take away the error of the client that the data comes to', async () => {
          const { one, two } = await showItemTwice()

          vi.advanceTimersByTime(5000)
          two.$id(2)
          two.$id(1)
          two.requests.at(-1)!.reject(new Error('Failed'))
          await flush()

          expect(two.$error()).toBe('Failed')

          one.$data(ItemKey(1), 'written')
          await flush()

          expect([two.$item(), two.$error()]).toEqual(['written', null])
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

        it('should wait again after it has asked', async () => {
          const $active = signal(false)
          const { one, two } = await showItemTwice($active)

          one.revalidate(ItemKey(1))
          await flush()
          $active(true)
          two.requests[0].resolve('new')
          await flush()
          $active(false)
          one.revalidate(ItemKey(1))
          await flush()

          expect(two.fetcher).toHaveBeenCalledTimes(1)

          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(2)
        })

        it('should ask for everything on screen that was reset, whatever its shard', async () => {
          const $active = signal(false)
          const { one, two } = await showItemTwice($active)
          const fetcher = vi.fn(() => Promise.resolve([post]))
          const [$posts] = two.query(PostsKey, [], fetcher)
          const off = effect(() => {
            $posts()
          })

          await flush()
          fetcher.mockClear()
          one.revalidate(ItemKey)
          one.revalidate(PostsKey)
          await flush()
          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(1)
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should listen to the signal only while something waits', async () => {
          const $visible = mountable(signal(false))
          const stopped = vi.fn()
          const started = vi.fn(() => stopped)

          onStart($visible, started)

          const { one, two } = await showItemTwice($visible)

          expect(started).not.toHaveBeenCalled()

          one.revalidate(ItemKey(1))
          await flush()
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

      describe('update of what is not loaded', () => {
        it('should be asked for once the client is active again', async () => {
          const $active = signal(true)
          const { one, two } = await showAnotherItem($active)

          one.$data(ItemKey(2), rename)
          await flush()
          $active(false)

          expect([two.$item(), two.$loading()]).toEqual(['another', false])
          expect(two.fetcher).not.toHaveBeenCalled()

          $active(true)

          expect([two.$item(), two.$loading()]).toEqual(['another', true])
          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should be asked for when the client was not active', async () => {
          const $active = signal(false)
          const { one, two } = await showAnotherItem($active)

          one.$data(ItemKey(2), rename)
          await flush()
          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should be asked for along with the rest of its shard, except for what has come', async () => {
          const $active = signal(true)
          const { one, two } = await showAnotherItem($active)

          one.$data(ItemKey, rename)
          await flush()
          two.$id(1)

          expect(two.$item()).toBe('old, renamed')
          expect(two.fetcher).not.toHaveBeenCalled()

          $active(false)
          $active(true)

          expect(two.fetcher).not.toHaveBeenCalled()

          two.$id(2)

          expect(two.$item()).toBe('another')
          expect(two.fetcher).toHaveBeenCalledTimes(1)
        })

        it('should not be asked for while the client stays active, however many of them come', async () => {
          const { one, two } = await showAnotherItem(signal(true))

          for (let i = 0; i < 5; i++) {
            one.$data(ItemKey, rename)
            await flush()
          }

          expect(two.$item()).toBe('another')
          expect(two.fetcher).not.toHaveBeenCalled()
        })

        it('should be asked for when its key is shown next, without a signal of activity', async () => {
          const { one, two } = await showAnotherItem()

          one.$data(ItemKey(2), rename)
          await flush()

          expect(two.fetcher).not.toHaveBeenCalled()

          two.$id(1)
          two.$id(2)

          expect(two.fetcher.mock.calls.map(([id]) => id)).toEqual([2])
        })

        it('should be asked for after the answer to a request sent before it', async () => {
          const $active = signal(true)
          const { one, two } = await showAnotherItem($active)

          two.revalidate(ItemKey(2))
          one.$data(ItemKey(2), rename)
          await flush()
          two.requests[0].resolve('another')
          await flush()
          $active(false)
          $active(true)

          expect(two.fetcher).toHaveBeenCalledTimes(2)
        })

        it('should not make stale what was written before it in the same tick', async () => {
          const $active = signal(true)
          const { one, two } = await showAnotherItem($active)

          one.$data(ItemKey(1), 'written')
          one.$data(ItemKey, rename)
          await flush()
          two.$id(1)

          expect(two.$item()).toBe('written, renamed')
          expect(two.fetcher).not.toHaveBeenCalled()
        })

        it('should come as a key alone, which the clients of the earlier versions leave out', async () => {
          const { channel, one } = await showAnotherItem()

          one.$data(ItemKey, rename)
          await flush()
          one.$data(ItemKey(2), rename)
          await flush()

          expect(channel.messages).toEqual([
            [
              [
                {
                  shard: 'syncedItem'
                }
              ],
              [
                ItemKey(1),
                'old, renamed',
                null,
                expect.any(Number),
                NaN,
                0,
                undefined
              ]
            ],
            [[ItemKey(2)]]
          ])
        })
      })

      describe('infinite', () => {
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

      describe('with `revalidateOnRace`', () => {
        describe('write', () => {
          it('should not be overwritten by an answer to a request sent before it', async () => {
            const { one, two } = await showRacedItemTwice()
            const request = two.ask()
            const seen: unknown[] = []
            const off = effect(() => {
              seen.push(two.$item())
            })

            one.$data(ItemKey(1), 'written')
            await flush()
            request.resolve('old')
            await flush()

            expect(seen).toEqual(['old', 'written'])
            expect(one.$item()).toBe('written')

            off()
          })

          it('should be taken while a mutation is in flight', async () => {
            const { one, two } = await showRacedItemTwice()

            void two.save(item => `${item}, liked`)
            await flush()
            one.$data(ItemKey(1), item => `${item}, renamed`)
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['old, liked, renamed', 'old, liked, renamed'])
          })

          it('should not overwrite a later one when the two have crossed on the way', async () => {
            const { one, two } = await showRacedItemTwice(createChannel(structuredClone, 5))

            one.$data(ItemKey(1), 'earlier')
            await vi.advanceTimersByTimeAsync(1)
            two.$data(ItemKey(1), 'later')
            await vi.advanceTimersByTimeAsync(10)

            expect([one.$item(), two.$item()]).toEqual(['later', 'later'])
          })

          it('should leave the request in flight to dedupe the ones after it', async () => {
            const { channel, two } = await showRacedItemTwice()
            // It has not asked for the item, so the item is stale there
            const three = client(revalidateOnRace(), synced(channel.connect()))

            two.ask()
            three.$data(ItemKey(1), 'written')
            await flush()
            two.fetcher.mockClear()
            two.ask()

            expect(two.$item()).toBe('written')
            expect(two.fetcher).not.toHaveBeenCalled()
          })

          it('should not hold the answers off when the clock of its client is ahead', async () => {
            const { channel, one } = await showRacedItemTwice()

            channel.connect()([
              [
                ItemKey(1),
                'written',
                null,
                0,
                null,
                0,
                [Date.now() + 60_000, true]
              ]
            ])

            expect(one.$item()).toBe('written')

            one.ask().resolve('new')
            await flush()

            expect(one.$item()).toBe('new')
          })
        })

        describe('answer', () => {
          it('should be taken when its request was sent after the write', async () => {
            const { one, two } = await showRacedItemTwice()

            one.$data(ItemKey(1), 'written')
            await flush()
            two.ask().resolve('new')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['new', 'new'])
          })

          it('should be taken over the answer on its way to an earlier request', async () => {
            const { one, two } = await showRacedItemTwice()

            one.ask()
            two.ask().resolve('new')
            await flush()

            expect([one.$item(), one.$loading()]).toEqual(['new', true])
          })

          it('should stay when the other client drops an older one', async () => {
            const { one, two } = await showRacedItemTwice()
            const request = one.ask()

            one.$data(ItemKey(1), 'written')
            await flush()
            two.ask().resolve('new')
            await flush()
            request.resolve('old')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['new', 'new'])
          })

          it('should be replaced by what a mutation in flight has written', async () => {
            const { channel, one, two } = await showRacedItemTwice()

            void one.save(() => 'written')
            await flush()
            two.ask().resolve('old')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['written', 'written'])
            // The write, the answer and the written data once more
            expect(channel.messages).toHaveLength(3)
          })

          it('should be replaced when the mutation was over before it came', async () => {
            const { one, two } = await showRacedItemTwice()

            void one.save(() => 'written')
            await flush()

            const request = two.ask()

            one.saves[0].resolve('saved')
            await flush()
            request.resolve('old')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['written', 'written'])
          })

          it('should be replaced by a newer one', async () => {
            const { one, two } = await showRacedItemTwice()

            void one.save(() => 'written')
            await flush()

            const request = two.ask()

            one.saves[0].resolve('saved')
            await flush()
            one.ask().resolve('new')
            await flush()
            request.resolve('old')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['new', 'new'])
          })

          it('should not go back and forth when both have written before their first ones', async () => {
            const channel = createChannel(structuredClone, 5)
            const one = showRacedItem(channel.connect())
            const two = showRacedItem(channel.connect())

            // There is no item to rename yet
            one.$data(ItemKey(1), item => item && `${item}, renamed`)
            two.$data(ItemKey(1), item => item && `${item}, renamed`)
            one.requests[0].resolve('old')
            two.requests[0].resolve('old')
            await vi.advanceTimersByTimeAsync(100)

            // Both answers, and the later of them once more. The updates have brought no data
            expect(channel.messages.filter(([change]) => change.length > 2)).toHaveLength(3)
          })

          it('should not stay in the storage the clients share', async () => {
            const channel = createChannel()
            const storage = {
              get: vi.fn(() => Promise.resolve(null)),
              set: vi.fn<Storage['set']>(() => Promise.resolve()),
              delete: vi.fn(() => Promise.resolve()),
              clear: vi.fn(() => Promise.resolve())
            } satisfies Storage
            const one = showRacedItem(channel.connect(), persistence(storage, 1000))
            const two = showRacedItem(channel.connect(), persistence(storage, 1000))

            await flush()
            one.requests[0].resolve('old')
            two.requests[0].resolve('old')
            await flush()
            void one.save(() => 'written')
            await flush()
            two.ask().resolve('old')
            await flush()

            expect(storage.set.mock.lastCall![1][1]).toBe('written')
          })

          it('should be replaced when the queries alone have the setting', async () => {
            const channel = createChannel()
            const showSaved = () => {
              const { query, mutation, $data } = client(mutations(), synced(channel.connect()))
              const { requests, fetcher } = manualFetcher()
              const { requests: saves, fetcher: send } = manualFetcher()
              const [$item] = query(ItemKey, [1], fetcher, [revalidateOnRace()])
              const [save] = mutation(() => {
                $data(ItemKey(1), 'written')

                return send(1)
              })

              effect(() => {
                $item()
              })

              return {
                $item,
                requests,
                saves,
                save
              }
            }
            const one = showSaved()

            one.requests[0].resolve('old')
            await flush()
            void one.save()
            await flush()

            const two = showSaved()

            two.requests[0].resolve('old')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['written', 'written'])
          })

          it('should be taken as it comes when the setting is off for its query', async () => {
            const channel = createChannel()
            const one = showRacedItem(channel.connect())
            const { query } = client(revalidateOnRace(), synced(channel.connect()))
            const { requests, fetcher } = manualFetcher()
            const [$item] = query(ItemKey, [1], fetcher, [revalidateOnRace(false)])

            effect(() => {
              $item()
            })
            one.$data(ItemKey(1), 'written')
            await flush()

            expect($item()).toBe('written')

            requests[0].resolve('old')
            await flush()

            expect([one.$item(), $item()]).toEqual(['old', 'old'])
          })
        })

        describe('change of a client without the setting', () => {
          const carryJson = (changes: CacheChange[]) => JSON.parse(JSON.stringify(changes)) as CacheChange[]

          it('should be taken', async () => {
            const { channel, one } = await showRacedItemTwice(createChannel(carryJson))

            one.$data(ItemKey(1), 'written')
            await flush()
            client(synced(channel.connect())).$data(ItemKey(1), 'changed')
            await flush()

            expect(one.$item()).toBe('changed')
          })

          it('should not be taken while a request is in flight', async () => {
            const { channel, one } = await showRacedItemTwice(createChannel(carryJson))

            one.ask()
            client(synced(channel.connect())).$data(ItemKey(1), 'changed')
            await flush()

            expect(one.$item()).toBe('old')
          })
        })

        describe('revalidation', () => {
          it('should be sent at once for an older answer of another client', async () => {
            const { one, two } = await showRacedItemTwice()

            void one.save(() => 'written')
            await flush()

            const request = two.ask()

            one.saves[0].resolve('saved')
            await flush()
            request.resolve('old')
            await flush()

            expect(one.fetcher).toHaveBeenCalledTimes(1)

            one.requests.at(-1)!.resolve('new')
            await flush()

            expect([one.$item(), two.$item()]).toEqual(['new', 'new'])
          })

          it('should be sent at once for an older answer that has crossed with the write on the way', async () => {
            const { one, two } = await showRacedItemTwice(createChannel(structuredClone, 5))
            const request = two.ask()

            await vi.advanceTimersByTimeAsync(10)
            one.$data(ItemKey(1), 'written')
            request.resolve('old')
            await vi.advanceTimersByTimeAsync(10)

            expect([one.$item(), two.$item()]).toEqual(['written', 'written'])
            expect(one.fetcher).toHaveBeenCalledTimes(1)
          })

          it('should wait for the mutation in flight', async () => {
            const { one, two } = await showRacedItemTwice()

            void one.save(() => 'written')
            await flush()
            two.ask().resolve('old')
            await flush()

            expect(one.fetcher).not.toHaveBeenCalled()

            one.saves[0].resolve('saved')
            await flush()

            expect(one.fetcher).toHaveBeenCalledTimes(1)
          })

          it('should not take the place of a request in flight', async () => {
            const { one, two } = await showRacedItemTwice()

            void one.save(() => 'written')
            await flush()

            const request = two.ask()

            one.saves[0].resolve('saved')
            await flush()
            one.ask()
            one.fetcher.mockClear()
            request.resolve('old')
            await flush()

            expect(two.$item()).toBe('written')
            expect(one.fetcher).not.toHaveBeenCalled()
          })
        })

        describe('entity', () => {
          it('should stay when a list that was loading in another client brings an older one', async () => {
            const channel = createChannel()
            const showPosts = () => {
              const { query, $data } = client(revalidateOnRace(), synced(channel.connect()))
              const { requests, fetcher } = manualFetcher<Post[]>()
              const [$posts] = query(PostsKey, [], () => fetcher(1), [
                entities((capture, posts) => posts.map(capture(PostEntity)))
              ])

              effect(() => {
                $posts()
              })

              return {
                $data,
                $posts,
                requests
              }
            }
            const one = showPosts()

            one.requests[0].resolve([post])
            await flush()

            const two = showPosts()

            one.$data(PostEntity(1), {
              id: 1,
              title: 'Updated'
            })
            await flush()
            two.requests[0].resolve([post])
            await flush()

            expect([one.$posts()![0].title, two.$posts()![0].title]).toEqual(['Updated', 'Updated'])
          })
        })

        describe('infinite', () => {
          /**
           * Shows a list in one client of a channel. Another one holds the same list and can write it.
           * @returns The channel, the list and the functions that write the pages by hand and read them in the other client.
           */
          async function showPagesToWrite(channel = createChannel()) {
            const list = showPages(channel.connect(), revalidateOnRace())
            const { $data } = client(revalidateOnRace(), synced(channel.connect()))

            await flush()

            return {
              ...list,
              channel,
              getWritten: () => $data(PagesKey())?.pages,
              write(...pages: number[]) {
                $data(PagesKey(), {
                  pages,
                  next: 9,
                  more: true
                })

                return flush()
              }
            }
          }

          /**
           * Loads the next page of the list, which comes when the test says so.
           * @returns The function that brings the page.
           */
          function fetchNextLater({ fetcher, fetchNext }: ReturnType<typeof showPages>) {
            let resolve: (page: number) => void

            fetcher.mockImplementationOnce(() => new Promise<number>((fn) => {
              resolve = fn
            }))

            const loading = fetchNext()

            return async (page: number) => {
              resolve(page)
              await loading
              await flush()
            }
          }

          it('should not mix the written pages with the next one it is loading', async () => {
            const list = await showPagesToWrite()
            const bring = fetchNextLater(list)

            await list.write(10, 20, 30)
            await bring(2)

            expect(list.$pages()?.pages).toEqual([10, 20, 30])
          })

          it('should not overwrite a page that was written while another client was loading it', async () => {
            const channel = createChannel()
            const one = showPages(channel.connect(), revalidateOnRace())
            const two = showPages(channel.connect(), revalidateOnRace())

            await flush()

            const bring = fetchNextLater(two)

            await one.fetchNext()
            one.fetcher.mockImplementation(() => new Promise(() => {}))
            one.$data(PagesKey(), pages => mapPages(pages, page => page * 10))
            await flush()
            await bring(2)

            expect([one.$pages()?.pages, two.$pages()?.pages]).toEqual([[10, 20], [10, 20]])
          })

          it('should not ask once more for the pages on their way when a shorter list comes', async () => {
            const { channel, fetchNext, fetcher, revalidate, $pages } = await showPagesToWrite()

            await fetchNext()
            fetcher.mockClear()
            fetcher.mockImplementation(() => new Promise(() => {}))
            revalidate(PagesKey())
            channel.connect()([
              [
                PagesKey(),
                {
                  pages: [1],
                  next: 2,
                  more: true
                },
                null,
                0,
                null,
                0,
                [Date.now() + 1]
              ]
            ])

            expect($pages()?.pages).toEqual([1, 2])
            expect(fetcher).toHaveBeenCalledTimes(1)
          })

          it('should not ask for a longer list over and over while a mutation is in flight', async () => {
            const channel = createChannel()
            const { fetchNext, fetcher } = showPages(channel.connect(), revalidateOnRace())
            const { mutation, $data } = client(mutations(), revalidateOnRace(), synced(channel.connect()))
            const [save] = mutation(() => {
              $data(PagesKey(), {
                pages: [10],
                next: 2,
                more: true
              })

              return new Promise(() => {})
            })

            await flush()
            await fetchNext()
            fetcher.mockClear()
            fetcher.mockImplementation((cursor = 1) => new Promise(resolve => setTimeout(resolve, 1, cursor)))
            void save()
            await vi.advanceTimersByTimeAsync(100)

            expect(fetcher.mock.calls.map(([cursor]) => cursor)).toEqual([undefined, 2])
          })

          it('should not take a longer list for the written one when it goes back to a third client', async () => {
            const { channel, fetchNext, fetcher, write, getWritten } = await showPagesToWrite()
            const askedAt = Date.now() - 1

            await fetchNext()
            fetcher.mockImplementation(() => new Promise(() => {}))
            await write(10)
            channel.connect()([
              [
                PagesKey(),
                {
                  pages: [1],
                  next: 2,
                  more: true
                },
                null,
                0,
                null,
                0,
                [askedAt]
              ]
            ])
            await flush()

            expect(getWritten()).toEqual([10])
          })
        })
      })
    })
  })
})
