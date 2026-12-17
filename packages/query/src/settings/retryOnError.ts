import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import {
  markStale,
  resetEntries
} from '../cache.js'
import type {
  CalcRetryDelay,
  RetriedEntry
} from './retryOnError.type.js'

const BASE_DELAY = 2_000
const MAX_EXPONENT = 8

/**
 * The default delay of a retry: an exponential backoff with a jitter, so that clients do not come back all at once.
 * @param count - How many requests of the key have failed in a row.
 * @returns The delay in milliseconds.
 */
/* @__NO_SIDE_EFFECTS__ */
export function defaultCalcRetryDelay(count: number) {
  return (Math.random() + 0.5) * BASE_DELAY * 2 ** Math.min(count, MAX_EXPONENT)
}

/**
 * Retry failed queries: after a delay the key is revalidated, unless it has been asked for since.
 * @param calcRetryDelay - Gives the delay of a retry, an exponential backoff by default.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function retryOnError(
  calcRetryDelay: CalcRetryDelay = defaultCalcRetryDelay
): ClientSetting<QueryClientContext> {
  return (ctx) => {
    ctx.r = (entry: RetriedEntry, error) => {
      const {
        k: key,
        t: request
      } = entry

      // The entry of a mutation has no key to ask for, and a stale entry is asked for again without a retry
      if (error === undefined) {
        entry.c = 0
      } else if (key && request) {
        setTimeout(() => {
          if (entry.t === request) {
            resetEntries(ctx.c, key, markStale)
          }
        }, calcRetryDelay(entry.c = (entry.c || 0) + 1, error))
      }
    }
  }
}
