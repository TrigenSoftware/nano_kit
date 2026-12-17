import {
  $get,
  action,
  computed,
  effect,
  mountable,
  onStart
} from '@nano_kit/store'
import type {
  CacheKeyBuilder,
  Entry
} from '../cache.type.js'
import type { QueryClientContext } from '../context.type.js'
import type { RequestPromise } from '../request.type.js'
import {
  $status,
  createEntry,
  getEntry,
  getShard
} from '../cache.js'
import { trackRequest } from '../request.js'
import type { SignalishParams } from './params.type.js'
import type {
  QueryContext,
  QueryResult
} from './query.type.js'
import { SKIP } from './params.js'

/**
 * What a query, an infinite query and an operation are made of: the signals over the entry of the current key,
 * and the function that requests that entry. Unless the context is manual, the entry is requested by itself as well,
 * while its data is observed.
 * @internal
 * @param ctx - The context of the client, with the settings of the query or the operation.
 * @param buildKey - The cache key builder.
 * @param params - The signal parameters of the key.
 * @param fn - The fetcher, called with the parameters of the key, the ones of the call and the context of the request.
 * @returns The signals, the request function and the accessor of the entry. The request function takes the time
 * to compare the dedupe window and the cache time with, and gives nothing when no request is to be sent.
 */
/* @__NO_SIDE_EFFECTS__ */
export function createSource<P extends unknown[], E extends unknown[], R>(
  ctx: QueryClientContext,
  buildKey: CacheKeyBuilder<P, R>,
  params: SignalishParams<P>,
  fn: (...args: [...P, ...E, queryCtx: QueryContext<P, R>]) => Promise<R>
) {
  const shard = getShard(ctx.c, buildKey.shard)
  // The entry of the current key
  let current: Entry
  // The last request, whatever its key
  let last: RequestPromise<R> | undefined
  // The key finds the entry as well, so the signals over it read it with no lookup.
  // A skipped query has an entry of its own, with no key and out of the cache
  const $key = computed(() => {
    const values = params.map($get)
    const skipped = values.includes(SKIP)
    const key = buildKey(...(skipped ? [] : values) as Partial<P>)

    current = skipped ? createEntry() : getEntry(shard, key)

    return key
  })
  // The entry taken out of the cache is marked: whoever shows it takes the one that comes in its place
  const $entry = () => {
    const key = $key()

    return current.z ? current = getEntry(shard, key) : current
  }
  const $data = mountable(computed(() => ctx.v($entry().d(), $key) as R | null))
  const request = action((now: number, ...extraParams: E): RequestPromise<R> | undefined => {
    const entry = $entry()

    if (
      ctx.w?.()
      || !entry.k
      // Deduped by the request in flight, unless the entry is stale
      || !ctx.l && entry.p && entry.t
      // Deduped by the answer
      || !ctx.t && now < (entry.t as number)
    ) {
      return
    }

    // The parameters a key filter leaves out can differ: the entry takes the ones it is asked with last
    const key = entry.k = $key()
    // The context of a request is its key along with the request before it
    const req: QueryContext<P, R> = {
      ...key,
      q: last
    }

    last = trackRequest(ctx, $data, entry, req, fn(...key.params, ...extraParams, req))

    // By now the entry is loading, so its readers see no gap
    if (now >= entry.x) {
      entry.d(null)
    }

    return last
  })

  // Comes first: what looks for the entry elsewhere does it before the query asks
  ctx.q?.($data, $entry, ctx)

  if (!ctx.a) {
    onStart($data, () => {
      // What has been asked for last: a key, or `true` while the requests are disabled
      let asked: unknown

      return effect(() => {
        const entry = $entry()

        shard.s()

        // Asks for a key once, when it is shown or enabled, and again when the entry is stale
        if (asked !== (asked = ctx.w?.() || $key()) || !entry.t) {
          // A request that is sent by itself takes no extra parameters
          void (request as unknown as (now: number) => unknown)(Date.now())
        }
      })
    })
  }

  const signals: QueryResult<P, R> = [
    $data,
    computed(() => $status($entry()).e),
    computed(() => !!$status($entry()).p),
    $key
  ]

  return [
    signals,
    request,
    $entry
  ] as const
}
