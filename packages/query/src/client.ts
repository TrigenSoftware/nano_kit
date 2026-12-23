import type {
  Cache,
  CacheDataFacade,
  CacheErrorFacade
} from './cache.type.js'
import type {
  ExtendedClient,
  QueryClient
} from './client.type.js'
import type {
  ClientExtension,
  QueryClientContext
} from './context.type.js'
import {
  $status,
  cacheGetterSetter,
  evict,
  evictAll,
  getEntry,
  getShard,
  markStale,
  resetEntries,
  touch
} from './cache.js'
import { DEFAULTS } from './context.js'
import { query } from './queries/query.js'

/**
 * Create a query client.
 * @param settings - Client settings and extensions.
 * @returns The query client.
 */
/* @__NO_SIDE_EFFECTS__ */
export function client<S extends ClientExtension<never>[]>(...settings: S) {
  // Made over the defaults, not as an object literal that holds them: with a literal V8 can take the clients
  // for long-lived objects and make them in the old generation of the heap, where collecting them costs far more.
  // A server makes a client per request and would spend half of that time collecting garbage
  const ctx = Object.create(DEFAULTS) as QueryClientContext
  const cache: Cache = ctx.c = new Map()
  const self: QueryClient = {
    query: query.bind(ctx),
    $data: cacheGetterSetter<unknown>(
      cache,
      (entry, update, key) => {
        if (update) {
          entry.d(ctx.y(update, entry, key))

          return ctx.h?.(entry)
        }

        return entry.d()
      }
    ) as CacheDataFacade,
    $error: cacheGetterSetter<string | null>(cache, (entry, update) => {
      if (update) {
        entry.e = update(entry.e)

        return touch(entry.s)
      }

      return $status(entry).e
    }) as CacheErrorFacade,
    $loading: key => !!$status(getEntry(getShard(cache, key.shard), key)).p,
    invalidate: key => resetEntries(cache, key, evict),
    revalidate: key => resetEntries(cache, key, markStale),
    clear: () => Promise.resolve(evictAll(cache))
  }

  settings.forEach(setting => setting(ctx, self as never))

  return self as ExtendedClient<QueryClient, S>
}
