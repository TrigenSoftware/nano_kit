import {
  action,
  batch,
  effect,
  noop,
  onStart,
  task
} from '@nano_kit/store'
import type {
  CacheDataFacade,
  CacheKey,
  CacheKeyId,
  CacheShardKey,
  RevertData
} from '../cache.type.js'
import type { QueryClient } from '../client.type.js'
import type {
  ClientExtension,
  QueryClientContext
} from '../context.type.js'
import {
  getShard,
  markStale,
  touch
} from '../cache.js'
import { addFn } from '../utils.js'
import type {
  PersistedEntry,
  Storage,
  StorageEntry
} from './persistence.type.js'
import {
  DEDUPED_UNTIL,
  $packEntry,
  unpackEntry
} from './codec.js'

// The place of `storedAt` in an entry of a storage
const STORED_AT = 6

/**
 * Get the key of the empty entry that is stored when a key or a whole shard is revalidated: what was stored before it
 * is stale. It lies in the same shard, so it is deleted along with the rest.
 * @returns The key. No query has the same one: theirs are JSON arrays.
 */
/* @__NO_SIDE_EFFECTS__ */
function getRevalidationKey(shard: string, key: CacheKeyId = '') {
  return {
    shard,
    key: `@revalidated${key}`,
    params: [] as unknown[]
  } as CacheKey
}

/**
 * Keep the cache in a storage, so its data is there after the page is loaded again.
 * A query looks for its key in the storage before it asks for it, and asks at once only when its answers are not deduped.
 * @param storage - The storage, `null` to keep the cache nowhere.
 * @param lifetime - How long the storage keeps an entry in milliseconds.
 * @param version - The version of the data format. An entry stored under another version is not shown,
 * so change it along with the format.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function persistence(
  storage: Storage | null,
  lifetime: number,
  version: number | string = 0
): ClientExtension<QueryClient> {
  return (ctx, client) => {
    if (!storage) {
      return
    }

    const {
      $data,
      invalidate,
      revalidate,
      clear
    } = client
    // The stored data stays, and the queries that find it ask for it again, unless it is younger than `age` milliseconds
    const revalidateStored = (key: CacheKey | CacheShardKey, age = 0) => {
      const revalidationKey = getRevalidationKey(key.shard, key.key)

      storage.set(revalidationKey, [revalidationKey, null, null, 0, null, version, Date.now() - age], lifetime).catch(noop)
    }
    const getStored = async (key: CacheKey) => {
      const packed = await storage.get(key)

      // What is not deduped any more is asked for in any case
      if (packed && Date.now() < (packed[DEDUPED_UNTIL] ?? Infinity)) {
        const revalidations = await Promise.all([
          storage.get(getRevalidationKey(key.shard, key.key)),
          storage.get(getRevalidationKey(key.shard))
        ])

        // The answer can be older when both are of one millisecond, and when it has no time: the earlier versions of the package left it out
        if (revalidations.some(revalidation => revalidation && !(packed[STORED_AT]! > revalidation[STORED_AT]!))) {
          return packed.with(DEDUPED_UNTIL, 0) as unknown as StorageEntry
        }
      }

      return packed
    }
    const store = action((entry: PersistedEntry) => {
      const { k: key } = entry

      // A mutation has no key, a failure brings no data, and the entry of an invalidated key is out of the storage
      if (key && entry.e === null && !entry.z) {
        const packed = $packEntry(ctx, entry)

        if (packed) {
          storage.set(key, [...packed, version, Date.now()], lifetime).catch(noop)
        } else {
          // The stored data lacks this update
          entry.m = true
          revalidateStored(key)
        }
      }
    })
    // Finds an entry in the storage, once. Only a query that asks by itself waits for that
    const $find = (entry: PersistedEntry, query?: QueryClientContext) => {
      const { k: key } = entry

      if (!key || entry.l || entry.t || entry.d() !== null) {
        return
      }

      const search = {}

      entry.l = true

      if (query) {
        entry.p = entry.t = search
        touch(entry.s)
      }

      void task(entry.d, getStored(key).catch(noop).then(packed => batch(() => {
        const now = Date.now()
        const {
          p: request,
          t: dedupedUntil
        } = entry

        if (
          packed?.[5] === version
          // Expired data is the same as none
          && (!packed[4] || now < packed[4])
          // Data written since is newer, and so is an answer that has brought none
          && entry.d() === null
          && (request || !dedupedUntil)
        ) {
          // Data the codec cannot decode any more is the same as none: the query asks for it
          try {
            unpackEntry(ctx, entry, packed)
          } catch {}

          // It was asked for since
          if (dedupedUntil !== search) {
            entry.t = dedupedUntil
          }
        }

        if (request === search) {
          entry.p = undefined

          if (query!.t || entry.m || !(now < (entry.t as number))) {
            touch(getShard(ctx.c, key.shard).s)
            markStale(entry)
          }
        }
      })))
    }

    ctx.b = $find
    ctx.h = addFn(ctx.h, store)
    ctx.q = addFn(ctx.q, ($data, $entry, source) => {
      onStart($data, () => effect(() => $find($entry(), source.a ? undefined : source)))
    })

    client.$data = ((key: CacheKey | CacheShardKey, value: unknown, undo?: RevertData<unknown>) => {
      // Only a write takes a whole shard. The stored data of the keys that are not loaded lacks it.
      // The one of the loaded keys is stored again right away, in the same millisecond, and stays fresh
      if (!key.key) {
        revalidateStored(key, 1)
      }

      return $data(key, value, undo)
    }) as CacheDataFacade

    client.invalidate = (key) => {
      storage.delete(key).catch(noop)
      invalidate(key)
    }

    client.revalidate = (key) => {
      revalidateStored(key)
      revalidate(key)
    }

    // The storage goes first: the queries on screen look there again as soon as the cache is empty
    client.clear = () => Promise.all([storage.clear(), clear()])
  }
}
