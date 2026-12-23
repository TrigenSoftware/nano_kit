import {
  type Accessor,
  computed,
  onStart,
  signal
} from '@nano_kit/store'
import type { Entry } from '../cache.type.js'
import type {
  ClientExtension,
  QueryClientContext
} from '../context.type.js'
import type { PagesRequestMark } from '../queries/infinite.type.js'
import {
  $status,
  touch
} from '../cache.js'
import { addFn } from '../utils.js'
import type { RefetchingExtension } from './refetching.type.js'

/**
 * Extend the client with the state of everything on screen that is refetched, such as for a common refresh indicator.
 * It only tells the state: queries refetch without it as well.
 * @returns The client extension.
 */
/* @__NO_SIDE_EFFECTS__ */
export function refetching(): ClientExtension<RefetchingExtension> {
  return (ctx, client) => {
    // The queries whose data is observed: the accessors of their entries and their contexts
    const observed = new Map<Accessor<Entry>, QueryClientContext>()
    const $version = signal<unknown>(0)
    const $some = (match: (entry: Entry) => unknown) => computed(() => {
      $version()

      return [...observed].some(([$entry, source]) => {
        const entry = $status($entry())

        // A query that has nothing to show yet has a loading state and an error of its own.
        // While it has no data, it can show an entity
        return match(entry) && (entry.d() ?? source.v(null, () => entry.k!)) !== null
      })
    })

    ctx.q = addFn(ctx.q, ($data, $entry, source) => {
      // An operation asks for nothing by itself
      if (!source.a) {
        onStart($data, () => {
          observed.set($entry, source)
          touch($version)

          return () => {
            observed.delete($entry)
            touch($version)
          }
        })
      }
    })

    // The next page of an infinite query has a loading state and an error of its own as well
    client.$refetching = $some(entry => entry.p && !(entry.p as PagesRequestMark).n)
    client.$refetchFailed = $some(entry => entry.e !== null && !(entry.t as PagesRequestMark).n)
  }
}
