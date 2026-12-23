import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest'
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import {
  effect,
  listen,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type CacheChange,
  type CacheKey,
  type PackedEntry,
  client,
  dedupeTime,
  entity,
  indexedDbStorage,
  persistence,
  queryKey,
  synced
} from '../index.js'

const LIFETIME = 60_000
const ItemKey = queryKey<[id: number], string>('item')
// Shards next to `item` in the order of the keys: one is the start of its name, one starts with it
const IteKey = queryKey<[id: number], string>('ite')
const ItemDraftKey = queryKey<[id: number], string>('itemDraft')
const ItemEntity = entity<{ id: number | string }>('itemEntity')

function pack(key: CacheKey, data: unknown = 'stored'): PackedEntry {
  return [key, data, null, 0, null]
}

/**
 * @returns The keys that are in the database, those of the expired entries too.
 */
function storedIds() {
  return new Promise<IDBValidKey[]>((resolve) => {
    const opening = indexedDB.open('nano_kit_query')

    opening.onsuccess = () => {
      const request = opening.result.transaction('entries').objectStore('entries').getAllKeys()

      request.onsuccess = () => resolve(request.result)
    }
  })
}

describe('query', () => {
  describe('settings', () => {
    describe('indexedDbStorage', () => {
      beforeEach(() => {
        vi.stubGlobal('indexedDB', new IDBFactory())
        vi.useFakeTimers({
          toFake: ['Date']
        })
      })

      afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
        vi.useRealTimers()
      })

      it('should give an entry that another storage has stored', async () => {
        await indexedDbStorage()!.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)

        expect(await indexedDbStorage()!.get(ItemKey(1))).toEqual(pack(ItemKey(1)))
      })

      it('should give null for a key that is not stored', async () => {
        expect(await indexedDbStorage()!.get(ItemKey(1))).toBeNull()
      })

      it('should take the place of the entry stored before', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        await storage.set(ItemKey(1), pack(ItemKey(1), 'new'), LIFETIME)

        expect(await storage.get(ItemKey(1))).toEqual(pack(ItemKey(1), 'new'))
      })

      it('should not give an entry whose lifetime has passed', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        vi.setSystemTime(Date.now() + LIFETIME - 1)

        expect(await storage.get(ItemKey(1))).not.toBeNull()

        vi.setSystemTime(Date.now() + 1)

        expect(await storage.get(ItemKey(1))).toBeNull()
      })

      it('should delete the entries whose lifetime has passed when a storage is created', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        await storage.set(ItemKey(2), pack(ItemKey(2)), LIFETIME * 2)
        await storage.set(ItemKey(3), pack(ItemKey(3)), LIFETIME)
        vi.setSystemTime(Date.now() + LIFETIME)

        expect(await storedIds()).toHaveLength(3)

        await indexedDbStorage()!.get(ItemKey(2))

        expect(await storedIds()).toEqual([['item', ItemKey(2).key]])
      })

      it('should delete the database of the previous versions', async () => {
        await new Promise((resolve) => {
          const opening = indexedDB.open('nano_kit')

          opening.onsuccess = () => {
            opening.result.close()
            resolve(undefined)
          }
        })

        await indexedDbStorage()!.get(ItemKey(1))

        expect((await indexedDB.databases()).map(({ name }) => name)).toEqual(['nano_kit_query'])
      })

      it('should delete the entry of a key', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        await storage.set(ItemKey(2), pack(ItemKey(2)), LIFETIME)
        await storage.delete(ItemKey(1))

        expect(await storedIds()).toEqual([['item', ItemKey(2).key]])
      })

      it('should delete every entry of a shard and none of the shards next to it', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        await storage.set(ItemKey(2), pack(ItemKey(2)), LIFETIME)
        await storage.set(IteKey(1), pack(IteKey(1)), LIFETIME)
        await storage.set(ItemDraftKey(1), pack(ItemDraftKey(1)), LIFETIME)
        await storage.delete(ItemKey)

        expect(await storedIds()).toEqual([['ite', IteKey(1).key], ['itemDraft', ItemDraftKey(1).key]])
      })

      it('should delete every entity of a shard, whatever its identifier is', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemEntity(1), pack(ItemEntity(1)), LIFETIME)
        await storage.set(ItemEntity('1'), pack(ItemEntity('1')), LIFETIME)

        expect(await storedIds()).toHaveLength(2)

        await storage.delete(ItemEntity)

        expect(await storedIds()).toEqual([])
      })

      it('should delete every entry, whatever its shard is', async () => {
        const storage = indexedDbStorage()!

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        await storage.set(ItemEntity(1), pack(ItemEntity(1)), LIFETIME)
        await storage.clear()

        expect(await storedIds()).toEqual([])
      })

      it('should reject when the entries stay because the transaction has failed', async () => {
        const storage = indexedDbStorage()!
        const { clear } = IDBObjectStore.prototype

        await storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        // The transaction fails in place of being committed, when the request has succeeded already
        vi.spyOn(IDBTransaction.prototype, 'commit').mockImplementationOnce(() => {})
        vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementationOnce(function clearAndAbort(this: IDBObjectStore) {
          const request = clear.call(this)

          request.onsuccess = () => this.transaction.abort()

          return request
        })

        await expect(storage.clear()).rejects.toBeNull()
        expect(await storedIds()).toHaveLength(1)
      })

      it('should run the calls in the order they are made in', async () => {
        const storage = indexedDbStorage()!
        const set = storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        const stored = storage.get(ItemKey(1))
        const deleted = storage.delete(ItemKey(1))
        const missing = storage.get(ItemKey(1))

        await Promise.all([set, deleted])

        expect(await stored).not.toBeNull()
        expect(await missing).toBeNull()
      })

      it('should commit a call without waiting for its result', async () => {
        const commit = vi.spyOn(IDBTransaction.prototype, 'commit')
        const storage = indexedDbStorage()!

        // The database is open after that
        await storage.get(ItemKey(1))
        commit.mockClear()
        void storage.set(ItemKey(1), pack(ItemKey(1)), LIFETIME)
        await Promise.resolve()

        // The call is committed for a page that is left right after it, and no test can leave its page
        expect(commit).toHaveBeenCalledTimes(1)
      })

      it('should reject when the database does not open', async () => {
        vi.spyOn(indexedDB, 'open').mockImplementation(() => {
          const request = {
            error: new Error('no database')
          } as unknown as IDBOpenDBRequest

          queueMicrotask(() => request.onerror!(new Event('error')))

          return request
        })

        await expect(indexedDbStorage()!.get(ItemKey(1))).rejects.toThrow('no database')
      })

      it('should be null without IndexedDB', () => {
        vi.stubGlobal('indexedDB', undefined)

        expect(indexedDbStorage()).toBeNull()
      })

      it('should start to empty the storage before the other clients hear of it', async () => {
        const storage = indexedDbStorage()!
        const $channel = signal<CacheChange[] | undefined>()
        const { clear } = client(persistence(storage, LIFETIME), synced($channel))
        const heard = vi.fn()

        listen($channel, heard)
        await storage.get(ItemKey(1))

        const started = vi.spyOn(IDBDatabase.prototype, 'transaction')

        await clear()

        expect(started).toHaveBeenCalledOnce()
        expect(started).toHaveBeenCalledBefore(heard)
      })

      it('should be null when the browser denies IndexedDB', () => {
        const deny = () => {
          throw new DOMException('The operation is insecure.', 'SecurityError')
        }

        vi.stubGlobal('indexedDB', {
          open: deny,
          deleteDatabase: deny
        })

        expect(indexedDbStorage()).toBeNull()
      })

      it('should keep the cache of a client for the next one', async () => {
        const first = client(persistence(indexedDbStorage(), LIFETIME))
        const [$first] = first.query(ItemKey, [1], () => Promise.resolve('item 1'))
        const offFirst = effect(() => {
          $first()
        })

        await waitTasks($first)
        offFirst()

        const { query } = client(persistence(indexedDbStorage(), LIFETIME))
        const fetcher = vi.fn(() => Promise.resolve('new'))
        const [$item] = query(ItemKey, [1], fetcher)
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect($item()).toBe('item 1')
        expect(fetcher).not.toHaveBeenCalled()

        off()
      })

      it('should remember that an answer was revalidated for as long as it keeps the answer', async () => {
        const storage = indexedDbStorage()!
        const first = client(dedupeTime(Infinity), persistence(storage, LIFETIME))
        const [$first] = first.query(ItemKey, [1], () => Promise.resolve('item 1'))
        const offFirst = effect(() => {
          $first()
        })

        await waitTasks($first)
        offFirst()
        client(persistence(storage, LIFETIME)).revalidate(ItemKey(1))
        // Waits for what was stored before it
        await storage.get(ItemKey(1))
        vi.setSystemTime(Date.now() + LIFETIME - 1)

        const { query } = client(persistence(storage, LIFETIME))
        const seen: unknown[] = []
        const [$item] = query(ItemKey, [1], () => Promise.resolve('new'))
        const off = effect(() => {
          seen.push($item())
        })

        await waitTasks($item)

        expect(seen).toEqual([null, 'item 1', 'new'])

        off()
      })
    })
  })
})
