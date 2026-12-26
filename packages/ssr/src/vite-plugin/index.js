import path from 'node:path'
import {
  mkdir,
  rename
} from 'node:fs/promises'
import { build } from 'vite'
import * as Chunkname from './chunkname.js'
import { isPageRequest } from './request.js'
import {
  clientTransformFilter,
  clientTransformFilterFallback,
  serverTransformFilter,
  serverTransformFilterFallback,
  transformClient,
  transformServer
} from './transform.js'

/**
 * A Vite plugin for nano_kit SSR posibilities.
 * @param {import('./index.d.ts').SsrPluginOptions} options
 * @param {import('./index.d.ts').SsrPluginAdapter} adapter
 * @returns {import('vite').Plugin[]} Vite plugin
 */
export default function SsrPlugin(options, adapter) {
  const {
    index: appIndex,
    client: clientPath = adapter.clientPath,
    renderer: rendererPath = adapter.rendererPath,
    server: serverPath,
    clientDir = 'client',
    rendererDir = 'renderer',
    serverDir = 'server',
    nativeMagicString = true,
    inject = {},
    dev = {}
  } = options
  let sourceConfig = {}
  let isSsrBuild
  let isForeignBuild
  let writtenManifestPath
  let movedManifestPath

  return [
    {
      name: '@nano_kit/ssr/vite-plugin:config',
      config() {
        if (nativeMagicString) {
          return {
            experimental: {
              nativeMagicString: true
            }
          }
        }
      }
    },
    {
      name: '@nano_kit/ssr/vite-plugin:transform:client',
      apply: 'build',

      transform: {
        // After the compilers, which turn components such as .svelte into JS
        order: 'post',
        filter: clientTransformFilter,
        handler(code, id, meta) {
          if (meta?.ssr || !clientTransformFilterFallback(id, code)) {
            return null
          }

          const ast = this.parse(code)

          return transformClient(meta.magicString, ast, code)
        }
      }
    },
    {
      name: '@nano_kit/ssr/vite-plugin:transform:server',
      apply: 'build',

      resolveId(id) {
        if (id === Chunkname.VIRTUAL_ID) {
          return Chunkname.RESOLVED_VIRTUAL_ID
        }
      },

      load(id) {
        if (id === Chunkname.RESOLVED_VIRTUAL_ID) {
          return Chunkname.CODE
        }
      },

      transform: {
        filter: serverTransformFilter,
        handler(code, id, meta) {
          if (!meta?.ssr || !serverTransformFilterFallback(id, code)) {
            return null
          }

          const ast = this.parse(code)
          const root = this.environment.config.root
          const resolve = async (source) => {
            const result = await this.resolve(source, id)

            if (!result) {
              return null
            }

            return path.relative(root, result.id)
          }

          return transformServer(meta.magicString, ast, code, resolve)
        }
      }
    },
    {
      name: '@nano_kit/ssr/vite-plugin:virtual',
      resolveId(id, importer, options) {
        const baseUrl = this.environment.config.base ?? '/'

        if (id === 'virtual:app-index') {
          return this.resolve(appIndex, importer, {
            ...options,
            isEntry: true
          })
        }

        if (id === 'virtual:app-renderer') {
          // `skipSelf: false` lets the adapter's default renderer (a virtual id
          // that only this plugin's `resolveId` below knows how to handle) resolve;
          // otherwise `this.resolve` would skip this plugin and return `null`.
          return this.resolve(rendererPath, importer, {
            ...options,
            skipSelf: false
          })
        }

        if (
          id === adapter.clientPath || id === `${baseUrl}${adapter.clientPath}`
        ) {
          return adapter.clientPath
        }

        if (
          id === adapter.rendererPath || id === `${baseUrl}${adapter.rendererPath}`
        ) {
          return adapter.rendererPath
        }
      },
      load(id) {
        if (id === adapter.clientPath) {
          return adapter.loadClient()
        }

        if (id === adapter.rendererPath) {
          return adapter.loadRenderer()
        }
      }
    },
    {
      name: '@nano_kit/ssr/vite-plugin:serve',

      apply(config, env) {
        // Another tool serves the pages, as Storybook does in its dev server: the server
        // is not the app's, so it is left as it is
        return env.command === 'serve' && config.appType !== 'custom'
      },

      config(config) {
        // An SSR app has no index.html for Vite to crawl for dependencies, so it would find them
        // page by page, re-bundling and reloading each time. The crawl starts at the client entry,
        // or at the app index when that entry is the adapter's virtual module, which it cannot read.
        if (!config.optimizeDeps?.entries) {
          const entry = clientPath === adapter.clientPath ? appIndex : clientPath

          return {
            optimizeDeps: {
              entries: [entry]
            }
          }
        }
      },

      configureServer(server) {
        const { logger } = server.config

        return () => {
          server.middlewares.use(async (req, res, next) => {
            if (!isPageRequest(req)) {
              return next()
            }

            try {
              const url = req.originalUrl || '/'

              logger.info(`handling ${req.originalUrl}`, {
                timestamp: true
              })

              const started = Date.now()
              const { renderer } = await server.ssrLoadModule(rendererPath)

              renderer.options.dehydrate = dev.dehydrate !== false
              renderer.options.inject = inject
              renderer.manifest[clientPath] = {
                file: clientPath,
                name: 'client',
                src: clientPath,
                isEntry: true
              }

              const result = await renderer.render(url, {
                cookie: req.headers.cookie,
                acceptLanguage: req.headers['accept-language'],
                userAgent: req.headers['user-agent'],
                forwarded: dev.forwarded?.(req)
              })
              const setCookieHeaders = result.setCookieHeaders
                ? {
                  'Set-Cookie': result.setCookieHeaders
                }
                : null

              if (result.error) {
                server.ssrFixStacktrace(result.error)
                logger.error(`failed to render ${url}, the failed page is rendered in its place:\n${result.error.stack ?? result.error}`, {
                  timestamp: true
                })
              }

              if (result.redirect) {
                logger.info(`redirecting ${url} to ${result.redirect} with status ${result.statusCode} in ${Date.now() - started}ms`, {
                  timestamp: true
                })

                res.writeHead(result.statusCode, {
                  Location: result.redirect,
                  ...setCookieHeaders
                })
                res.end()
              } else if (result.html !== null) {
                const html = await server.transformIndexHtml(url, result.html)

                logger.info(`rendered ${url} in ${Date.now() - started}ms`, {
                  timestamp: true
                })

                res.writeHead(result.statusCode, {
                  'Content-Type': 'text/html',
                  ...setCookieHeaders
                })
                res.end(html)
              } else {
                logger.info(`route ${url} not found`, {
                  timestamp: true
                })
                next()
              }
            } catch (e) {
              server.ssrFixStacktrace(e)
              res.writeHead(500, {
                'Content-Type': 'text/html'
              })
              next(e)
            }
          })
        }
      }
    },
    {
      name: '@nano_kit/ssr/vite-plugin:build',
      apply: 'build',

      config(config, env) {
        // Another tool has chosen what to build, as Storybook does for its preview: the build
        // is not the app's, so it is left as it is, with no server build after it
        isForeignBuild = (config.build?.rolldownOptions?.input ?? config.build?.rollupOptions?.input) !== undefined

        if (isForeignBuild) {
          return
        }

        sourceConfig = config
        isSsrBuild = env.isSsrBuild

        const outDir = config.build?.outDir || 'dist'
        const outClientDir = path.join(outDir, clientDir)
        const outRendererDir = path.join(outDir, rendererDir)
        const outServerDir = serverPath && path.join(outDir, serverDir)
        const manifestOption = config.build?.manifest || true
        const manifestFile = typeof manifestOption === 'string'
          ? manifestOption
          : path.join('.vite', 'manifest.json')
        // Vite writes the manifest among the files of the client build, which a static server serves,
        // so after the client build it moves to the root of the output, which no build empties
        const manifestPath = path.join(outDir, manifestFile)
        const root = path.resolve(config.root || '')
        const define = {
          'import.meta.env.MANIFEST': JSON.stringify(manifestPath),
          'import.meta.env.SSR_INJECT': JSON.stringify(inject)
        }

        writtenManifestPath = path.resolve(root, outClientDir, manifestFile)
        movedManifestPath = path.resolve(root, manifestPath)

        if (isSsrBuild) {
          const bundlerOptions = {
            input: serverPath ?? rendererPath,
            output: {
              entryFileNames: 'index.js'
            }
          }

          return {
            define,
            build: {
              // Only the files of the client build are served
              copyPublicDir: false,
              sourcemap: true,
              rollupOptions: bundlerOptions,
              rolldownOptions: bundlerOptions,
              outDir: outServerDir || outRendererDir
            }
          }
        }

        const bundlerOptions = {
          input: clientPath
        }

        return {
          define,
          build: {
            rollupOptions: bundlerOptions,
            rolldownOptions: bundlerOptions,
            outDir: outClientDir,
            manifest: manifestOption
          }
        }
      },

      async closeBundle(error) {
        if (!error && !isForeignBuild && !isSsrBuild) {
          await mkdir(path.dirname(movedManifestPath), {
            recursive: true
          })
          await rename(writtenManifestPath, movedManifestPath)

          if (sourceConfig.build?.ssr !== false) {
            await build({
              ...sourceConfig,
              configFile: false,
              build: {
                ...sourceConfig.build,
                ssr: true
              }
            })
          }
        }
      }
    }
  ]
}
