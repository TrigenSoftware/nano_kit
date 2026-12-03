import {
  describe,
  it,
  expect
} from 'vitest'
import {
  render,
  act
} from '@testing-library/preact'
import {
  virtualNavigation,
  loadPage
} from '@nano_kit/router'
import {
  Outlet,
  router,
  usePageSignal
} from './core.jsx'
import {
  layout,
  page,
  notFound,
  failed,
  loadable
} from './type-overrides.js'

describe('preact-router', () => {
  describe('type-overrides', () => {
    describe('layout', () => {
      it('should render not found page in a layout of its own', () => {
        const [$location, navigation] = virtualNavigation('/home', {
          home: '/home'
        })

        function HomePage() {
          return <div>Home Page</div>
        }

        function NotFoundPage() {
          return <div>Not Found</div>
        }

        function RootLayout() {
          return (
            <div className='root-layout'>
              <Outlet/>
            </div>
          )
        }

        function SiteLayout() {
          return (
            <main>
              <Outlet/>
            </main>
          )
        }

        const $page = router($location, [
          layout(RootLayout, [
            page('home', HomePage),
            layout(SiteLayout, [
              notFound(NotFoundPage)
            ])
          ])
        ])

        function TestApp() {
          const Page = usePageSignal($page)

          return Page && <Page/>
        }

        const { container } = render(
          <TestApp/>
        )

        expect(container.innerHTML).toBe(
          '<div class="root-layout"><div>Home Page</div></div>'
        )

        act(() => {
          navigation.push('/unknown')
        })
        expect(container.innerHTML).toBe(
          '<div class="root-layout"><main><div>Not Found</div></main></div>'
        )
      })

      it('should render the failed page in place of a page in a layout that fails to load', async () => {
        const [$location, navigation] = virtualNavigation('/home', {
          home: '/home',
          about: '/about'
        })
        const error = new Error('Failed to fetch dynamically imported module')

        function HomePage() {
          return <div>Home Page</div>
        }

        function FailedPage() {
          return <div>Failed</div>
        }

        function RootLayout() {
          return (
            <div className='root-layout'>
              <Outlet/>
            </div>
          )
        }

        const pages = [
          layout(RootLayout, [
            page('home', HomePage),
            page('about', loadable(() => Promise.reject(error)))
          ]),
          failed(FailedPage)
        ]
        const $page = router($location, pages)

        function TestApp() {
          const Page = usePageSignal($page)

          return Page && <Page/>
        }

        const { container } = render(
          <TestApp/>
        )

        expect(container.innerHTML).toBe(
          '<div class="root-layout"><div>Home Page</div></div>'
        )

        await expect(loadPage(pages, 'about')).rejects.toBe(error)

        act(() => {
          navigation.push('/about')
        })
        expect(container.innerHTML).toBe(
          '<div>Failed</div>'
        )
      })

      it('should take the failed page at the top level only', () => {
        const [$location] = virtualNavigation('/home', {
          home: '/home'
        })

        function HomePage() {
          return <div>Home Page</div>
        }

        function FailedPage() {
          return <div>Failed</div>
        }

        function RootLayout() {
          return (
            <div className='root-layout'>
              <Outlet/>
            </div>
          )
        }

        const $page = router($location, [
          page('home', HomePage),
          failed(FailedPage)
        ])

        // @ts-expect-error the failed page goes at the top level only
        layout(RootLayout, [failed(FailedPage)])

        expect($page()?.default).toBe(HomePage)
      })
    })
  })
})
