import process from 'node:process'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest'
import {
  cleanup,
  render
} from '@testing-library/svelte'
import { tick } from 'svelte'
import { provide } from '@nano_kit/store'
import {
  type Routes,
  LocationNavigation$,
  Page$,
  failed,
  page,
  virtualNavigation
} from '@nano_kit/router'
import { router } from './core.js'
import type { PageComponent } from './types.js'
import AppFixture from '../test/AppFixture.svelte'
import HomePage from '../test/pages/HomePage.svelte'
import AboutPage from '../test/pages/AboutPage.svelte'
import FailedPage from '../test/pages/FailedPage.svelte'

const routes = {
  home: '/home',
  about: '/about'
} as const

function getHtml(container: HTMLElement) {
  return container.innerHTML.replaceAll('<!---->', '')
}

describe('svelte-router', () => {
  afterEach(cleanup)

  describe('App', () => {
    it('should render the page matched from the injection context', () => {
      const locationNavigation = virtualNavigation<Routes>('/home', routes)
      const { container } = render(AppFixture, {
        props: {
          context: [
            provide(LocationNavigation$, locationNavigation),
            provide(Page$, router(locationNavigation[0], [
              page('home', HomePage),
              page('about', AboutPage)
            ]))
          ]
        }
      })

      expect(getHtml(container)).toBe('<div>Home Page</div>')
    })

    it('should switch the page when the location changes', async () => {
      const locationNavigation = virtualNavigation<Routes>('/home', routes)
      const [, navigation] = locationNavigation
      const { container } = render(AppFixture, {
        props: {
          context: [
            provide(LocationNavigation$, locationNavigation),
            provide(Page$, router(locationNavigation[0], [
              page('home', HomePage),
              page('about', AboutPage)
            ]))
          ]
        }
      })

      navigation.push('/about')
      await tick()

      expect(getHtml(container)).toBe('<div>About Page</div>')

      navigation.push('/unknown')
      await tick()

      expect(getHtml(container)).toBe('')

      navigation.push('/home')
      await tick()

      expect(getHtml(container)).toBe('<div>Home Page</div>')
    })

    describe('page that throws', () => {
      const error = new Error('No post')
      const ThrowingPage = (() => {
        throw error
      }) as PageComponent
      const onUnhandledRejection = vi.fn()
      let listeners: NodeJS.UnhandledRejectionListener[]

      beforeEach(() => {
        // Vitest fails the run on an unhandled rejection, and here it is expected
        listeners = process.listeners('unhandledRejection')
        process.removeAllListeners('unhandledRejection')
        process.on('unhandledRejection', onUnhandledRejection)
      })

      afterEach(async () => {
        // A rejection is told unhandled only after the test that makes it
        await new Promise((resolve) => {
          setTimeout(resolve)
        })
        process.removeAllListeners('unhandledRejection')
        listeners.forEach(listener => process.on('unhandledRejection', listener))
        onUnhandledRejection.mockClear()
      })

      it('should show the failed page in its place until the next navigation', async () => {
        const locationNavigation = virtualNavigation<Routes>('/home', routes)
        const [, navigation] = locationNavigation
        const { container } = render(AppFixture, {
          props: {
            context: [
              provide(LocationNavigation$, locationNavigation),
              provide(Page$, router(locationNavigation[0], [
                page('home', HomePage),
                page('about', ThrowingPage),
                failed(FailedPage)
              ]))
            ]
          }
        })

        expect(getHtml(container)).toBe('<div>Home Page</div>')

        navigation.push('/about')
        await tick()

        expect(getHtml(container)).toBe('<div>Failed</div>')

        navigation.push('/home')
        await tick()

        expect(getHtml(container)).toBe('<div>Home Page</div>')

        navigation.push('/about')
        await tick()

        expect(getHtml(container)).toBe('<div>Failed</div>')
      })

      it('should leave its error unhandled for error monitoring', async () => {
        const locationNavigation = virtualNavigation<Routes>('/about', routes)

        render(AppFixture, {
          props: {
            context: [
              provide(LocationNavigation$, locationNavigation),
              provide(Page$, router(locationNavigation[0], [
                page('about', ThrowingPage),
                failed(FailedPage)
              ]))
            ]
          }
        })
        await vi.waitFor(() => expect(onUnhandledRejection).toHaveBeenCalledOnce())

        expect(onUnhandledRejection.mock.calls[0][0]).toBe(error)
      })

      it('should let its error through without the failed page', () => {
        const locationNavigation = virtualNavigation<Routes>('/about', routes)

        expect(() => render(AppFixture, {
          props: {
            context: [
              provide(LocationNavigation$, locationNavigation),
              provide(Page$, router(locationNavigation[0], [page('about', ThrowingPage)]))
            ]
          }
        })).toThrow(error)
      })
    })
  })
})
