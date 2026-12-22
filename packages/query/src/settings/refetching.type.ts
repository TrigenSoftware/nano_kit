import type { ReadableSignal } from '@nano_kit/store'

/** What `refetching()` adds to a client. */
export interface RefetchingExtension {
  /**
   * Whether anything on screen is being refetched: a query that shows data is loading.
   * The first load and the next page of an infinite query do not count, they have loading states of their own.
   */
  $refetching: ReadableSignal<boolean>
  /**
   * Whether anything on screen could not be refetched: a query shows data along with the error of its last request.
   * It is so until the query is asked again or leaves the screen.
   */
  $refetchFailed: ReadableSignal<boolean>
}
