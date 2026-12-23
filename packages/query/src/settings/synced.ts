import {
  type Accessor,
  type WritableSignal,
  listen
} from '@nano_kit/store'
import type {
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

  return (ctx, client) => {
    // The shards to ask for once the client is active
    let waiting: Set<Shard> | undefined
    let changed: Set<Entry | CacheReset> | undefined
    let sent: CacheChange[] | undefined
    // An answer writes its entry and the ones of its entities, so the changes of one tick go together
    const share = (change: Entry | CacheReset) => {
      if (!changed) {
        changed = new Set()

        queueMicrotask(() => {
          sent = []

          for (const change of changed!) {
            if (!('d' in change)) {
              sent.push(change)
            } else if (!change.z) {
              const packed = $packEntry(ctx, change)

              if (packed) {
                sent.push([...packed, version, change.o])
              }
            }
          }

          changed = undefined
          $channel(sent)
        })
      }

      changed.add(change)
    }
    const shareReset = (reset: QueryClient['invalidate'], drop: boolean): typeof reset => (key) => {
      reset(key)
      share([
        {
          shard: key.shard,
          key: key.key
        },
        drop
      ])
    }
    const $ask = (shard: Shard) => {
      if (!hasActive || $activeOrVersion()) {
        touch(shard.s)
      } else {
        // The signal can outlive the client, as `$pageVisible` does the clients of a server,
        // so it is listened to only while something waits
        if (!waiting) {
          const off = listen($activeOrVersion, () => {
            off()
            waiting!.forEach($ask)
            waiting = undefined
          })

          waiting = new Set()
        }

        waiting.add(shard)
      }
    }

    listen($channel, (changes) => {
      // The signal gives the client its own changes as well
      if (changes !== sent) {
        // A listener runs while the effects are flushed, so the readers see all the changes at once
        changes?.forEach((change) => {
          const [key] = change

          if (key.shard === undefined) {
            return evictAll(ctx.c, $ask)
          }

          const shard = getShard(ctx.c, key.shard)
          const entry = shard.get(key.key!)

          if (change.length === 2) {
            const reset = change[1] ? evict : markStale

            $ask(shard)

            if (!key.key) {
              shard.forEach(reset)
            } else if (entry) {
              reset(entry, key.key, shard)
            }
          } else if (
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

    ctx.h = addFn(ctx.h, (entry) => {
      // A mutation has no key, and a failure brings no data
      if (entry.k && entry.e === null) {
        share(entry)
      }
    })

    client.invalidate = shareReset(client.invalidate, true)
    client.revalidate = shareReset(client.revalidate, false)

    const { clear } = client

    client.clear = () => {
      const cleared = clear()

      // Told after it: the storage is being emptied by then, so nobody finds there what is to go
      share([{}, true])

      return cleared
    }
  }
}
