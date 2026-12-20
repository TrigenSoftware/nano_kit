import {
  action,
  batch,
  effect,
  noop,
  onStart,
  task
} from '@nano_kit/store'
import type { Entry } from '../cache.type.js'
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
  Storage,
  StoredEntry
} from './persistence.type.js'
import {
  $packEntry,
  unpackEntry
} from './codec.js'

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
      invalidate,
      clear
    } = client
    const store = action((entry: Entry) => {
      // A mutation has no key, a failure brings no data, and the entry of an invalidated key is out of the storage
      if (entry.k && entry.e === null && !entry.z) {
        storage.set(entry.k, [...$packEntry(ctx, entry), version], lifetime).catch(noop)
      }
    })
    // Finds an entry in the storage, once. Only a query that asks by itself waits for that
    const $find = (entry: StoredEntry, query?: QueryClientContext) => {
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

      void task(entry.d, storage.get(key).catch(noop).then(packed => batch(() => {
        const now = Date.now()
        const {
          p: request,
          t: dedupedUntil
        } = entry

        // Data written since is newer, and so is an answer that has brought none
        if (packed?.[5] === version && entry.d() === null && (request || !dedupedUntil)) {
          // Data the codec cannot decode any more is the same as none: the query asks for it
          try {
            unpackEntry(ctx, entry, packed)
          } catch {}

          if (now >= entry.x) {
            entry.d(null)
          }

          // It was asked for since
          if (dedupedUntil !== search) {
            entry.t = dedupedUntil
          }
        }

        if (request === search) {
          entry.p = undefined

          if (query!.t || !(now < (entry.t as number))) {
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

    client.invalidate = (key) => {
      storage.delete(key).catch(noop)
      invalidate(key)
    }

    // The storage goes first: the queries on screen look there again as soon as the cache is empty
    client.clear = () => Promise.all([storage.clear(), clear()])
  }
}
