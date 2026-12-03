import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest'
import {
  cleanup,
  render
} from '@testing-library/svelte'
import { tick } from 'svelte'
import {
  virtualNavigation,
  loadPage
} from '@nano_kit/router'
import { router } from './core.js'
import {
  layout,
  page,
  notFound,
  failed,
  loadable
} from './type-overrides.js'
import RouterAppFixture from '../test/RouterAppFixture.svelte'
import HomeShortPage from '../test/pages/HomeShortPage.svelte'
import NotFoundPage from '../test/pages/NotFoundPage.svelte'
import FailedPage from '../test/pages/FailedPage.svelte'
import AuthShortLayout from '../test/layouts/AuthShortLayout.svelte'
import DashboardLayout from '../test/layouts/DashboardLayout.svelte'
import {
  resetAuthShortLayoutRenders,
  resetDashboardLayoutRenders
} from '../test/layouts/renders.js'

function getHtml(container: HTMLElement) {
  return container.innerHTML.replaceAll('<!---->', '')
}

describe('svelte-router', () => {
  afterEach(cleanup)

  describe('type-overrides', () => {
    describe('layout', () => {
      it('should render not found page in a layout of its own', async () => {
        resetAuthShortLayoutRenders()
        resetDashboardLayoutRenders()

        const [$location, navigation] = virtualNavigation('/home', {
          home: '/home'
        })
        const $page = router($location, [
          layout(AuthShortLayout, [
            page('home', HomeShortPage),
            layout(DashboardLayout, [
              notFound(NotFoundPage)
            ])
          ])
        ])
        const { container } = render(RouterAppFixture, {
          props: {
            page: $page
          }
        })

        expect(getHtml(container)).toBe(
          '<div class="auth"><span>Auth 1</span> <div>Home</div></div>'
        )

        navigation.push('/unknown')
        await tick()

        expect(getHtml(container)).toBe(
          '<div class="auth"><span>Auth 1</span> <div class="dashboard"><span>Dashboard 1</span> <div>Not Found</div></div></div>'
        )
      })

      it('should render the failed page in place of a page in a layout that fails to load', async () => {
        resetAuthShortLayoutRenders()

        const [$location, navigation] = virtualNavigation('/home', {
          home: '/home',
          about: '/about'
        })
        const error = new Error('Failed to fetch dynamically imported module')
        const pages = [
          layout(AuthShortLayout, [
            page('home', HomeShortPage),
            page('about', loadable(() => Promise.reject(error)))
          ]),
          failed(FailedPage)
        ]
        const $page = router($location, pages)
        const { container } = render(RouterAppFixture, {
          props: {
            page: $page
          }
        })

        expect(getHtml(container)).toBe(
          '<div class="auth"><span>Auth 1</span> <div>Home</div></div>'
        )

        await expect(loadPage(pages, 'about')).rejects.toBe(error)

        navigation.push('/about')
        await tick()

        expect(getHtml(container)).toBe(
          '<div>Failed</div>'
        )
      })

      it('should take the failed page at the top level only', () => {
        const [$location] = virtualNavigation('/home', {
          home: '/home'
        })
        const $page = router($location, [
          page('home', HomeShortPage),
          failed(FailedPage)
        ])

        // @ts-expect-error the failed page goes at the top level only
        layout(DashboardLayout, [failed(FailedPage)])

        expect($page()?.default).toBe(HomeShortPage)
      })
    })
  })
})
