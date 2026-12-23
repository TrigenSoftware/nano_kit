import { vi } from 'vitest'
import { STORE_UNMOUNT_DELAY } from '@nano_kit/store'
import type { CacheShardKey } from './cache.type.js'
import type { ClientContext } from './context.type.js'

export const fetchItem = (id: number) => Promise.resolve(`item ${id}`)

/**
 * @returns A fetcher whose requests the test settles by hand.
 */
export function manualFetcher<T = string>() {
  const requests: {
    id: number
    resolve(data: T): void
    reject(error: unknown): void
  }[] = []
  const fetcher = vi.fn((id: number) => new Promise<T>((resolve, reject) => {
    requests.push({
      id,
      resolve,
      reject
    })
  }))

  return {
    requests,
    fetcher
  }
}

/**
 * @returns A setting, and the function that tells which keys of a shard the cache of its client holds.
 */
export function cacheKeys() {
  let ctx: ClientContext

  return [
    (client: ClientContext) => {
      ctx = client
    },
    (key: CacheShardKey) => [...ctx.c.get(key.shard)?.keys() ?? []]
  ] as const
}

/** Stops observing and lets the debounced unmount happen. Needs fake timers. */
export function unmount(off: () => void) {
  off()
  vi.advanceTimersByTime(STORE_UNMOUNT_DELAY)
}
