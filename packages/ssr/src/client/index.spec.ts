// @vitest-environment happy-dom
import process from 'node:process'
import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest'
import {
  Navigation$,
  Page$,
  failed,
  layout,
  loadPage,
  loadable,
  page,
  router
} from '@nano_kit/router'
import {
  type ReadyOptions,
  ROOT_ID,
  ready
} from './index.js'

const routes = {
  home: '/home',
  about: '/about'
}
const error = new Error('Failed to fetch dynamically imported module')
// As the router of an integration, which composes the layouts itself
const integrationRouter: ReadyOptions['router'] = ($location, pages, $reloading) => router($location, pages, () => 'Composed', $reloading)

describe('ssr', () => {
  describe('client', () => {
    describe('ready', () => {
      const onUnhandledRejection = vi.fn()
      let listeners: NodeJS.UnhandledRejectionListener[]

      beforeEach(() => {
        // Vitest fails the run on an unhandled rejection, and here it is expected
        listeners = process.listeners('unhandledRejection')
        process.removeAllListeners('unhandledRejection')
        process.on('unhandledRejection', onUnhandledRejection)
        history.replaceState(null, '', '/home')
        document.body.innerHTML = `<div id="${ROOT_ID}"><h1>Home from the server</h1></div>`
        vi.spyOn(location, 'reload').mockReturnValue()
      })

      afterEach(async () => {
        // A rejection is told unhandled only after the test that makes it
        await new Promise((resolve) => {
          setTimeout(resolve)
        })
        process.removeAllListeners('unhandledRejection')
        listeners.forEach(listener => process.on('unhandledRejection', listener))
        onUnhandledRejection.mockClear()
        vi.restoreAllMocks()
      })

      it('should load the page and keep the HTML of the server', async () => {
        const context = await ready({
          routes,
          pages: [
            page('home', loadable(() => Promise.resolve({
              default: 'Home Page'
            }))),
            failed('Failed Page')
          ],
          router: integrationRouter
        })

        expect(context.get(Page$)()?.default).toBe('Home Page')
        expect(document.getElementById(ROOT_ID)!.textContent).toBe('Home from the server')
      })

      it('should show the failed page on a clean root when the page fails to load', async () => {
        const context = await ready({
          routes,
          pages: [
            page('home', loadable(() => Promise.reject(error))),
            failed('Failed Page')
          ],
          router: integrationRouter
        })

        expect(context.get(Page$)()?.default).toBe('Failed Page')
        expect(document.getElementById(ROOT_ID)!.childNodes).toHaveLength(0)
        expect(location.reload).not.toHaveBeenCalled()
      })

      it('should load the document anew when a page fails to load on a navigation', async () => {
        const context = await ready({
          routes,
          pages: [
            page('home', 'Home Page'),
            page('about', loadable(() => Promise.reject(error), 'About Fallback')),
            failed('Failed Page')
          ],
          router: integrationRouter
        })

        context.get(Navigation$).push('/about')

        await vi.waitFor(() => expect(location.reload).toHaveBeenCalledOnce())

        expect(context.get(Page$)()?.default).toBe('About Fallback')
      })

      it('should load the document anew when a page has failed to load before the navigation', async () => {
        const pages = [
          page('home', 'Home Page'),
          page('about', loadable(() => Promise.reject(error), 'About Fallback')),
          failed('Failed Page')
        ]
        const context = await ready({
          routes,
          pages,
          router: integrationRouter
        })

        // As a link does under the pointer
        await expect(loadPage(pages, 'about')).rejects.toBe(error)

        expect(location.reload).not.toHaveBeenCalled()

        context.get(Navigation$).push('/about')

        expect(location.reload).toHaveBeenCalledOnce()
      })

      it('should show the failed page when a page fails to load offline', async () => {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)

        const context = await ready({
          routes,
          pages: [
            page('home', 'Home Page'),
            page('about', loadable(() => Promise.reject(error), 'About Fallback')),
            failed('Failed Page')
          ],
          router: integrationRouter
        })

        context.get(Navigation$).push('/about')

        await vi.waitFor(() => expect(context.get(Page$)()?.default).toBe('Failed Page'))

        expect(location.reload).not.toHaveBeenCalled()
      })

      it('should show the failed page when a layout fails to load', async () => {
        const context = await ready({
          routes,
          pages: [
            layout(loadable(() => Promise.reject(error)), [
              page('home', 'Home Page')
            ]),
            failed('Failed Page')
          ],
          router: integrationRouter
        })

        expect(context.get(Page$)()?.default).toBe('Failed Page')
      })

      it('should leave the failed load unhandled for error monitoring', async () => {
        await ready({
          routes,
          pages: [
            page('home', loadable(() => Promise.reject(error))),
            failed('Failed Page')
          ],
          router: integrationRouter
        })
        await vi.waitFor(() => expect(onUnhandledRejection).toHaveBeenCalledOnce())

        expect(onUnhandledRejection.mock.calls[0][0]).toBe(error)
      })

      it('should reject and keep the HTML of the server when the pages have no failed page', async () => {
        await expect(ready({
          routes,
          pages: [
            page('home', loadable(() => Promise.reject(error)))
          ],
          router: integrationRouter
        })).rejects.toBe(error)

        expect(document.getElementById(ROOT_ID)!.textContent).toBe('Home from the server')
      })
    })
  })
})
