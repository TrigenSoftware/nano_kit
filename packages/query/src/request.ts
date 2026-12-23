import {
  type ReadableSignal,
  batch,
  task
} from '@nano_kit/store'
import type { Entry } from './cache.type.js'
import type { QueryClientContext } from './context.type.js'
import type {
  AnyRequestContext,
  AnyRequestPromise,
  OnError,
  OnSettled,
  OnSuccess,
  RequestContext,
  RequestOutcome,
  RequestPromise
} from './request.type.js'
import { touch } from './cache.js'
import { addFn } from './utils.js'

/**
 * Add a success callback to the request.
 * @param ctx - The request context.
 * @param fn - The success callback.
 */
export function onSuccess<T>(ctx: RequestContext<T>, fn: OnSuccess<T>) {
  ctx.s = addFn(ctx.s, fn)
}

/**
 * Add an error callback to the request.
 * @param ctx - The request context.
 * @param fn - The error callback.
 */
export function onError<T>(ctx: RequestContext<T>, fn: OnError) {
  ctx.e = addFn(ctx.e, fn)
  ctx.w?.()
}

/**
 * Add a callback of either outcome to the request.
 * @param ctx - The request context.
 * @param fn - The settled callback.
 */
export function onSettled<T>(ctx: RequestContext<T>, fn: OnSettled<T>) {
  ctx.t = addFn(ctx.t, fn)
}

/**
 * Mark the error of the request as stopped: `onEveryError` is told so.
 * @param ctx - The request context.
 */
export function stopErrorPropagation<T>(ctx: RequestContext<T>) {
  ctx.x = true
}

/* @__NO_SIDE_EFFECTS__ */
function getAbortController<T>(ctx: RequestContext<T>) {
  return ctx.c ||= new AbortController()
}

/**
 * Get the abort signal of the request, to pass on to `fetch`.
 * @param ctx - The request context.
 * @returns The abort signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function abortSignal<T>(ctx: RequestContext<T>) {
  return getAbortController(ctx).signal
}

/**
 * Abort the request: it writes nothing and calls nothing back, whatever it settles with.
 * @param request - The request context, or the promise a call of a mutation has given.
 */
export function abort(request: AnyRequestContext | AnyRequestPromise) {
  const ctx = (request as AnyRequestPromise).z || request as AnyRequestContext

  ctx.a = true
  getAbortController(ctx).abort()
}

/**
 * Abort the previous request of the same query or mutation, if it has one.
 * @param ctx - The request context.
 */
export function abortPrevious<T>(ctx: RequestContext<T>) {
  if (ctx.q) {
    abort(ctx.q)
  }
}

/**
 * Get the promise of the previous request to wait for it, so requests go one after another.
 * It never rejects: it resolves with the outcome of the previous request, or with nothing if that request was aborted.
 * @param ctx - The request context.
 * @returns The promise of the previous request of the same query or mutation, `undefined` if there is none.
 */
/* @__NO_SIDE_EFFECTS__ */
export function previous<T>(ctx: RequestContext<T>) {
  return ctx.q as Promise<RequestOutcome<T> | undefined> | undefined
}

/**
 * Give a call the usual promise back: it resolves with the data and rejects with the error the request has failed with.
 * A call that has sent no request, or whose request was aborted, resolves with nothing.
 * @param request - What the call of a mutation, of an operation or of `fetchNext` has returned.
 * @returns A promise of the data.
 */
export function unwrap<T>(request: Promise<RequestOutcome<T> | undefined>) {
  return request.then(([data, error] = [] as never) => {
    if (error !== undefined) {
      throw error
    }

    return data
  })
}

/**
 * Track a request in the entry: it is loading until the request settles, and the answer is written to it.
 * Only the last request of an entry writes it: the answer of one that a revalidation has replaced is dropped.
 * When nobody has asked again, the answer is written, and the entry stays stale.
 * @internal
 * @param ctx - The context of the query or the mutation.
 * @param $data - The signal the request is a task of.
 * @param entry - The entry.
 * @param req - The context of the request.
 * @param response - What the fetcher has given.
 * @returns The promise of the outcome.
 */
export function trackRequest<R>(
  ctx: QueryClientContext,
  $data: ReadableSignal<R | null>,
  entry: Entry,
  req: RequestContext<R>,
  response: Promise<R>
) {
  const settle = (data?: R, error?: unknown, failed?: boolean) => batch(() => {
    const latest = entry.p === req

    // The chain holds only requests in flight, so it does not grow
    req.q = undefined

    if (latest) {
      entry.p = undefined
      // The readers look once the batch is over, when the rest is written as well
      touch(entry.s)
    }

    // An aborted request writes nothing and tells nobody
    if (req.a) {
      return
    }

    if (latest) {
      if (failed) {
        entry.e = ctx.m(error)
      } else {
        const now = Date.now()

        entry.d(ctx.y(data, entry, req))
        // An entry marked as stale since the request was sent stays so
        entry.t &&= now + ctx.d
        // Without a cache time it is NaN: the data never expires
        entry.x = now + ctx.e!
      }

      ctx.h?.(entry, failed)
      ctx.r?.(entry, error)
    }

    if (!failed) {
      ctx.g?.(entry, data, latest, req)
    }

    req.t?.(data, error)

    if (failed) {
      req.e?.(error)
      ctx.o?.(error, !!req.x)
    } else {
      req.s?.(data!)
    }

    return [data, error] as const
  })

  // Goes first, so whoever waits for the response hears of it before the callbacks of the request do
  ctx.i?.(entry, req, response)

  // The server waits for the tasks of the data it renders
  const promise: RequestPromise<R> = task($data, response.then(settle, error => settle(undefined, error, true)))

  entry.p = entry.t = req
  entry.e = null
  touch(entry.s)

  promise.z = req

  return promise
}
