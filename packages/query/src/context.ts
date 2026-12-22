import {
  type Accessor,
  action
} from '@nano_kit/store'
import type {
  ClientSetting,
  OnEveryError,
  QueryClientContext
} from './context.type.js'
import { $evictUnused } from './cache.js'
import { addFn } from './utils.js'

/** The default window in which answers are deduped. */
export const DEFAULT_DEDUPE_TIME = 4_000

/**
 * What the context of every client is made over.
 * @internal
 */
export const DEFAULTS: Partial<QueryClientContext> = {
  d: DEFAULT_DEDUPE_TIME,
  m: error => (error as Error | undefined)?.message ?? error as string,
  v: data => data,
  y: data => data
}

/**
 * Make the context of a query or a mutation over the one of the client, for its settings to write.
 * @internal
 * @returns The context, the one of the client when there are no settings.
 */
/* @__NO_SIDE_EFFECTS__ */
export function forkContext(client: QueryClientContext, settings?: ClientSetting<never>[]) {
  // An object that becomes a prototype is costly, and a server makes a client per request
  if (!settings) {
    return client
  }

  const ctx = Object.create(client) as QueryClientContext

  settings.forEach(setting => setting(ctx as never))

  return ctx
}

/**
 * Get the context of the client that the one of a query or a mutation is made over.
 * @internal
 * @returns The context of the client: the given one when it is made over the defaults, which have no cache.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getClientContext(ctx: QueryClientContext) {
  const parent = Object.getPrototypeOf(ctx) as QueryClientContext

  return parent.c ? parent : ctx
}

/**
 * Set the window in which answers are deduped, counted from the moment the request settles.
 * @param time - Time in milliseconds.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function dedupeTime(time: number): ClientSetting<QueryClientContext> {
  return ctx => ctx.d = time
}

/**
 * Set how long fetched data stays valid, counted from the moment the request settles.
 * An entry that nothing shows is taken out of the cache once its data has expired, and so is one
 * that has no data, so the memory of the keys an app has walked through is given back:
 * the cache is looked through when a request settles or data is written by hand, once per the given time.
 * @param time - Time in milliseconds.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function cacheTime(time: number): ClientSetting<QueryClientContext> {
  return (ctx) => {
    // When the cache is looked through next
    let next = 0

    ctx.e = time

    ctx.h = addFn(ctx.h, action((written) => {
      const now = Date.now()

      if (now >= next) {
        next = now + time
        // The entry that was just written stays, even when its data expires at once
        $evictUnused(ctx.c, now, written)
      }
    }))
  }
}

/**
 * Map an error to the string of the error signals.
 * @param fn - Function to map an error to a string.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mapError(fn: (error: unknown) => string): ClientSetting {
  return ctx => ctx.m = fn
}

/**
 * Register a callback to be called on every error.
 * @param fn - The error callback.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function onEveryError(fn: OnEveryError): ClientSetting {
  return ctx => ctx.o = addFn(ctx.o, fn)
}

/**
 * Disable requests while the signal is true.
 * @param $disabled - Readable signal indicating whether requests are disabled.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function disabled($disabled: Accessor<boolean>): ClientSetting {
  return ctx => ctx.w = $disabled
}

/**
 * Enable or disable deduplication of requests, both by loading state and by dedupe time.
 * @param enabled - Whether deduplication is enabled.
 * @returns The client setting function.
 */
export function dedupe(enabled: boolean): ClientSetting

/**
 * Enable or disable deduplication of requests by loading state and by dedupe time apart.
 * A mutation has no dedupe time, so this one does not fit it.
 * @param loading - Whether loading state deduplication is enabled.
 * @param time - Whether time-based deduplication is enabled.
 * @returns The client setting function.
 */
export function dedupe(loading: boolean, time: boolean): ClientSetting<QueryClientContext>

/* @__NO_SIDE_EFFECTS__ */
export function dedupe(loading: boolean, time = loading): ClientSetting<QueryClientContext> {
  return (ctx) => {
    ctx.l = !loading
    ctx.t = !time
  }
}
