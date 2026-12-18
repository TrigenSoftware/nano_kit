import type { Accessor } from '@nano_kit/store'
import type { Routes } from './types.js'
import type {
  PageMatchRef,
  LayoutMatchRef,
  PageRef,
  UnknownMatchRef,
  UnknownPageMatchRef,
  UnknownComposer,
  CacheFactory,
  StatusCodeFactory,
  RootMatchRef
} from './router.types.js'
import { mergeHead } from './head.js'

/**
 * Precomposes the given pages with the provided compose function. This is useful for server-side rendering, where you want to compose the page components with the layout components before rendering.
 * @param pages - Array of page and layout match references
 * @param compose - Function to compose layouts with outlet content
 */
export function precompose<R extends Routes, K extends keyof R & string, P, N, L, C>(
  pages: (
    | PageMatchRef<NoInfer<K>, P>
    | PageMatchRef<null, P>
    | PageMatchRef<undefined, P>
    | LayoutMatchRef<NoInfer<K>, N, L>
  )[],
  compose: ($outlet: Accessor<N | null>, layout: L) => C
): void

export function precompose(
  pages: UnknownMatchRef[],
  compose: UnknownComposer
) {
  const collect = (
    refs: UnknownMatchRef[],
    layouts: PageRef<unknown>[]
  ): UnknownPageMatchRef[] => refs.flatMap((ref) => {
    if (!('expected' in ref)) {
      return collect(ref.pages, [ref.layout(), ...layouts])
    }

    const page = ref.page()
    // The getter is constant: the getter of a lazy page reads its signal, and the router made for each request
    // would stay subscribed to it for good
    const composed = layouts.reduce<PageRef<unknown>>(
      (inner, layout) => composeRefs(layout, inner, compose),
      {
        ...page,
        Stores$: page.Stores$ || noopArray,
        Head$: page.Head$ || noopArray
      }
    )

    return {
      expected: ref.expected,
      page: () => composed
    }
  })

  pages.splice(0, Infinity, ...collect(pages, []))
}

function composeRefs(
  layout: PageRef<unknown>,
  inner: PageRef<unknown>,
  compose: UnknownComposer
): PageRef<unknown> {
  return {
    default: compose(() => inner.default, layout.default),
    Stores$: composeArrays(layout.Stores$, inner.Stores$!, (outer, inner) => [...outer, ...inner]),
    Head$: composeArrays(layout.Head$, inner.Head$!, mergeHead),
    Cache$: composeCache(layout.Cache$, inner.Cache$),
    StatusCode$: composeStatusCode(layout.StatusCode$, inner),
    __chunks: [...layout.__chunks || [], ...inner.__chunks || []],
    statusCode: inner.statusCode ?? layout.statusCode
  }
}

function noopArray() {
  return []
}

function composeArrays<T>(
  outer: (() => T[]) | undefined,
  inner: () => T[],
  merge: (outer: T[], inner: T[]) => T[]
): () => T[] {
  return outer
    ? () => merge(outer(), inner())
    : inner
}

function composeCache(
  outer: CacheFactory | undefined,
  inner: CacheFactory | undefined
): CacheFactory | undefined {
  return outer && inner
    ? () => {
      const l = outer()

      if (!l) {
        return l
      }

      const r = inner()

      if (typeof l === 'object' && typeof r === 'object') {
        return {
          ...l,
          ...r
        }
      }

      return r
    }
    : outer || inner
}

// The page answers before its layouts do, with `StatusCode$` and then with `statusCode`
function composeStatusCode(
  outer: StatusCodeFactory | undefined,
  inner: PageRef<unknown>
): StatusCodeFactory | undefined {
  return outer
    ? () => inner.StatusCode$?.() ?? inner.statusCode ?? outer()
    : inner.StatusCode$
}

/**
 * Load all lazy pages in the pages reference tree.
 * @param pages - Pages reference tree
 * @returns Promise that resolves when all pages are loaded
 */
export async function loadPages(pages: UnknownMatchRef[]): Promise<void> {
  const tasks: Promise<unknown>[] = []
  const load = (refs: UnknownMatchRef[]) => refs.forEach((ref) => {
    if ('expected' in ref) {
      ref.page(tasks)
    } else {
      ref.layout(tasks)
      load(ref.pages)
    }
  })

  load(pages)
  await Promise.all(tasks)
}

/**
 * Load a specific lazy page by route in the pages reference tree.
 * @param pages - Pages reference tree
 * @param route - Route name to load
 * @returns Promise that resolves when the page is loaded
 */
export async function loadPage<R extends Routes, K extends keyof R & string, P, L>(
  pages: RootMatchRef<K, P, L>[],
  route: K | null
): Promise<void> {
  const tasks: Promise<unknown>[] = []
  const load = (refs: UnknownMatchRef[], route: string | null): unknown => refs.some(ref => (
    'expected' in ref
      ? ref.expected === route && ref.page(tasks)
      : load(ref.pages, route) && ref.layout(tasks)
  ))

  // A route without a page shows the not found page
  if (!load(pages, route)) {
    load(pages, null)
  }

  await Promise.all(tasks)
}
