import {
  type WritableSignal,
  batch,
  nextValue,
  signal
} from '@nano_kit/store'
import type {
  Cache,
  CacheKey,
  CacheKeyBuilder,
  CacheKeyId,
  CacheShardKey,
  Entry,
  EntryAccessor,
  NewData,
  RevertData,
  Shard
} from './cache.type.js'

/**
 * Every cache key builder there is, for `eachKeyBuilder`.
 * @internal
 */
export const builders: CacheShardKey[] = []

/**
 * Create a query cache key builder.
 * @param name - The cache shard name.
 * @param filter - Optional filter to process parameters before building the key.
 * @returns The cache key builder.
 */
/* @__NO_SIDE_EFFECTS__ */
export function queryKey<P extends unknown[], R>(
  name: string,
  filter?: (params: Partial<P>) => unknown[]
) {
  const builder = ((...params: Partial<P>) => {
    const values = filter ? filter(params) : params

    if (import.meta.env.DEV) {
      for (const value of values) {
        const type = typeof value

        if (type === 'function' || type === 'symbol') {
          console.warn(`[nano_kit/query] A "${name}" cache key parameter is a ${type}: it serializes to null in the key, filter it out or map it to a serializable value`)
        }
      }
    }

    return {
      shard: name,
      key: JSON.stringify(values),
      params
    }
  }) as CacheKeyBuilder<P, R>

  builder.shard = name
  builders.push(builder)

  return builder
}

/**
 * Call back with every cache key builder there is, in one batch.
 * @param callback - The callback, called with a cache key builder: the key of its whole shard.
 */
export function eachKeyBuilder(callback: (key: CacheShardKey) => void) {
  batch(() => builders.forEach(builder => callback(builder)))
}

/**
 * Move a version, so its readers look at what it stands for again.
 * @internal
 */
export function touch($version?: WritableSignal<unknown>) {
  // An empty array is the cheapest value that equals no other
  $version?.([])
}

/**
 * @internal
 * @returns A new entry.
 */
/* @__NO_SIDE_EFFECTS__ */
export function createEntry(key?: CacheKey): Entry {
  return {
    k: key,
    d: signal<unknown>(null),
    e: null,
    p: undefined,
    t: 0,
    x: NaN
  }
}

/**
 * @internal
 * @returns The shard of the cache, made if there is none.
 */
export function getShard(cache: Cache, name: string) {
  let shard = cache.get(name)

  if (!shard) {
    cache.set(name, shard = new Map() as Shard)
    shard.s = signal<unknown>(0)
  }

  return shard
}

/**
 * @internal
 * @returns The entry of the key in its shard, made if there is none.
 */
export function getEntry(shard: Shard, key: CacheKey) {
  let entry = shard.get(key.key)

  if (!entry) {
    shard.set(key.key, entry = createEntry(key))
  }

  return entry
}

/**
 * Read an entry along with the version of its error and its loading state.
 * @internal
 * @returns The entry.
 */
export function $status(entry: Entry) {
  (entry.s ||= signal<unknown>(0))()

  return entry
}

/**
 * Mark the entry as stale: whoever shows it asks again, and the answer to a request in flight leaves it stale.
 * The entry is loading until that request settles or another one takes its place, so there is no gap between the two.
 * @internal
 */
export function markStale(entry: Entry) {
  entry.t = 0
  touch(entry.s)
}

/**
 * Take the entry out of its shard. Its readers find it marked and take the entry that comes in its place.
 * @internal
 */
export function evict(entry: Entry, key: CacheKeyId, shard: Shard) {
  shard.delete(key)
  entry.z = true
  markStale(entry)
  // A value no entry holds: it wakes the readers whatever the data was, and lets the data go
  entry.d(entry)
}

/**
 * Take out of the cache every entry that has nothing to show and that nothing shows: its data has expired
 * or never came, no request of it is in flight, and no query, no computed and no effect reads its signals.
 * @internal
 * @param keep - The entry that stays in any case.
 */
export function $evictUnused(cache: Cache, now: number, keep: Entry) {
  cache.forEach(shard => shard.forEach((entry, key) => {
    if (
      (entry.x ? now >= entry.x : entry.d() === null)
      && entry !== keep
      && !entry.p
      && !entry.d.node.subs
      && !entry.s?.node.subs
    ) {
      evict(entry, key, shard)
    }
  }))
}

/**
 * Take every entry out of the cache. All the queries on screen hear of it before any reader of the entries does,
 * so a reader of several shards sees no gap between the requests either.
 * @internal
 * @param ask - Tells the queries on screen that show a shard to ask again.
 */
export function evictAll(cache: Cache, ask = (shard: Shard) => touch(shard.s)) {
  batch(() => {
    cache.forEach(ask)
    cache.forEach(shard => shard.forEach(evict))
  })
}

/**
 * Reset the entry of the key, if there is one, or every entry of the shard.
 * The queries on screen hear of it once and before the readers of the entries do: one that asks again is loading
 * by the time they look, so they see no gap between the requests.
 * @internal
 * @param reset - Resets an entry: `markStale` or `evict`.
 * @param ask - Tells the queries on screen that show the shard to ask again.
 */
export function resetEntries(
  cache: Cache,
  key: Pick<CacheKey | CacheShardKey, 'shard' | 'key'>,
  reset: (entry: Entry, key: CacheKeyId, shard: Shard) => void,
  ask = (shard: Shard) => touch(shard.s)
) {
  const shard = getShard(cache, key.shard)

  batch(() => {
    const entry = shard.get(key.key!)

    ask(shard)

    // A key of one entry is never empty
    if (!key.key) {
      shard.forEach(reset)
    } else if (entry) {
      reset(entry, key.key, shard)
    }
  })
}

/**
 * The getter and setter of one value of cached entries.
 * A write to a key builder reaches every entry of its shard, and gives the function that reverts it.
 * @internal
 * @param $value - Reads the value of an entry, or updates it with a function of the current one.
 * @returns The getter and setter.
 */
/* @__NO_SIDE_EFFECTS__ */
export function cacheGetterSetter<T>(
  cache: Cache,
  $value: EntryAccessor<T>
) {
  return (
    key: CacheKey | CacheShardKey,
    value?: NewData<unknown[], T>,
    undo?: RevertData<T>
  ) => {
    const shard = getShard(cache, key.shard)
    // Both a read and a write make the entry of their key. Only a write takes a whole shard, which has no key
    const entry = key.key && getEntry(shard, key)

    if (value === undefined) {
      return $value(entry as Entry)
    }

    const reverts: (() => void)[] = []
    const write = (entry: Entry) => {
      let prev: T

      $value(entry, current => nextValue(prev = current, value, (key as CacheKey).params || entry.k!.params), key)
      // The entry is taken from the shard again: a revert brings back an entry invalidated since
      reverts.push(() => $value(getEntry(shard, entry.k!), current => (undo ? undo(current, prev) : prev)))
    }

    batch(() => (entry ? write(entry) : shard.forEach(write)))

    return () => batch(() => reverts.forEach(revert => revert()))
  }
}
