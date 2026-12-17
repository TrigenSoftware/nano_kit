import type { ReadableSignal } from '@nano_kit/store'
import type { RequestPromise } from '../request.type.js'
import type { mutation } from './mutation.js'

/**
 * What a mutation gives: the function that calls it, the data of its last successful call,
 * and the error and the loading state of its last call.
 */
export type MutationResult<P extends unknown[], R> = readonly [
  mutate: (...params: P) => RequestPromise<R>,
  $data: ReadableSignal<R | null>,
  $error: ReadableSignal<string | null>,
  $loading: ReadableSignal<boolean>
]

/** What `mutations()` adds to a client. */
export interface MutationsExtension {
  /** Create a mutation. */
  mutation: typeof mutation
}
