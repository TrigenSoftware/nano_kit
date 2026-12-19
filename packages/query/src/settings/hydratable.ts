import {
  type AnyAccessor,
  type Hydrator,
  Hydratables$,
  Hydrator$,
  inject
} from '@nano_kit/store'
import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import {
  getEntry,
  getShard
} from '../cache.js'
import type { PackedEntry } from './codec.type.js'
import {
  $packEntry,
  unpackEntry
} from './codec.js'

const ID = '@nano_kit/query'

/**
 * Hand the cache over from the server to the browser, so what the server has loaded is not asked for again.
 * Without arguments it takes {@link Hydrator$} and {@link Hydratables$} from the injection context.
 * @param hydrator - The hydrator to fill the cache from, `null` to only register the cache for dehydration.
 * @param hydratables - The map to register the cache in, `null` to register it nowhere. It is used when there is no hydrator.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function hydratable(
  hydrator: Hydrator | null = inject(Hydrator$),
  hydratables?: Map<string, AnyAccessor> | null
): ClientSetting<QueryClientContext> {
  return (ctx) => {
    if (hydrator) {
      hydrator.pull(ID, list => (list as PackedEntry[]).forEach((packed) => {
        const [key] = packed
        const entry = getEntry(getShard(ctx.c, key.shard), key)

        unpackEntry(ctx, entry, packed)

        // An error the server rendered is on the page already: it stays as an answer would,
        // rather than is asked again as the page hydrates
        if (entry.e !== null) {
          entry.t = Date.now() + ctx.d
        }
      }))
    } else {
      (hydratables === undefined ? inject(Hydratables$) : hydratables)?.set(ID, () => {
        const list: PackedEntry[] = []

        ctx.c.forEach(shard => shard.forEach((entry) => {
          const packed = $packEntry(ctx, entry)

          // An entry with nothing in it would only take the data of the browser away
          if (entry.d() !== null || entry.e !== null || packed[3]) {
            list.push(packed)
          }
        }))

        return list
      })
    }
  }
}
