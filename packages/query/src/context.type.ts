import type {
  Accessor,
  AnyCodec,
  Mountable,
  ReadableSignal
} from '@nano_kit/store'
import type {
  Cache,
  CacheKey,
  Entry
} from './cache.type.js'
import type { AnyRequestContext } from './request.type.js'

/** Called on every error. `stopped` tells whether the request has stopped the propagation of its error. */
export type OnEveryError = (error: unknown, stopped: boolean) => void

/**
 * The context of a client, a query or a mutation. Settings write it,
 * and a query or a mutation with settings of its own gets a child of the client context.
 */
export interface ClientContext<R = unknown> {
  /** Result - The type of the data. It exists only in types. */
  R: R
  /** cache - The cache of the client. */
  c: Cache
  /** noLoadingDedupe - Whether the dedupe by the request in flight is off. */
  l?: boolean
  /** $disabled - Tells whether requests are disabled. */
  w?: Accessor<boolean>
  /** onEveryError - Called on every error. */
  o?: OnEveryError
  /** mapError - Turns an error into the message of the error signals. */
  m(error: unknown): string
  /** $showData - Turns the data of an entry into the data its signal gives. A mutation has no key. */
  v(data: unknown, $key?: Accessor<CacheKey>): unknown
  /** onAnswer - Called with the entry of a request and the answer to it. `latest` tells whether the entry takes the answer. */
  g?(entry: Entry, data: unknown, latest: boolean, req: AnyRequestContext): void
}

/** The context of a client or a query, with what means nothing for a mutation: it has no place in the cache. */
export interface QueryClientContext<P extends unknown[] = unknown[], R = unknown> extends ClientContext<R> {
  /** Params - The type of the parameters. It exists only in types. */
  P: P
  /** manual - Whether requests are sent by hand alone, as the ones of an operation are. */
  a?: boolean
  /** noTimeDedupe - Whether the dedupe by time is off. */
  t?: boolean
  /** dedupeTime - The window in which answers are deduped. */
  d: number
  /** cacheTime - How long fetched data stays valid. Unset, it never expires. */
  e?: number
  /** codec - Encodes the data that leaves the cache for a page or a storage. */
  n?: AnyCodec
  /**
   * onEntryWritten - Called with the entry of a request that has settled, or whose data was written: by hand or as an entity.
   * An effect can write data, so a hook that reads signals is an `action`.
   */
  h?(entry: Entry): void
  /** retry - Called with the entry of a request that has settled and with its error, `undefined` after a success. */
  r?(entry: Entry, error: unknown): void
  /** onSource - Called with a new query or operation: its data signal, the accessor of its entry and its context. */
  q?($data: Mountable<ReadableSignal<unknown>>, $entry: Accessor<Entry>, source: QueryClientContext): void
  /** $findEntry - Looks outside of the cache for an entry that has no data. */
  b?(entry: Entry): void
}

/** A setting of a client, a query or a mutation. One that writes the context of a query does not fit a mutation. */
export type ClientSetting<C extends ClientContext = ClientContext> = (ctx: C) => void

/** A setting of a client that adds members to it. */
export type ClientExtension<E> = (ctx: QueryClientContext, client: E) => void
