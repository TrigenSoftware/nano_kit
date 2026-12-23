import type { Entry } from '../cache.type.js'
import type { QueryClientContext } from '../context.type.js'
import type { PagesRequestMark } from '../queries/infinite.type.js'
import type { AnyRequestContext } from '../request.type.js'

/**
 * The time of the data: when the request that has brought it was sent, or when it was written.
 * @internal
 */
export type DataTime = readonly [time: number, written?: boolean]

/**
 * What `revalidateOnRace` adds to a cache entry.
 * @internal
 */
export interface RacedEntry extends Entry {
  /** dataTime - The time of the data in the entry. The other clients are told of it. */
  o?: DataTime
  /** writtenAt - The time of the last write, here or in another client. */
  f?: number
  /** savedAt - The time the last mutation that has written the data was over at. */
  g?: number
  /** heldBy - The mutations in flight that have written the data before their requests: the entries that wait for each. */
  w?: Set<Set<RacedEntry>>
  /** repeat - Whether the next request repeats one whose answer was older. */
  r?: boolean
}

/**
 * What `revalidateOnRace` adds to the context of a request.
 * @internal
 */
export interface RacedRequestContext extends AnyRequestContext, PagesRequestMark {
  /** sentBy - The context of the query. A mutation leaves none. */
  u?: RacedClientContext
  /** sentAt - The time the request was sent at. */
  f?: number
  /** repeat - Whether the key is not asked for again when the answer is older: this is a repeat, or one was sent already. */
  r?: boolean
}

/**
 * What `revalidateOnRace` adds to the context of a client or a query.
 * @internal
 */
export interface RacedClientContext extends QueryClientContext {
  /** keepWritten - Whether what is written stays when an older answer comes. */
  u?: boolean
}
