import type { Entry } from '../cache.type.js'

/** Gives the delay of a retry in milliseconds, by how many requests of the key have failed in a row and by the last error. */
export type CalcRetryDelay = (count: number, error: unknown) => number

/**
 * What `retryOnError` adds to a cache entry.
 * @internal
 */
export interface RetriedEntry extends Entry {
  /** failureCount - How many requests of the entry have failed in a row. */
  c?: number
}
