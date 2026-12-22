import {
  type Accessor,
  type WritableSignal,
  listen
} from '@nano_kit/store'
import type {
  CacheDataFacade,
  CacheKey,
  CacheShardKey,
  Entry,
  Shard
} from '../cache.type.js'
import type { QueryClient } from '../client.type.js'
import type { ClientExtension } from '../context.type.js'
import type { InfinitePages } from '../queries/infinite.type.js'
import {
  evict,
  evictAll,
  getShard,
  markStale,
  resetEntries,
  touch
} from '../cache.js'
import { addFn } from '../utils.js'
import type {
  CacheChange,
  CacheReset
} from './synced.type.js'
import {
  $packEntry,
  unpackEntry
} from './codec.js'

/* @__NO_SIDE_EFFECTS__ */
function getPagesCount(data: unknown) {
  return (data as InfinitePages<unknown, unknown> | null)?.pages?.length
}

/**
 * Share the changes of the cache with other clients, such as the ones in the other tabs of the app:
 * what one of them loads, writes, invalidates or revalidates changes the keys the others hold.
 * @param $channel - The signal that connects the clients: what is written to it reaches the others,
 * and it takes a new value when one of them has written.
 * @param version - The version of the data format. The data of a client with another version is not taken,
 * while what it invalidates or revalidates is, so change it along with the format.
 * @returns The client setting function.
 */
export function synced(
  $channel: WritableSignal<CacheChange[] | undefined>,
  version?: number | string
): ClientExtension<QueryClient>

/**
 * Share the changes of the cache with other clients, such as the ones in the other tabs of the app:
 * what one of them loads, writes, invalidates or revalidates changes the keys the others hold.
 * @param $channel - The signal that connects the clients: what is written to it reaches the others,
 * and it takes a new value when one of them has written.
 * @param $active - Tells when the client can send requests for what another one has invalidated or revalidated.
 * Until then it waits, and asks only for what the others have not brought meanwhile.
 * What another client has updated without having loaded it always waits for the client to become active again.
 * @param version - The version of the data format. The data of a client with another version is not taken,
 * while what it invalidates or revalidates is, so change it along with the format.
 * @returns The client setting function.
 */
export function synced(
  $channel: WritableSignal<CacheChange[] | undefined>,
  $active: Accessor<boolean>,
  version?: number | string
): ClientExtension<QueryClient>

/* @__NO_SIDE_EFFECTS__ */
export function synced(
  $channel: WritableSignal<CacheChange[] | undefined>,
  $activeOrVersion: Accessor<boolean> | number | string = 0,
  maybeVersion: number | string = 0
): ClientExtension<QueryClient> {
  const hasActive = typeof $activeOrVersion === 'function'
  const version = hasActive ? maybeVersion : $activeOrVersion
  const $active = hasActive ? $activeOrVersion : () => true

  return (ctx, client) => {
    // Set while the client waits to become active
    let off: (() => void) | undefined
    let changed: Set<Entry> | undefined
    let message: CacheChange[] | undefined
    // An answer writes its entry and the ones of its entities, so the changes of one tick go together.
    // The resets go first: the entries are sent as they are by the end of the tick
    const openMessage = () => {
      if (!changed) {
        changed = new Set()
        message = []

        queueMicrotask(() => {
          changed!.forEach((entry) => {
            if (!entry.z) {
              const packed = $packEntry(ctx, entry)

              // An update of what is not loaded here has no data to send: the others can hold it, so they get its key
              message!.push(packed ? [...packed, version, entry.o] : [entry.k!])
            }
          })
          changed = undefined
          $channel(message)
        })
      }

      return message!
    }
    // Without a key it is the reset of the whole cache
    const shareReset = <R>(reset: (key: CacheKey | CacheShardKey) => R, drop: boolean) => (key?: CacheKey | CacheShardKey) => {
      const result = reset(key!)

      // Told after it: a storage is being emptied by then, so nobody finds there what is to go
      openMessage().push([
        {
          shard: key?.shard,
          key: key?.key
        },
        drop
      ] as CacheReset)

      return result
    }
    // The queries on screen ask for what is stale once the client becomes active
    const wait = () => {
      // The signal can outlive the client, as `$pageVisible` does the clients of a server,
      // so it is listened to only while something waits
      off ||= listen($active, (isActive) => {
        if (isActive) {
          off!()
          off = undefined
          ctx.c.forEach(shard => touch(shard.s))
        }
      })
    }
    const $ask = (shard: Shard) => {
      if ($active()) {
        touch(shard.s)
      } else {
        wait()
      }
    }

    listen($channel, (changes) => {
      // The signal gives the client its own changes as well
      if (changes !== message) {
        // A listener runs while the effects are flushed, so the readers see all the changes at once
        changes?.forEach((change) => {
          const [key] = change

          if (key.shard === undefined) {
            return evictAll(ctx.c, $ask)
          }

          if (change.length === 2) {
            return resetEntries(ctx.c, key, change[1] ? evict : markStale, $ask)
          }

          // Another client has updated it without having loaded it. It is not asked for at once:
          // when every client writes the events of a socket, each event would send a request
          if (change.length === 1) {
            return resetEntries(ctx.c, key, markStale, wait)
          }

          const shard = getShard(ctx.c, key.shard)
          const entry = shard.get(key.key!)

          if (
            // A key the client does not hold is left out, or each would hold what all of them have loaded,
            // and so is one it is asking for: its own answer comes later and is newer
            entry
            && change[5] === version
            && (ctx.j ? ctx.j(entry, change[6]) : !entry.p)
          ) {
            const {
              p: request,
              t: dedupedUntil
            } = entry
            const data = entry.d()

            unpackEntry(ctx, entry, change)

            // Fewer pages than are loaded here would cut the list on screen
            const isShorter = getPagesCount(data)! > getPagesCount(entry.d())!

            if (isShorter) {
              entry.d(data)
            } else {
              entry.o = change[6]
            }

            if (request) {
              // Its answer tells when to ask again, and brings a list at its length
              entry.t = dedupedUntil
            } else if (isShorter) {
              $ask(shard)
              markStale(entry)
            }
          }
        })
      }
    })

    ctx.h = addFn(ctx.h, (entry, failed) => {
      // A mutation has no key, and a failure brings no data
      if (entry.k && !failed) {
        openMessage()
        changed!.add(entry)
      }
    })

    client.$data = addFn<Parameters<CacheDataFacade>, unknown>(({ shard, key }) => {
      // Only a write takes a whole shard. It changes the keys that are loaded here, and the others can hold more of them
      if (!key) {
        openMessage().push([
          {
            shard
          }
        ])
      }
    }, client.$data) as CacheDataFacade

    client.invalidate = shareReset(client.invalidate, true)
    client.revalidate = shareReset(client.revalidate, false)
    client.clear = shareReset(client.clear, true)
  }
}
