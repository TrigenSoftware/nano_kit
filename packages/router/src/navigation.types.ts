import type {
  Accessor,
  ReadableRecord,
  ReadableSignal,
  Mountable
} from '@nano_kit/store'
import type {
  Routes,
  ParseUrl,
  UrlUpdate,
  Location
} from './types.js'

export type RouteMatch<R extends Routes, K extends keyof R = keyof R> = {
  [K in keyof R]: {
    route: K
    params: ParseUrl<R[K]>
  }
}[K]

export type RouteLocation<R extends Routes> = Location & (RouteMatch<R> | {
  route: null
  params: {}
})

export type RouteLocationSignal<R extends Routes> = Mountable<ReadableSignal<RouteLocation<R>>>

export type RouteLocationRecord<R extends Routes> = ReadableRecord<RouteLocationSignal<R>>

/**
 * Navigation interface for managing route transitions.
 */
export interface Navigation<R extends Routes = Routes> {
  /**
   * Routes with which the navigation instance was initialized.
   */
  routes: R
  /**
   * Whether the history holds an entry of the app before the current one, so going back stays in the app.
   * In a browser, this relies on the Navigation API and is false where it is missing.
   */
  $canGoBack: Accessor<boolean>
  /**
   * Handle a transition between two locations.
   * You can redefine this method to perform custom actions like transition confirmation.
   * @param fn - Function to execute during the transition.
   * @param nextLocation - The next location to navigate to, or null.
   * @param prevLocation - The previous location.
   */
  transition(
    fn: (
      nextLocation: RouteLocation<R> | null
    ) => void,
    nextLocation: RouteLocation<R> | null,
    prevLocation: RouteLocation<R>
  ): void
  /**
   * Navigate back in history.
   */
  back(): void
  /**
   * Navigate forward in history.
   */
  forward(): void
  /**
   * Load the current page again as a whole document, as the browser's reload does, so every store starts anew.
   * Leaving unsaved changes is asked about by the browser itself, as on closing the tab.
   * A virtual navigation has no document to load: there it does nothing.
   */
  reload(): void
  /**
   * Navigate to a new URL by pushing a new entry onto the history stack.
   * @param to - The target URL. A string is resolved from the current one, as a link of the page is. An object changes the given parts and keeps the others.
   */
  push(to: string | UrlUpdate): void
  /**
   * Navigate to a new URL by replacing the current entry in the history stack.
   * If the previous entry is at the same URL, go back to it instead, so the history does not hold the page twice in a row:
   * the location then updates with the traversal, as on `back`, with the `pop` action.
   * In a browser, this relies on the Navigation API and takes only entries of the current document.
   * @param to - The target URL. A string is resolved from the current one, as a link of the page is. An object changes the given parts and keeps the others.
   * @param permanent - If true, indicates that the replacement is permanent (e.g., for SEO purposes). This can be used to differentiate between temporary and permanent redirects in server-side rendering scenarios.
   */
  replace(to: string | UrlUpdate, permanent?: boolean): void
}
