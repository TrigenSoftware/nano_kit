import type { InfinitePages } from './queries/infinite.type.js'

/** The page of infinite pages data, `never` for an empty one. */
export type PagesItem<T> = T extends InfinitePages<infer P, unknown> ? P : never

/**
 * Adapts the shape of a page to the list of its items: passes the list to the mapper and gives the page with the list it has returned.
 * It calls the mapper once, or never for a page without a list.
 */
export type PageAdapter<P, I> = (
  mapItems: (items: I[]) => I[],
  page: PagesItem<P>
) => PagesItem<P>
