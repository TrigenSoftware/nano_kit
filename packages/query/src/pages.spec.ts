import {
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  type InfinitePages,
  drop,
  mapFirstPage,
  mapLastPage,
  mapPageAt,
  mapPages,
  prepend,
  restorePages,
  sortPages
} from './index.js'

interface Page {
  items: number[]
}

/** A page whose list an API may leave out. */
interface SparsePage {
  items?: number[]
}

type Pages = InfinitePages<Page, number>

const page = (...items: number[]): Page => ({
  items
})
const pagesOf = <P>(...pages: P[]): InfinitePages<P, number> => ({
  pages,
  next: 3,
  more: true
})
const tenfold = ({ items }: Page) => page(...items.map(value => value * 10))
const ascending = (a: number, b: number) => a - b
const adapter = (mapItems: (items: number[]) => number[], { items }: Page): Page => ({
  items: mapItems(items)
})
const sparseAdapter = (mapItems: (items: number[]) => number[], { items }: SparsePage): SparsePage => (items
  ? {
    items: mapItems(items)
  }
  : {})

describe('query', () => {
  describe('pages', () => {
    const pages = pagesOf(page(1, 2), page(3, 4), page(5, 6))

    describe('mapPages', () => {
      it('should map every page', () => {
        expect(mapPages(pages, tenfold)).toEqual(pagesOf(page(10, 20), page(30, 40), page(50, 60)))
      })

      it('should pass the index to the mapper', () => {
        expect(mapPages(pages, (_, index) => page(index))).toEqual(pagesOf(page(0), page(1), page(2)))
      })

      it('should keep the empty value', () => {
        expect(mapPages<Pages | null>(null, tenfold)).toBe(null)
      })

      it('should keep the type of the pages', () => {
        expectTypeOf(mapPages(pages as Pages | null, tenfold)).toEqualTypeOf<Pages | null>()
      })
    })

    describe('mapPageAt', () => {
      it('should map the page with the index alone', () => {
        expect(mapPageAt(pages, 1, tenfold)).toEqual(pagesOf(page(1, 2), page(30, 40), page(5, 6)))
      })

      it('should count a negative index from the end', () => {
        expect(mapPageAt(pages, -2, tenfold)).toEqual(pagesOf(page(1, 2), page(30, 40), page(5, 6)))
      })

      it('should map one page when the same object stands twice', () => {
        const same = page(1)

        expect(mapPageAt(pagesOf(same, same), 1, tenfold)).toEqual(pagesOf(page(1), page(10)))
      })

      it('should map a page that is empty', () => {
        expect(mapPageAt(pagesOf<number[] | null>([1], null), 1, () => [2])).toEqual(pagesOf([1], [2]))
      })

      it('should not change the pages', () => {
        mapPageAt(pages, 1, tenfold)

        expect(pages.pages[1]).toEqual(page(3, 4))
      })

      it('should keep the pages when there is no such page', () => {
        expect(mapPageAt(pages, 10, tenfold)).toBe(pages)
      })

      it('should keep the empty value', () => {
        expect(mapPageAt<Pages | null>(null, 0, tenfold)).toBe(null)
      })

      it('should keep the type of the pages', () => {
        expectTypeOf(mapPageAt(pages as Pages | null, 0, tenfold)).toEqualTypeOf<Pages | null>()
      })
    })

    describe('mapFirstPage', () => {
      it('should map the first page alone', () => {
        expect(mapFirstPage(pages, tenfold)).toEqual(pagesOf(page(10, 20), page(3, 4), page(5, 6)))
      })
    })

    describe('mapLastPage', () => {
      it('should map the last page alone', () => {
        expect(mapLastPage(pages, tenfold)).toEqual(pagesOf(page(1, 2), page(3, 4), page(50, 60)))
      })
    })

    describe('sortPages', () => {
      it('should sort items across pages and keep the sizes of the pages', () => {
        expect(sortPages(
          pagesOf(page(5, 1), page(4), page(3, 2, 6)),
          ascending,
          adapter
        )).toEqual(pagesOf(page(1, 2), page(3), page(4, 5, 6)))
      })

      it('should not change the pages', () => {
        const unsorted = pagesOf(page(2, 1))

        sortPages(unsorted, ascending, adapter)

        expect(unsorted).toEqual(pagesOf(page(2, 1)))
      })

      it('should skip a page without a list', () => {
        expect(sortPages(
          pagesOf<SparsePage>(page(3), {}, page(1, 2)),
          ascending,
          sparseAdapter
        )).toEqual(pagesOf<SparsePage>(page(1), {}, page(2, 3)))
      })

      it('should keep the empty value', () => {
        expect(sortPages<Pages | null, number>(null, ascending, adapter)).toBe(null)
      })
    })

    describe('restorePages', () => {
      const isFour = (value: number) => value === 4
      const isEven = (value: number) => value % 2 === 0
      const without = (what: (value: number) => boolean) => mapPages(pages, ({ items }) => page(...drop(items, what)))
      const removed = without(isFour)

      it('should put an item back into the page it stood in', () => {
        expect(restorePages(removed, pages, isFour, adapter)).toEqual(pages)
      })

      it('should put back items of several pages', () => {
        expect(restorePages(without(isEven), pages, isEven, adapter)).toEqual(pages)
      })

      it('should keep items written since', () => {
        const current = mapFirstPage(removed, ({ items }) => page(...prepend(items, 0)))

        expect(restorePages(current, pages, isFour, adapter)).toEqual(pagesOf(page(0, 1, 2), page(3, 4), page(5, 6)))
      })

      it('should keep the pagination of the current pages', () => {
        const current = {
          ...removed,
          next: 4,
          more: false
        }

        expect(restorePages(current, pages, isFour, adapter)).toEqual({
          ...pages,
          next: 4,
          more: false
        })
      })

      it('should keep pages when an item is back on another page', () => {
        const current = pagesOf(page(4), ...removed.pages)

        expect(restorePages(current, pages, isFour, adapter)).toBe(current)
      })

      it('should keep a page loaded since', () => {
        const loaded = page(7, 8)

        expect(restorePages(
          pagesOf(...removed.pages, loaded),
          pages,
          isFour,
          adapter
        ).pages.at(-1)).toBe(loaded)
      })

      it('should not put an item back when its page is no longer loaded', () => {
        const current = pagesOf(page(1, 2))

        expect(restorePages(current, pages, isFour, adapter)).toEqual(current)
      })

      it('should keep a page without a list', () => {
        expect(restorePages(
          pagesOf<SparsePage>({}, page(3)),
          pagesOf<SparsePage>({}, page(3, 4)),
          isFour,
          sparseAdapter
        )).toEqual(pagesOf<SparsePage>({}, page(3, 4)))
      })

      it('should put nothing into a page that had no list', () => {
        expect(restorePages(
          pagesOf<SparsePage>(page(3), page(5)),
          pagesOf<SparsePage>(page(3, 4), {}),
          isFour,
          sparseAdapter
        )).toEqual(pagesOf<SparsePage>(page(3, 4), page(5)))
      })

      it('should keep pages when there are no previous ones', () => {
        expect(restorePages<Pages | null, number>(removed, null, isFour, adapter)).toBe(removed)
      })

      it('should keep the empty value', () => {
        expect(restorePages<Pages | null, number>(null, pages, isFour, adapter)).toBe(null)
      })
    })
  })
})
