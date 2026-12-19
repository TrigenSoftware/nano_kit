import { runInNewContext } from 'node:vm'
import {
  describe,
  it,
  expect,
  vi
} from 'vitest'
import {
  type Accessor,
  InjectionContext,
  hydratable,
  inject,
  mountable,
  onMount,
  run,
  signal
} from '@nano_kit/store'
import {
  type HeadDescriptor,
  Location$,
  Navigation$,
  Page$,
  dir,
  failed,
  lang,
  layout,
  meta,
  notFound,
  page,
  title
} from '@nano_kit/router'
import { ForwardedHeaders$ } from '@nano_kit/platform-web'
import type { RenderData } from './renderer.types.js'
import { renderer } from '../../test/app/renderer.js'
import { Renderer } from './renderer.js'

class PlainRenderer extends Renderer {
  renderToString() {
    return 'page'
  }
}

// Pages outside of layouts, without `Stores$` and `Head$`, a page that moves its old urls to new ones,
// and the cookie store that reads the request url too
const plainRenderer = new PlainRenderer({
  routes: {
    home: '/',
    blog: '/blog/:slug'
  },
  pages: [
    page('home', {
      default: () => 'home'
    }),
    page('blog', {
      default: () => 'blog',
      Stores$() {
        const $location = inject(Location$)
        const navigation = inject(Navigation$)
        const { slug } = $location().params as { slug: string }

        navigation.replace({
          pathname: `/posts/${slug}`
        }, true)

        return []
      }
    }),
    notFound(() => 'not found')
  ],
  compose: () => () => '',
  inject: {
    cookieStore: true
  }
})

renderer.manifest = {
  '_head-D2ODF_fA.js': {
    file: 'assets/head-D2ODF_fA.js',
    name: 'head',
    imports: [
      'app/client.js'
    ]
  },
  'app/about.js': {
    file: 'assets/about-dfrNsiL9.js',
    name: 'about',
    src: 'app/about.js',
    isDynamicEntry: true,
    imports: [
      '_head-D2ODF_fA.js',
      'app/client.js'
    ]
  },
  'app/client.js': {
    file: 'assets/client-Dfg_FsOr.js',
    name: 'client',
    src: 'app/client.js',
    isEntry: true,
    dynamicImports: [
      'app/home.js',
      'app/about.js'
    ]
  },
  'app/home.js': {
    file: 'assets/home-yocNkO-H.js',
    name: 'home',
    src: 'app/home.js',
    isDynamicEntry: true,
    imports: [
      '_head-D2ODF_fA.js',
      'app/client.js'
    ]
  }
}

plainRenderer.manifest = renderer.manifest

// Renders the view of the page, which is a function, within the injection context
class ViewRenderer extends Renderer {
  renderToString(data: RenderData) {
    const $page = data.context.get(Page$) as Accessor<{
      default?: () => string
    } | null>

    return this.document(data, run(data.context, () => $page()?.default?.() ?? ''))
  }
}

function compose($outlet: Accessor<(() => string) | null>, layout: string) {
  return () => `${layout} > ${$outlet()?.()}`
}

class MaintenanceError extends Error {}

// The data of the failed page, which loads on the server but does not go to the browser
function Message$() {
  const $message = hydratable('message', mountable(signal('')))

  onMount($message, () => {
    $message('Failed')
  })

  return $message
}

const failingRenderer = new ViewRenderer({
  routes: {
    home: '/',
    stores: '/stores',
    view: '/view',
    maintenance: '/maintenance'
  },
  pages: [
    layout('Layout', [
      page('home', (): string => 'Home'),
      page('stores', {
        default: (): string => 'Stores',
        Stores$() {
          throw new Error('Stores failed')
        }
      }),
      page('view', (): string => {
        throw new Error('View failed')
      }),
      page('maintenance', {
        default: (): string => 'Maintenance',
        Stores$() {
          throw new MaintenanceError('Down for maintenance')
        }
      })
    ]),
    failed({
      default(): string {
        const $page = inject(Page$)
        const $message = inject(Message$)

        return `${$message()}: ${($page()!.error as Error).message}`
      },
      Stores$: () => [inject(Message$)],
      Head$: () => [title('Failed')],
      StatusCode$() {
        const $page = inject(Page$)

        return $page()!.error instanceof MaintenanceError ? 503 : undefined
      }
    })
  ],
  compose
})

// The entry has styles, which the failed page keeps
failingRenderer.manifest = {
  'app/client.js': {
    file: 'assets/client-Dfg_FsOr.js',
    name: 'client',
    src: 'app/client.js',
    isEntry: true,
    css: [
      'assets/client-BfBX1Cz4.css'
    ]
  }
}

describe('ssr', () => {
  describe('renderer', () => {
    it('should render html', async () => {
      expect((await renderer.render('/')).html).toBe(
        '<!doctype html><html><head><title>Home Page</title><meta charset="utf-8" /><script type="module" src="/assets/client-Dfg_FsOr.js"></script></head><body><div id="app">Layout > Home John Doe</div><script>window.__DEHYDRATED__=JSON.parse(\'[["data",{"user":"John Doe"}]]\')</script></body></html>'
      )

      expect((await renderer.render('/about')).html).toBe(
        '<!doctype html><html><head><title>About Page</title><meta charset="utf-8" /><script type="module" src="/assets/client-Dfg_FsOr.js"></script></head><body><div id="app">Layout > About Miguel loves cheese</div><script>window.__DEHYDRATED__=JSON.parse(\'[["data",{"info":"Miguel loves cheese"}]]\')</script></body></html>'
      )
    })

    it('should respond with 200 by default', async () => {
      expect((await renderer.render('/')).statusCode).toBe(200)
    })

    it('should respond with 404 when no page matches', async () => {
      expect((await renderer.render('/nowhere')).statusCode).toBe(404)
    })

    it('should render the not found page for a path that the URL parser reads as a host', async () => {
      expect(await plainRenderer.render('///')).toMatchObject({
        statusCode: 404,
        html: '<!doctype html>page'
      })
    })

    it('should render a page without Stores$ and Head$', async () => {
      expect(await plainRenderer.render('/')).toMatchObject({
        statusCode: 200,
        html: '<!doctype html>page'
      })
    })

    it('should render a not found page that is a plain component', async () => {
      expect(await plainRenderer.render('/nowhere')).toMatchObject({
        statusCode: 404,
        html: '<!doctype html>page'
      })
    })

    it('should redirect to the path that the page builds from a parameter', async () => {
      expect(await plainRenderer.render('/blog/hello')).toMatchObject({
        statusCode: 301,
        redirect: '/posts/hello',
        html: null
      })
    })

    it('should keep a redirect on the site when dot segments of a parameter make its path look like another host', async () => {
      expect(await plainRenderer.render('/blog/..%2F%2Fevil.example')).toMatchObject({
        statusCode: 301,
        redirect: '/evil.example',
        html: null
      })
    })

    it('should respond with the status that the page gives by its dehydrated stores', async () => {
      expect((await renderer.render('/gone')).statusCode).toBe(410)
    })

    it('should respond with the status code of the page when its StatusCode$ gives none', async () => {
      expect((await renderer.render('/teapot')).statusCode).toBe(418)
    })

    it('should escape closing script tags in the dehydrated script', () => {
      expect(renderer.dehydratedScript([
        ['html', '</script><script>alert(1)</script>']
      ])).toBe('window.__DEHYDRATED__=JSON.parse(\'[["html","\\u003c/script>\\u003cscript>alert(1)\\u003c/script>"]]\')')
    })

    it('should give the client the same strings, whatever characters they have', () => {
      const client: {
        __DEHYDRATED__?: [string, string][]
      } = {}
      const dehydrated: [string, string][] = [
        ['text', 'it\'s "quoted", \\\' and \\" too, \\u003c, \n\r\t, \u2028\u2029, </script><!--']
      ]

      runInNewContext(renderer.dehydratedScript(dehydrated), {
        window: client
      })

      expect(client.__DEHYDRATED__).toEqual(dehydrated)
    })

    it('should keep a __proto__ key of the dehydrated state a plain key on the client', () => {
      const client: {
        __DEHYDRATED__?: [string, Record<string, unknown>][]
      } = {}

      runInNewContext(renderer.dehydratedScript([
        ['fields', JSON.parse('{"__proto__":{"isAdmin":true}}') as Record<string, unknown>]
      ]), {
        window: client
      })

      const [[, fields]] = client.__DEHYDRATED__!

      expect(Object.hasOwn(fields, '__proto__')).toBe(true)
      expect(fields.isAdmin).toBeUndefined()
    })

    it('should provide the headers that the server forwards to the stores of the page', async () => {
      const { context } = await plainRenderer.render('/', {
        forwarded: {
          'x-forwarded-for': '203.0.113.7'
        }
      })

      expect(context.get(ForwardedHeaders$)).toEqual({
        'x-forwarded-for': '203.0.113.7'
      })
    })

    it('should forward no headers when the server gives none', async () => {
      const { context } = await plainRenderer.render('/')

      expect(context.get(ForwardedHeaders$)).toEqual({})
    })

    describe('failed page', () => {
      it('should render the failed page with the 500 status code when the stores of the page throw', async () => {
        const result = await failingRenderer.render('/stores')

        expect(result.statusCode).toBe(500)
        expect(result.redirect).toBeNull()
        expect(result.html).toContain('<title>Failed</title>')
        expect(result.html).toContain('<div id="app">Failed: Stores failed</div>')
      })

      it('should render the failed page when the view of the page throws', async () => {
        expect(await failingRenderer.render('/view')).toMatchObject({
          statusCode: 500,
          html: expect.stringContaining('<div id="app">Failed: View failed</div>') as string
        })
      })

      it('should respond with the status that the failed page gives by the error', async () => {
        expect((await failingRenderer.render('/maintenance')).statusCode).toBe(503)
      })

      it('should give the error that the page threw in the result', async () => {
        const { error } = await failingRenderer.render('/view')

        expect(error).toBeInstanceOf(Error)
        expect((error as Error).message).toBe('View failed')
      })

      it('should send the failed page without the client: with its styles, but without scripts and state', async () => {
        const { html } = await failingRenderer.render('/stores')

        expect(html).toContain('<link rel="stylesheet" href="/assets/client-BfBX1Cz4.css" />')
        expect(html).not.toContain('<script type="module"')
        expect(html).toContain('window.__DEHYDRATED__=JSON.parse(\'[]\')')
      })

      it('should render a page that does not fail as usual', async () => {
        const {
          statusCode,
          html,
          error
        } = await failingRenderer.render('/')

        expect(statusCode).toBe(200)
        expect(html).toContain('<div id="app">Layout > Home</div>')
        expect(html).toContain('<script type="module" src="/assets/client-Dfg_FsOr.js"></script>')
        expect(error).toBeUndefined()
      })

      it('should prepare the data of the failed page through data, which a subclass may extend', async () => {
        const data = vi.spyOn(failingRenderer, 'data')

        try {
          const { error } = await failingRenderer.render('/stores')

          expect(data).toHaveBeenCalledTimes(2)
          expect(data).toHaveBeenLastCalledWith('/stores', undefined, error)
        } finally {
          data.mockRestore()
        }
      })

      it('should reject the data for the failed page with the error when the pages have no failed page', async () => {
        const error = new Error('Page failed')

        await expect(plainRenderer.data('/', undefined, error)).rejects.toBe(error)
      })

      it('should reject the render with the error of the page when the pages have no failed page', async () => {
        const error = new Error('Stores failed')
        const rendererWithoutFailedPage = new ViewRenderer({
          routes: {
            home: '/'
          },
          pages: [
            page('home', {
              default: (): string => 'Home',
              Stores$() {
                throw error
              }
            })
          ],
          compose
        })

        rendererWithoutFailedPage.manifest = renderer.manifest

        await expect(rendererWithoutFailedPage.render('/')).rejects.toBe(error)
      })

      it('should reject the render with the error of the failed page when it fails itself', async () => {
        const failedPageError = new Error('Failed page failed')
        const rendererWithFailingFailedPage = new ViewRenderer({
          routes: {
            home: '/'
          },
          pages: [
            page('home', {
              default: (): string => 'Home',
              Stores$() {
                throw new Error('Stores failed')
              }
            }),
            failed((): string => {
              throw failedPageError
            })
          ],
          compose
        })

        rendererWithFailingFailedPage.manifest = renderer.manifest

        await expect(rendererWithFailingFailedPage.render('/')).rejects.toBe(failedPageError)
      })
    })

    describe('document', () => {
      function renderData(head: HeadDescriptor[]): RenderData {
        return {
          context: new InjectionContext(),
          head,
          dehydrated: [],
          statusCode: 200,
          redirect: null,
          page: null,
          setCookieHeaders: null
        }
      }

      it('should put the app into the root element followed by the dehydrated script', () => {
        expect(renderer.document(renderData([]), '<main>App</main>')).toBe(
          '<html><head></head><body><div id="app"><main>App</main></div><script>window.__DEHYDRATED__=JSON.parse(\'[]\')</script></body></html>'
        )
      })

      it('should put lang and dir on the html element', () => {
        expect(renderer.document(renderData([lang('en'), dir('rtl')]), '')).toMatch(/^<html lang="en" dir="rtl"><head>/)
      })

      it('should put the title before the other head tags', () => {
        expect(renderer.document(renderData([
          meta({
            charSet: 'utf-8'
          }),
          title('Home')
        ]), '')).toContain('<head><title>Home</title><meta charset="utf-8" /></head>')
      })

      it('should put the given head after the head tags', () => {
        expect(renderer.document(renderData([
          title('Home')
        ]), '', '<style>main{}</style>')).toContain('<head><title>Home</title><style>main{}</style></head>')
      })

      it('should escape the title, lang and dir', () => {
        const html = renderer.document(renderData([
          lang('en" onload="x'),
          dir('rtl" onload="x' as 'rtl'),
          title('Tom & "Jerry" <3')
        ]), '')

        expect(html).toContain('<html lang="en&quot; onload=&quot;x" dir="rtl&quot; onload=&quot;x">')
        expect(html).toContain('<title>Tom &amp; &quot;Jerry&quot; &lt;3</title>')
      })

      it('should omit empty title, lang and dir', () => {
        expect(renderer.document(renderData([
          lang(''),
          dir(null),
          title('')
        ]), '')).toMatch(/^<html><head><\/head>/)
      })
    })
  })
})
