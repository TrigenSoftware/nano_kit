import {
  type Accessor,
  type EmptyValue,
  InjectionContext,
  provide,
  dehydrate,
  run,
  get
} from '@nano_kit/store'
import {
  type Routes,
  type HeadDescriptor,
  type RouteLocationRecord,
  type PageRef,
  LocationNavigation$,
  Location$,
  Page$,
  Pages$,
  loadPages,
  virtualNavigation,
  precompose,
  sharedRouter
} from '@nano_kit/router'
import { ROOT_ID } from '../constants.js'
import type {
  KnownHeaders,
  RendererOptions,
  RenderData,
  RenderResult
} from './renderer.types.js'
import { NOT_FOUND_STATUS } from './constants.js'
import { Manifest } from './manifest.js'
import {
  escapeHtml,
  findFailedPage,
  headDescriptorToHtml,
  isStylesheet,
  responseRedirect,
  responseStatus
} from './utils.js'

export type * from './renderer.types.js'

// oxlint-disable-next-line typescript/consistent-type-imports
let platformWebPromise: Promise<typeof import('@nano_kit/platform-web')>

async function platformWeb() {
  return await (platformWebPromise ??= import('@nano_kit/platform-web'))
}

/**
 * A base class for renderers. It provides methods to load the manifest, preload the pages, and render the view. The actual rendering logic should be implemented in the subclasses.
 */
export abstract class Renderer extends Manifest {
  #router!: ($location: RouteLocationRecord<Routes>) => Accessor<PageRef<unknown> | null>
  #failedPageRef: PageRef<unknown> | undefined
  #preloading: Promise<void> | false

  constructor(public readonly options: RendererOptions) {
    super(options)

    this.#preloading = loadPages(options.pages).then(() => {
      precompose(options.pages, options.compose)
      this.#router = sharedRouter(options.pages, options.compose)
      this.#failedPageRef = findFailedPage(options.pages)
      this.#preloading = false
    })
  }

  /**
   * Generates a script to set the dehydrated state on the client.
   * The state is read with `JSON.parse`, not as an object literal, so a `__proto__` key in it stays a plain key, as it is on the server.
   * `<` is escaped so that a value containing `</script>` cannot close the tag.
   * @param dehydrated - The dehydrated state to be sent to the client.
   * @returns A string containing the script to set the dehydrated state on the client.
   */
  dehydratedScript(dehydrated: [string, unknown][]) {
    return `window.__DEHYDRATED__=JSON.parse(${JSON.stringify(JSON.stringify(dehydrated)).replace(/</g, '\\u003c')})`
  }

  /**
   * Builds the HTML document around the rendered app: `lang` and `dir` go to `<html>`, the title and the other head tags to `<head>`, the app to the root element, followed by the script with the dehydrated state.
   * The title and attribute values are escaped, `app` and `head` are inserted as is.
   * @param data - Render data.
   * @param app - The rendered HTML of the app.
   * @param head - HTML to put after the head tags, like the tags that the framework collected while rendering the app.
   * @returns A string containing the HTML document without the doctype.
   */
  document(
    data: RenderData,
    app: string,
    head = ''
  ) {
    let lang: string | EmptyValue
    let dir: string | EmptyValue
    let title: string | EmptyValue
    let tags = ''

    for (const descriptor of data.head) {
      if (descriptor.tag === 'lang') {
        lang = get(descriptor.value)
      } else if (descriptor.tag === 'dir') {
        dir = get(descriptor.value)
      } else if (descriptor.tag === 'title') {
        title = get(descriptor.value)
      } else {
        tags += headDescriptorToHtml(descriptor)
      }
    }

    return `<html${lang ? ` lang="${escapeHtml(lang)}"` : ''}${dir ? ` dir="${escapeHtml(dir)}"` : ''}><head>${title ? `<title>${escapeHtml(title)}</title>` : ''}${tags}${head}</head><body><div id="${ROOT_ID}">${app}</div><script>${this.dehydratedScript(data.dehydrated)}</script></body></html>`
  }

  // The failed page in place of the page of the URL, with the error that the page threw.
  // Without the failed page, the error goes on
  #failedPage(error: unknown): Accessor<PageRef<unknown>> {
    if (!this.#failedPageRef) {
      throw error
    }

    const page = {
      ...this.#failedPageRef,
      error
    }

    return () => page
  }

  /**
   * Prepares the data needed for rendering the view.
   * @param url - The URL for which the view should be rendered.
   * @param headers - The headers from the incoming request.
   * @param error - The error that the page of the URL threw: the data is then prepared for the failed page in its place.
   * A subclass that extends the data passes it on to `super.data` with the other arguments.
   * @returns Render data.
   */
  async data(
    url: string,
    headers?: KnownHeaders,
    error?: unknown
  ): Promise<RenderData> {
    await this.#preloading

    const {
      routes,
      pages,
      inject = {}
    } = this.options
    const locationNavigation = virtualNavigation(url, routes)
    const [$location] = locationNavigation
    const $page = error ? this.#failedPage(error) : this.#router($location)
    const dependecies = [
      provide(LocationNavigation$, locationNavigation),
      provide(Page$, $page),
      provide(Pages$, pages)
    ]
    let virtualCookieStore

    if (inject.cookieStore) {
      const {
        CookieStore$,
        VirtualCookieStore
      } = await platformWeb()

      virtualCookieStore = new VirtualCookieStore(headers?.cookie, url)

      dependecies.push(provide(CookieStore$, virtualCookieStore))
    }

    if (inject.browserLocale) {
      const {
        Locales$,
        parseLocales
      } = await platformWeb()

      dependecies.push(provide(Locales$, parseLocales(headers?.acceptLanguage)))
    }

    if (inject.userAgent) {
      const { UserAgent$ } = await platformWeb()

      dependecies.push(provide(UserAgent$, headers?.userAgent ?? ''))
    }

    // Given only by a server that forwards headers, so it needs no option to enable
    if (headers?.forwarded) {
      const { ForwardedHeaders$ } = await platformWeb()

      dependecies.push(provide(ForwardedHeaders$, headers.forwarded))
    }

    const context = new InjectionContext(dependecies)
    const page = $page()
    let head: HeadDescriptor[] = []
    let dehydrated: [string, unknown][] = []
    let status: number | undefined = NOT_FOUND_STATUS

    if (page) {
      if (this.options.dehydrate !== false) {
        const state = await dehydrate(page.Stores$!, context)
        const assets = this.getAssetsTags(page.__chunks)

        // The failed page goes without the client: with its styles, but without scripts and state
        dehydrated = error ? [] : state
        head = [
          ...run(context, page.Head$!),
          ...error ? assets.filter(isStylesheet) : assets
        ]
        status = (page.StatusCode$ && run(context, page.StatusCode$)) ?? page.statusCode
      } else {
        head = this.getAssetsTags()
        status = page.statusCode
      }
    }

    const [statusCode, redirect] = responseStatus($location(), status)
    let setCookieHeaders = null

    if (virtualCookieStore) {
      setCookieHeaders = virtualCookieStore.getSetCookieHeaders()

      if (!setCookieHeaders.length) {
        setCookieHeaders = null
      }
    }

    return {
      page,
      statusCode,
      redirect,
      context,
      head,
      dehydrated,
      setCookieHeaders,
      error
    }
  }

  /**
   * Renders the view to a string.
   * This method should be implemented by the subclass.
   * @param data - Render data.
   * @returns A string containing the rendered HTML of the view.
   */
  abstract renderToString(data: RenderData): string | Promise<string>

  /**
   * Renders the view for the given URL and returns the result.
   * When the page throws, the failed page is rendered in its place, if the pages have it, and the error comes in `error` of the result.
   * Otherwise the render rejects with the error.
   * @param url - The URL for which the view should be rendered.
   * @param headers - The headers from the incoming request.
   * @returns An object containing the rendered HTML and other render artifacts.
   */
  async render(
    url: string,
    headers?: KnownHeaders
  ): Promise<RenderResult> {
    try {
      return await this.#render(url, headers)
    } catch (error) {
      if (!this.#failedPageRef) {
        throw error
      }

      // Anew, in a fresh context where the failed page is the page of the URL
      return await this.#render(url, headers, error)
    }
  }

  // Renders the page of the URL, or, given the error that it threw, the failed page in its place
  async #render(
    url: string,
    headers?: KnownHeaders,
    error?: unknown
  ): Promise<RenderResult> {
    // Through `data`, which a subclass may extend. The data becomes the result: filled in, not copied
    const result = await this.data(url, headers, error) as RenderResult
    let html: string | null = null

    if (!result.redirect && result.page) {
      html = `<!doctype html>${await this.renderToString(result)}`

      const maybeRedirect = responseRedirect(result.context.get(Location$)())

      if (maybeRedirect) {
        [result.statusCode, result.redirect] = maybeRedirect
        html = null
      }
    }

    result.html = html

    return result
  }
}
