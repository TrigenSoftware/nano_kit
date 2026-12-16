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
  Page$,
  failed,
  layout,
  loadable,
  page,
  router
} from '@nano_kit/router'
import {
  ROOT_ID,
  ready
} from './index.js'

const routes = {
  home: '/home'
}
const error = new Error('Failed to fetch dynamically imported module')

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

      it('should load the page and keep the HTML of the server', async () => {
        const context = await ready({
          routes,
          pages: [
            page('home', loadable(() => Promise.resolve({
              default: 'Home Page'
            }))),
            failed('Failed Page')
          ],
          router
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
          router
        })

        expect(context.get(Page$)()?.default).toBe('Failed Page')
        expect(document.getElementById(ROOT_ID)!.childNodes).toHaveLength(0)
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
          router: ($location, pages) => router($location, pages, () => 'Composed')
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
          router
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
          router
        })).rejects.toBe(error)

        expect(document.getElementById(ROOT_ID)!.textContent).toBe('Home from the server')
      })
    })
  })
})
