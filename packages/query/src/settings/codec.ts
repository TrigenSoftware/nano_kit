import type { AnyCodec } from '@nano_kit/store'
import type { Entry } from '../cache.type.js'
import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import { touch } from '../cache.js'
import type { PackedEntry } from './codec.type.js'

/**
 * Encode the cached data when it leaves the cache for a page or a storage, and decode it on the way back.
 * Put it before `hydratable()`, which fills the cache at once.
 * @param codec - The codec of the data.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function codec(codec: AnyCodec): ClientSetting<QueryClientContext> {
  return ctx => ctx.n = codec
}

/**
 * Pack an entry to take it out of the cache.
 * @internal
 * @returns The packed entry, stale when it has no answer.
 */
/* @__NO_SIDE_EFFECTS__ */
export function $packEntry({ n: codec }: QueryClientContext, entry: Entry) {
  const data = entry.d()

  return [
    entry.k!,
    // `null` is no data: a codec takes it only when it decodes
    codec && data !== null ? codec.encode(data) : data,
    entry.e,
    // A request in its place is no number
    +entry.t || 0,
    entry.x
  ] as const satisfies PackedEntry
}

/**
 * Write a packed entry over the one in the cache.
 * @internal
 */
export function unpackEntry(
  { n: codec }: QueryClientContext,
  entry: Entry,
  [, data, error, dedupedUntil, expiresAt]: PackedEntry
) {
  entry.d(codec ? codec.decode(data) : data)
  entry.e = error
  entry.t = dedupedUntil ?? Infinity
  entry.x = expiresAt ?? NaN
  touch(entry.s)
}
