import path from 'node:path'
import { once } from 'node:events'
import {
  access,
  rm,
  readFile
} from 'node:fs/promises'
import { createServer as createHttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  vi,
  describe,
  it,
  expect,
  afterAll,
  onTestFinished
} from 'vitest'
import {
  type AppType,
  type Plugin,
  type UserConfig,
  build,
  createServer
} from 'vite'
import SsrPlugin, { type SsrPluginOptions } from './index.js'

const testDir = path.join(import.meta.dirname, '..', '..', 'test')
const testAppDir = path.join(testDir, 'app')
const outDir = path.join(testAppDir, 'dist')
const adapter = {
  clientPath: 'virtual-client.js',
  rendererPath: 'virtual-renderer.js',
  loadClient: () => readFile(path.join(testAppDir, 'virtual-client.js'), 'utf-8'),
  loadRenderer: () => readFile(path.join(testAppDir, 'virtual-renderer.js'), 'utf-8')
}
const input = path.join(testAppDir, 'index.js')
const plugin = SsrPlugin({
  index: input
}, adapter)

describe('ssr', () => {
  describe('vite-plugin', () => {
    afterAll(async () => {
      await rm(outDir, {
        recursive: true,
        force: true
      })
    })

    it('should remove exported Stores$, Cache$ and StatusCode$ functions from client bundle', async () => {
      const clientTransformPlugin = plugin.find(p => p.name === '@nano_kit/ssr/vite-plugin:transform:client')!
      const result: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        build: {
          outDir,
          minify: false,
          rolldownOptions: {
            input
          }
        },
        plugins: [clientTransformPlugin]
      })
      const output = result.output.filter((c: any) => c.facadeModuleId?.includes('ssr/test/app'))

      expect(output[0].code).not.toContain('Stores$')
      expect(output[0].code).not.toContain('Cache$')
      expect(output[0].code).not.toContain('StatusCode$')
      expect(output[1].code).not.toContain('Stores$')
      expect(output[1].code).not.toContain('Cache$')
      expect(output[1].code).not.toContain('StatusCode$')
      expect(output[2].code).not.toContain('Stores$')
      expect(output[2].code).not.toContain('Cache$')
      expect(output[2].code).not.toContain('StatusCode$')
      expect(output[3].code).not.toContain('Stores$')
      expect(output[3].code).not.toContain('Cache$')
      expect(output[3].code).not.toContain('StatusCode$')
    })

    it('should remove Stores$ and StatusCode$ of a page behind an index file, with the stores of other modules they use', async () => {
      const clientTransformPlugin = plugin.find(p => p.name === '@nano_kit/ssr/vite-plugin:transform:client')!
      const result: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        build: {
          outDir,
          minify: false,
          rolldownOptions: {
            input
          }
        },
        plugins: [clientTransformPlugin]
      })
      const chunk = result.output.find((c: any) => c.facadeModuleId?.endsWith('garden/index.js'))

      expect(chunk.code).toContain('function Garden()')
      expect(chunk.code).not.toContain('Stores$')
      expect(chunk.code).not.toContain('StatusCode$')
      expect(chunk.code).not.toContain('Soil')
    })

    it('should remove Stores$ from a Svelte page when the Svelte plugin is listed after the SSR plugin', async () => {
      const clientTransformPlugin = plugin.find(p => p.name === '@nano_kit/ssr/vite-plugin:transform:client')!
      // As vite-plugin-svelte compiles a component, in the normal order:
      // the module script stays at the top level, the component becomes the default export
      const sveltePlugin: Plugin = {
        name: 'svelte',
        transform: {
          filter: {
            id: /\.svelte$/
          },
          handler(code) {
            const [, script, markup] = code.match(/<script module>([\s\S]*)<\/script>([\s\S]*)/)!

            return {
              code: `${script}\nexport default function Page() {\n  return ${JSON.stringify(markup.trim())}\n}\n`,
              moduleType: 'js'
            }
          }
        }
      }
      const result: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        build: {
          outDir,
          minify: false,
          rolldownOptions: {
            input: path.join(testAppDir, 'pond.svelte'),
            // Keep the exports of the page, as a dynamic import of it does
            preserveEntrySignatures: 'strict'
          }
        },
        plugins: [clientTransformPlugin, sveltePlugin]
      })
      const chunk = result.output.find((c: any) => c.facadeModuleId?.endsWith('pond.svelte'))

      expect(chunk.code).toContain('function Page()')
      expect(chunk.code).not.toContain('Stores$')
      expect(chunk.code).not.toContain('Water')
    })

    it('should attach chunk name to dynamic imports in server bundle', async () => {
      const plugins = plugin.filter(
        p => p.name === '@nano_kit/ssr/vite-plugin:transform:server' || p.name === '@nano_kit/ssr/vite-plugin:virtual'
      )
      const result: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        build: {
          ssr: true,
          outDir,
          minify: false,
          rolldownOptions: {
            input
          }
        },
        plugins
      })
      const chunk = result.output.find((c: any) => c.type === 'chunk' && c.isEntry)

      expect(chunk).toBeDefined()
      expect(chunk.code).toContain('__attachChunkname')
      expect(chunk.code).toContain('"home.js"')
      expect(chunk.code).toContain('"about.js"')
    })

    it('should work with index option', async () => {
      const clientResult: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: plugin,
        build: {
          minify: false,
          ssr: false
        }
      })
      const rendererResult: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: plugin,
        build: {
          minify: false,
          ssr: true
        }
      })
      const clientChunk = clientResult.output.find((c: any) => c.facadeModuleId?.endsWith(adapter.clientPath))

      expect(clientChunk).toBeDefined()
      expect(clientChunk.code).toContain('console.log("App index"')
      expect(clientChunk.code).toContain('console.log("Virtual client:"')
      expect(clientChunk.code).not.toContain('__attachChunkname')

      const clientPageChunk = clientResult.output.find((c: any) => c.facadeModuleId?.endsWith('home.js'))

      expect(clientPageChunk).toBeDefined()
      expect(clientPageChunk.code).toContain('"Home Page"')
      expect(clientPageChunk.code).not.toContain('Stores$')

      const manifest = clientResult.output.find((c: any) => c.fileName === '.vite/manifest.json')

      expect(manifest).toBeDefined()

      const rendererChunk = rendererResult.output.find((c: any) => c.facadeModuleId?.endsWith(adapter.rendererPath))

      expect(rendererChunk).toBeDefined()
      expect(rendererChunk.code).toContain('console.log("App index"')
      expect(rendererChunk.code).toContain('console.log("Virtual renderer:"')
      expect(rendererChunk.code).toContain('__attachChunkname')

      const rendererPageChunk = rendererResult.output.find((c: any) => c.facadeModuleId?.endsWith('home.js'))

      expect(rendererPageChunk).toBeDefined()
      expect(rendererPageChunk.code).toContain('"Home Page"')
      expect(rendererPageChunk.code).toContain('Stores$')
    })

    it('should work with client and renderer options', async () => {
      const plugin = SsrPlugin({
        client: path.join(testAppDir, 'client.js'),
        renderer: path.join(testAppDir, 'renderer.js')
      }, adapter)
      const clientResult: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: plugin,
        build: {
          minify: false,
          ssr: false
        }
      })
      const rendererResult: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: plugin,
        build: {
          minify: false,
          ssr: true
        }
      })
      const clientChunk = clientResult.output.find((c: any) => c.facadeModuleId.endsWith('client.js'))

      expect(clientChunk).toBeDefined()
      expect(clientChunk.code).toContain('console.log("App index"')
      expect(clientChunk.code).toContain('console.log("Client:"')
      expect(clientChunk.code).not.toContain('__attachChunkname')

      const clientPageChunk = clientResult.output.find((c: any) => c.facadeModuleId?.endsWith('home.js'))

      expect(clientPageChunk).toBeDefined()
      expect(clientPageChunk.code).toContain('"Home Page"')
      expect(clientPageChunk.code).not.toContain('Stores$')

      const manifest = clientResult.output.find((c: any) => c.fileName === '.vite/manifest.json')

      expect(manifest).toBeDefined()

      const rendererChunk = rendererResult.output.find((c: any) => c.facadeModuleId.endsWith('renderer.js'))

      expect(rendererChunk).toBeDefined()
      expect(rendererChunk.code).toContain('console.log("App index"')
      expect(rendererChunk.code).toContain('console.log("Renderer:"')
      expect(rendererChunk.code).toContain('__attachChunkname')

      const rendererPageChunk = rendererResult.output.find((c: any) => c.facadeModuleId?.endsWith('home.js'))

      expect(rendererPageChunk).toBeDefined()
      expect(rendererPageChunk.code).toContain('"Home Page"')
      expect(rendererPageChunk.code).toContain('Stores$')
    })

    it('should build the server entry with virtual:app-renderer when server option is set', async () => {
      const plugin = SsrPlugin({
        index: input,
        server: path.join(testAppDir, 'server.js')
      }, adapter)
      const serverResult: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: plugin,
        build: {
          minify: false,
          ssr: true
        }
      })
      const serverChunk = serverResult.output.find((c: any) => c.facadeModuleId?.endsWith('server.js'))

      expect(serverChunk).toBeDefined()
      expect(serverChunk.fileName).toBe('index.js')
      expect(serverChunk.code).toContain('console.log("Server:"')
      expect(serverChunk.code).toContain('console.log("Virtual renderer:"')
      expect(serverChunk.code).toContain('__attachChunkname')

      const serverPageChunk = serverResult.output.find((c: any) => c.facadeModuleId?.endsWith('home.js'))

      expect(serverPageChunk).toBeDefined()
      expect(serverPageChunk.code).toContain('"Home Page"')
      expect(serverPageChunk.code).toContain('Stores$')
    })

    it('should move the manifest out of the files of the client build', async () => {
      await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: plugin,
        build: {
          minify: false
        }
      })

      const manifest = JSON.parse(await readFile(path.join(outDir, '.vite', 'manifest.json'), 'utf-8')) as Record<string, {
        isEntry?: boolean
      }>
      const renderer = await readFile(path.join(outDir, 'renderer', 'index.js'), 'utf-8')

      await expect(access(path.join(outDir, 'client', '.vite', 'manifest.json'))).rejects.toThrow('ENOENT')
      expect(Object.values(manifest).some(chunk => chunk.isEntry)).toBe(true)
      expect(renderer).toContain(JSON.stringify(path.join('dist', '.vite', 'manifest.json')))
    })

    it.each([
      ['renderer', plugin],
      [
        'server',
        SsrPlugin({
          index: input,
          server: path.join(testAppDir, 'server.js')
        }, adapter)
      ]
    ])('should copy the public files to the client build and not to the %s build', async (serverDir, plugins) => {
      await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins,
        build: {
          minify: false
        }
      })

      await expect(access(path.join(outDir, 'client', 'robots.txt'))).resolves.toBeUndefined()
      await expect(access(path.join(outDir, serverDir, 'index.js'))).resolves.toBeUndefined()
      await expect(access(path.join(outDir, serverDir, 'robots.txt'))).rejects.toThrow('ENOENT')
    })

    it('should leave alone a build whose input another tool has chosen', async () => {
      const loadRenderer = vi.fn(adapter.loadRenderer)
      const plugin = SsrPlugin({
        index: input
      }, {
        ...adapter,
        loadRenderer
      })
      const foreignInput = path.join(testAppDir, 'about.js')
      // As Storybook builds its preview: with its own input, set before the other plugins run
      const foreignPlugin = {
        name: 'foreign-input',
        enforce: 'pre' as const,
        config(config: UserConfig) {
          config.build = {
            ...config.build,
            rolldownOptions: {
              ...config.build?.rolldownOptions,
              input: foreignInput
            }
          }
        }
      }
      const result: any = await build({
        root: testAppDir,
        logLevel: 'silent',
        plugins: [foreignPlugin, ...plugin],
        build: {
          minify: false,
          write: false
        }
      })
      const entry = result.output.find((c: any) => c.isEntry)
      const manifest = result.output.find((c: any) => c.fileName === '.vite/manifest.json')

      expect(entry.facadeModuleId).toBe(foreignInput)
      expect(manifest).toBeUndefined()
      expect(loadRenderer).not.toHaveBeenCalled()
    })

    describe('dev server', () => {
      // Runs the middleware of the dev server for a request, with a renderer that renders no page
      async function renderInDev(options: Partial<SsrPluginOptions>) {
        const render = vi.fn(() => Promise.resolve({
          html: null,
          redirect: null,
          setCookieHeaders: null
        }))
        let middleware: any
        const server = {
          config: {
            logger: {
              info() {},
              error() {}
            }
          },
          middlewares: {
            use(fn: any) {
              middleware = fn
            }
          },
          ssrLoadModule: () => Promise.resolve({
            renderer: {
              options: {},
              manifest: {},
              render
            }
          }),
          ssrFixStacktrace() {}
        }
        const servePlugin: any = SsrPlugin({
          index: input,
          ...options
        }, adapter).find(p => p.name === '@nano_kit/ssr/vite-plugin:serve')

        servePlugin.configureServer(server)()
        await middleware({
          method: 'GET',
          originalUrl: '/',
          headers: {
            'x-forwarded-for': '203.0.113.7'
          },
          socket: {
            remoteAddress: '10.0.0.2'
          }
        }, {}, () => {})

        return (render.mock.calls[0] as unknown[])[1]
      }

      // Starts a dev server with the plugin, whose renderer has a page for every address
      async function startServer(appType?: AppType) {
        const server = await createServer({
          root: testAppDir,
          logLevel: 'silent',
          appType,
          optimizeDeps: {
            noDiscovery: true
          },
          server: {
            middlewareMode: true,
            watch: null,
            ws: false
          },
          plugins: SsrPlugin({
            index: input
          }, {
            ...adapter,
            // Not the name of a file in the test app: Vite would take the file
            rendererPath: 'page-renderer.js',
            loadRenderer: () => Promise.resolve(`export const renderer = {
              options: {},
              manifest: {},
              render: () => ({ html: '<h1>Page</h1>', statusCode: 200 })
            }`)
          })
        })
        const httpServer = createHttpServer(server.middlewares).listen(0, '127.0.0.1')

        onTestFinished(async () => {
          httpServer.close()
          await server.close()
        })
        await once(httpServer, 'listening')

        return {
          config: server.config,
          url: `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}/`
        }
      }

      it('should render a page', async () => {
        const { url } = await startServer()
        const response = await fetch(url, {
          headers: {
            accept: 'text/html'
          }
        })

        expect(response.status).toBe(200)
        await expect(response.text()).resolves.toContain('<h1>Page</h1>')
      })

      it('should render nothing for a request that is not for a page', async () => {
        const { url } = await startServer()
        const response = await fetch(url, {
          headers: {
            accept: 'image/*,*/*;q=0.8'
          }
        })

        expect(response.status).toBe(404)
      })

      it('should leave alone a server whose pages another tool serves', async () => {
        // As Storybook starts it
        const { url, config } = await startServer('custom')
        const response = await fetch(url, {
          headers: {
            accept: 'text/html'
          }
        })

        expect(response.status).toBe(404)
        expect(config.optimizeDeps.entries).toBeUndefined()
      })

      it('should pass the headers that the forwarded option makes from the request to the renderer', async () => {
        const headers = await renderInDev({
          dev: {
            forwarded: request => ({
              'x-forwarded-for': `${request.headers['x-forwarded-for']}, ${request.socket.remoteAddress}`
            })
          }
        })

        expect(headers).toMatchObject({
          forwarded: {
            'x-forwarded-for': '203.0.113.7, 10.0.0.2'
          }
        })
      })

      it('should forward no headers without the forwarded option', async () => {
        const headers = await renderInDev({})

        expect(headers).toMatchObject({
          forwarded: undefined
        })
      })
    })
  }, 30_000)
})
