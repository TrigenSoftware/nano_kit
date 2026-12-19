import {
  type AnyAccessor,
  effectScope,
  listen,
  onStart
} from '@nano_kit/store'
import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import {
  markStale,
  resetEntries
} from '../cache.js'
import { addFn } from '../utils.js'

/**
 * Revalidate a query when any of the conditions becomes true, or changes to another truthy value.
 * The conditions are listened to while the data of the query is observed.
 * @param conditions - The reactive conditions.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function revalidateOn(...conditions: AnyAccessor[]): ClientSetting<QueryClientContext> {
  return (ctx) => {
    ctx.q = addFn(ctx.q, ($data, $entry, source) => {
      const $revalidate = (condition: unknown) => {
        const { k: key } = $entry()

        // A skipped query has no key
        if (condition && key) {
          resetEntries(ctx.c, key, markStale)
        }
      }

      // What is asked by hand alone is not asked again by a condition
      if (!source.a) {
        onStart($data, () => effectScope(() => {
          conditions.forEach($condition => listen($condition, $revalidate))
        }))
      }
    })
  }
}
