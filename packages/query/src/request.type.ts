/** Called with the data of a request that has succeeded. */
export type OnSuccess<T> = (data: T) => void

/** Called with the error of a request that has failed. */
export type OnError = (error: unknown) => void

/** Called with the data or the error of a request, whichever it has settled with. */
export type OnSettled<T> = (data: T | undefined, error: unknown) => void

/** What a request settles with. */
export type RequestOutcome<T> = readonly [data: T | undefined, error: unknown]

/** The context of a request, handed to its fetcher. */
export interface RequestContext<T = unknown> {
  /** previousRequest - The promise of the previous request of the same query or mutation, until this one settles. */
  q?: AnyRequestPromise
  /** aborted - Whether the request is aborted. */
  a?: boolean
  /** abortController - The abort controller, made on demand. */
  c?: AbortController
  /** onSuccess - The success callback. */
  s?: OnSuccess<T>
  /** onError - The error callback. */
  e?: OnError
  /** onSettled - The callback of either outcome. */
  t?: OnSettled<T>
  /** onErrorAdded - Called when an error callback is added: it undoes what was written right before. */
  w?: () => void
  /** stopErrorPropagation - Whether the propagation of the error is stopped. */
  x?: boolean
}

/**
 * A request of any query or mutation. Data only goes into the callbacks of a request, so one of `never` takes the place of any.
 * @internal
 */
export type AnyRequestContext = RequestContext<never>

/**
 * The promise of any request: whatever the data is, the context of the request takes it.
 * @internal
 */
export interface AnyRequestPromise extends Promise<RequestOutcome<unknown> | undefined> {
  /** requestContext - The context of the request, unless no request was sent. */
  z?: AnyRequestContext
}

/** The promise of a call. It gives nothing when no request was sent or the request was aborted. */
export interface RequestPromise<T> extends Promise<RequestOutcome<T> | undefined> {
  /** requestContext - The context of the request, unless no request was sent. */
  z?: RequestContext<T>
}
