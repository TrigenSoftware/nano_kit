import type { AnyCodec } from '@nano_kit/store'
import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import { touch } from '../cache.js'
import type {
  KnownEntry,
  PackedEntry
} from './codec.type.js'

/**
 * The place of `dedupedUntil` in a packed entry.
 * @internal
 */
export const DEDUPED_UNTIL = 3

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
 * @param error - The error of the entry when it goes from a server to its page. A storage and other clients get none:
 * an error stays in its own tab.
 * @returns The packed entry, stale when it has no answer. Nothing when there has never been anything in it,
 * as after an update of a key that is not loaded: it would only take away the data that is out there.
 */
/* @__NO_SIDE_EFFECTS__ */
export function $packEntry({ n: codec }: QueryClientContext, entry: KnownEntry, error: string | null = null) {
  const data = entry.d()
  // A failure is no answer, whatever time `hydratable()` has given it. A request in place of the time is no number
  const dedupedUntil = entry.e === null && +entry.t || 0

  entry.j ||= data !== null || error !== null || dedupedUntil > 0

  return entry.j && [
    entry.k!,
    // `null` is no data: a codec takes it only when it decodes
    codec && data !== null ? codec.encode(data) : data,
    error,
    dedupedUntil,
    entry.x
  ] as const satisfies PackedEntry
}

/**
 * Write a packed entry over the one in the cache.
 * @internal
 */
export function unpackEntry(
  { n: codec }: QueryClientContext,
  entry: KnownEntry,
  [, data, error, dedupedUntil, expiresAt]: readonly [...PackedEntry, ...unknown[]]
) {
  entry.d(codec ? codec.decode(data) : data)
  entry.j = data !== null
  entry.e = error
  entry.t = dedupedUntil ?? Infinity
  entry.x = expiresAt ?? NaN
  touch(entry.s)
}
