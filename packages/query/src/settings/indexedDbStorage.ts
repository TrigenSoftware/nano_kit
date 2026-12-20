import { noop } from '@nano_kit/store'
import type {
  CacheKey,
  CacheShardKey
} from '../cache.type.js'
import type { StoredRecord } from './indexedDbStorage.type.js'
import type { Storage } from './persistence.type.js'

const DB_NAME = 'nano_kit_query'
const STORE_NAME = 'entries'

/* @__NO_SIDE_EFFECTS__ */
function getId(key: CacheShardKey | CacheKey) {
  return [key.shard, key.key!]
}

function settle<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error!)
  })
}

/**
 * Create a storage for `persistence()` over IndexedDB.
 * The entries whose lifetime has passed are deleted when a storage is created.
 * @returns The storage, `null` where there is no IndexedDB, as on a server, or where the browser denies it.
 */
/* @__NO_SIDE_EFFECTS__ */
export function indexedDbStorage(): Storage | null {
  if (typeof indexedDB === 'undefined') {
    return null
  }

  let opening: IDBOpenDBRequest

  try {
    // The database of the versions before 6, which nothing reads any more. Remove this line in version 7
    indexedDB.deleteDatabase('nano_kit')
    opening = indexedDB.open(DB_NAME)
  } catch {
    // The browser has it, but does not let the page use it, as Firefox with all cookies blocked
    return null
  }

  const connection = settle(opening)
  // Transactions that write to one store run in the order they are made in, so every one of them does
  const run = <T>(request: (store: IDBObjectStore) => IDBRequest<T>) => connection.then(
    db => settle(request(db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME)))
  )

  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE_NAME).createIndex('expires', 'expires')

  // Nobody may ever ask for a key again, so its entry would stay for good
  run(store => store.index('expires').getAllKeys(IDBKeyRange.upperBound(Date.now()))).then(
    ids => ids.forEach((id) => {
      run(store => store.delete(id)).catch(noop)
    })
  ).catch(noop)

  return {
    get: key => run(store => store.get(getId(key)) as IDBRequest<StoredRecord | undefined>).then(
      record => (record && Date.now() < record.expires ? record.entry : null)
    ),
    set: (key, entry, lifetime) => run(store => store.put({
      entry,
      expires: Date.now() + lifetime
    } satisfies StoredRecord, getId(key))),
    delete: key => run(store => store.delete(
      key.key
        ? getId(key)
        // Every key of the shard: an array sorts after any string and any number
        : IDBKeyRange.bound([key.shard], [key.shard, []])
    )),
    // The request succeeds before the transaction does, and only the transaction makes the change last
    clear: () => connection.then(db => new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite')

      transaction.oncomplete = resolve
      transaction.onabort = () => reject(transaction.error!)
      transaction.objectStore(STORE_NAME).clear()
    }))
  }
}
