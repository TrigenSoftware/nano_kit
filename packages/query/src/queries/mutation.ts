import {
  action,
  computed
} from '@nano_kit/store'
import type {
  ClientContext,
  ClientExtension,
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import type {
  RequestContext,
  RequestPromise
} from '../request.type.js'
import {
  $status,
  createEntry
} from '../cache.js'
import { forkContext } from '../context.js'
import { trackRequest } from '../request.js'
import type {
  MutationResult,
  MutationsExtension
} from './mutation.type.js'

/**
 * Create a mutation that performs data modifications on demand.
 * @param fn - The mutator function that returns a promise of the result.
 * @param settings - Optional settings for the mutation.
 * @returns A tuple containing the mutate function and signals for data, error, and loading state.
 */
export function mutation<P extends unknown[], R>(
  fn: (...args: [...P, requestCtx: RequestContext<R>]) => Promise<R>,
  settings?: ClientSetting<ClientContext<R>>[]
): MutationResult<P, R>

/**
 * Create a mutation that performs data modifications on demand.
 * @param fn - The mutator function that returns a promise of the result.
 * @param settings - Optional settings for the mutation.
 * @returns A tuple containing the mutate function and signals for data, error, and loading state.
 */
export function mutation<P extends unknown[], R>(
  fn: (...args: P) => Promise<R>,
  settings?: ClientSetting<ClientContext<R>>[]
): MutationResult<P, R>

/* @__NO_SIDE_EFFECTS__ */
export function mutation<P extends unknown[], R>(
  this: QueryClientContext,
  fn: (...args: [...P, requestCtx: RequestContext<R>]) => Promise<R>,
  settings?: ClientSetting<ClientContext<R>>[]
): MutationResult<P, R> {
  const ctx = forkContext(this, settings)
  // It has no key and is out of the cache: the result of a mutation is its own
  const entry = createEntry()
  const $data = computed(() => ctx.v(entry.d()) as R | null)
  // The last call of the mutation
  let last: RequestPromise<R> | undefined

  return [
    action((...params: P) => {
      if (ctx.w?.() || !ctx.l && entry.p) {
        return Promise.resolve(undefined)
      }

      const req: RequestContext<R> = {
        q: last
      }

      return last = trackRequest(ctx, $data, entry, req, fn(...params, req))
    }),
    $data,
    computed(() => $status(entry).e),
    computed(() => !!$status(entry).p)
  ]
}

/**
 * Extend the client with mutations.
 * @returns The client extension.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mutations(): ClientExtension<MutationsExtension> {
  return (ctx, client) => {
    client.mutation = mutation.bind(ctx)
  }
}
