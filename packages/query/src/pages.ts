import type {
  AnyFn,
  EmptyValue
} from '@nano_kit/store'
import type { InfinitePages } from './queries/infinite.type.js'
import type {
  PageAdapter,
  PagesItem
} from './pages.type.js'
import { restore } from './array.js'

/**
 * Map every page in infinite pages data.
 * @param pages - Infinite pages data or empty value.
 * @param callback - Page mapper.
 * @returns Infinite pages with mapped pages, or the empty value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mapPages<P extends InfinitePages<unknown, unknown> | EmptyValue>(
  pages: P,
  callback: (page: PagesItem<P>, index: number) => PagesItem<P>
) {
  return pages && {
    ...pages,
    pages: pages.pages.map(callback as AnyFn)
  } as P
}

/**
 * Map a page by index in infinite pages data.
 * @param pages - Infinite pages data or empty value.
 * @param index - Page index. Negative indexes count from the end.
 * @param callback - Page mapper.
 * @returns Infinite pages with the selected page mapped, or the original value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mapPageAt<P extends InfinitePages<unknown, unknown> | EmptyValue>(
  pages: P,
  index: number,
  callback: (page: PagesItem<P>) => PagesItem<P>
): P {
  const page = pages?.pages.at(index)

  return page === undefined
    ? pages
    : {
      ...pages,
      pages: (pages as InfinitePages<unknown, unknown>).pages.with(index, callback(page as PagesItem<P>))
    }
}

/**
 * Map the first page in infinite pages data.
 * @param pages - Infinite pages data or empty value.
 * @param callback - Page mapper.
 * @returns Infinite pages with the first page mapped, or the original value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mapFirstPage<P extends InfinitePages<unknown, unknown> | EmptyValue>(
  pages: P,
  callback: (page: PagesItem<P>) => PagesItem<P>
) {
  return mapPageAt(pages, 0, callback)
}

/**
 * Map the last page in infinite pages data.
 * @param pages - Infinite pages data or empty value.
 * @param callback - Page mapper.
 * @returns Infinite pages with the last page mapped, or the original value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mapLastPage<P extends InfinitePages<unknown, unknown> | EmptyValue>(
  pages: P,
  callback: (page: PagesItem<P>) => PagesItem<P>
) {
  return mapPageAt(pages, -1, callback)
}

/**
 * Get the items of a page through its adapter.
 * @param callback - Page adapter.
 * @param page - The page.
 * @returns The items, none when the page has no list.
 */
/* @__NO_SIDE_EFFECTS__ */
function getPageItems<P, I>(
  callback: PageAdapter<P, I>,
  page: unknown
) {
  let list: I[] = []

  callback(items => list = items, page as PagesItem<P>)

  return list
}

/**
 * Sort items across all infinite pages while preserving page sizes.
 * The callback adapts a page shape to the item list that should be sorted.
 * It is called first to collect items, then again to write sorted items back.
 * @param pages - Infinite pages data or empty value.
 * @param compare - Item comparison function.
 * @param callback - Page adapter that receives an item-list mapper and returns an updated page.
 * @returns Infinite pages with sorted items spread back across original page chunks, or the empty value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function sortPages<P extends InfinitePages<unknown, unknown> | EmptyValue, I>(
  pages: P,
  compare: (a: I, b: I) => number,
  callback: PageAdapter<P, I>
) {
  const sorted = pages?.pages.flatMap(page => getPageItems(callback, page)).sort(compare)
  let index = 0

  return mapPages(pages, page => callback(items => sorted!.slice(index, index += items.length), page))
}

/**
 * Put items removed with `drop` back into the pages they stood in, in the current pages.
 * It is the `undo` of a removal for `$data`: unlike a plain revert, it keeps what was written since.
 * Pages stay as they are when a matching item is back on any of them, as a refetch can do,
 * and a page that is no longer loaded gets nothing back.
 * The callback adapts a page shape to the item list, as in `sortPages`.
 * It is called first to read items, then again to write items back.
 * @param pages - Current infinite pages data or empty value.
 * @param prev - Infinite pages data before the removal or empty value.
 * @param what - Predicate that returns true for removed items.
 * @param callback - Page adapter that receives an item-list mapper and returns an updated page.
 * @returns Infinite pages with the items back, or the input value when there is nothing to put back.
 */
/* @__NO_SIDE_EFFECTS__ */
export function restorePages<P extends InfinitePages<unknown, unknown> | EmptyValue, I>(
  pages: P,
  prev: P,
  what: (item: I) => boolean,
  callback: PageAdapter<P, I>
) {
  return !prev || pages?.pages.some(page => getPageItems(callback, page).some(what))
    ? pages
    : mapPages(pages, (page, index) => (index in prev.pages
      ? callback(items => restore(items, getPageItems(callback, prev.pages[index]), what), page)
      : page))
}
