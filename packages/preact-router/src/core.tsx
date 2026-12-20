import type { Accessor } from '@nano_kit/store'
import {
  Component,
  createContext
} from 'preact'
import {
  useContext,
  useEffect,
  useMemo
} from 'preact/hooks'
import { memo } from 'preact/compat'
import {
  useSignal,
  useInject,
  useInjectionContext
} from '@nano_kit/preact'
import {
  type LayoutMatchRef,
  type PageMatchRef,
  type RouteLocationRecord,
  type Routes,
  type PageRef,
  Page$,
  pageTitle,
  titleAnnouncer,
  syncHead,
  router as vanillaRouter
} from '@nano_kit/router'
import type { PageComponent } from './types.js'

const OutletContext = /* @__PURE__ */ createContext<Accessor<PageComponent | null>>(() => null)

/**
 * Renders the nested page component within a layout.
 */
/* @__NO_SIDE_EFFECTS__ */
export function Outlet() {
  const $outlet = useContext(OutletContext)
  const Outlet = useSignal($outlet)

  return Outlet ? <Outlet/> : null
}

export function compose(
  $outlet: Accessor<PageComponent | null>,
  Layout: PageComponent
): PageComponent {
  const { Provider } = OutletContext

  return memo(() => (
    <Provider value={$outlet}>
      <Layout/>
    </Provider>
  ))
}

/**
 * Creates a computed signal that matches the current route against page and layout definitions.
 * Supports nested layouts with composition function for combining layouts with nested content.
 * @param $location - Route match signal containing route and parameters
 * @param pages - Array of page and layout match references
 * @returns Tuple of computed signal containing the matched page or composed layout and function to preload stores
 */
/* @__NO_SIDE_EFFECTS__ */
export function router<R extends Routes, K extends keyof R & string>(
  $location: RouteLocationRecord<R>,
  pages: (
    | PageMatchRef<NoInfer<K>, PageComponent>
    | PageMatchRef<null, PageComponent>
    | PageMatchRef<undefined, PageComponent>
    | LayoutMatchRef<NoInfer<K>, PageComponent, PageComponent>
  )[]
): Accessor<PageRef<PageComponent> | null> {
  return vanillaRouter($location, pages, compose)
}

/**
 * Get page component from the current page match reference signal.
 * @param $page - Signal containing the current page match reference
 * @returns Current page component or null if no match
 */
/* @__NO_SIDE_EFFECTS__ */
export function usePageSignal($page: Accessor<PageRef<PageComponent> | null>) {
  return useSignal($page)?.default
}

/**
 * Get page component from the current page match reference signal within injection context.
 * Should be used inside injection context with page provided.
 * @returns Current page component or null if no match
 */
/* @__NO_SIDE_EFFECTS__ */
export function usePage() {
  const $page = useInject(Page$)

  return usePageSignal($page)
}

// Lets the failed page take the place of a page whose view throws
class PageBoundary extends Component<{ fail(error: unknown): void }> {
  static override getDerivedStateFromError() {
    return {
      failed: true
    }
  }

  override state = {
    failed: false
  }

  override componentDidCatch(error: unknown) {
    this.props.fail(error)
  }

  override render() {
    return !this.state.failed && this.props.children
  }
}

/**
 * App component that renders the current page based on the route match.
 * When the page throws, the failed page is shown in its place, if the pages have it.
 * Should be used inside injection context with page provided.
 * @returns Rendered page component or null if no match
 */
export function App() {
  const $page = useInject(Page$)
  const page = useSignal($page)
  const Page = page?.default

  if (!Page) {
    return null
  }

  return page.fail
    ? (
      <PageBoundary fail={page.fail}>
        <Page/>
      </PageBoundary>
    )
    : <Page/>
}

/**
 * Syncs the document head with the current page's head configuration.
 * @param $page - Signal containing the current page match reference
 */
export function usePageSyncHead($page: Accessor<PageRef<unknown> | null>) {
  useEffect(() => syncHead($page), [$page])
}

/**
 * Syncs the document head with the current page's head configuration within injection context.
 * Should be used inside injection context with page provided.
 */
export function useSyncHead() {
  const context = useInjectionContext()
  const $page = useInject(Page$)

  useEffect(() => syncHead($page, context), [$page, context])
}

/**
 * Get the title of the current page from its head configuration.
 * @param $page - Signal containing the current page match reference
 * @returns Current page title, or an empty string while the head has none
 */
/* @__NO_SIDE_EFFECTS__ */
export function usePageTitle($page: Accessor<PageRef<unknown> | null>) {
  const $title = useMemo(() => pageTitle($page), [$page])

  return useSignal($title)
}

/**
 * Announces each new title of the current page to assistive technologies.
 * @param $page - Signal containing the current page match reference
 */
export function usePageTitleAnnouncer($page: Accessor<PageRef<unknown> | null>) {
  useEffect(() => titleAnnouncer($page), [$page])
}

/**
 * Announces each new title of the current page to assistive technologies within injection context.
 * Should be used inside injection context with page provided.
 */
export function useTitleAnnouncer() {
  const context = useInjectionContext()
  const $page = useInject(Page$)

  useEffect(() => titleAnnouncer($page, context), [$page, context])
}
