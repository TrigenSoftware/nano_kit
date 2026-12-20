---
name: nano-kit-react-ssr
description: Server rendering of a React app on Nano Kit with @nano_kit/react-ssr and Vite. Apply when adding SSR to an app with @nano_kit/react-router, changing its setup or its server, or working with its redirects, status codes, cookies, error page, forwarded headers or hydration mismatches.
license: MIT
compatibility:
  - Claude Code
  - Codex
  - Cursor
  - Gemini CLI
  - GitHub Copilot
  - Windsurf
  - Cline
  - Roo Code
  - Goose
  - Continue
  - OpenCode
  - Amp
  - universal
metadata:
  author: dangreen
  tags:
    - nano_kit
    - react
    - ssr
    - vite
    - server-rendering
    - hydration
  docs:
    paths:
      - ssr-integrations/react.mdx
      - ssr/cookies.mdx
      - ssr/locale.mdx
      - ssr/forwarded-headers.mdx
    tabs:
      - React
      - React SSR
---

# @nano_kit/react-ssr

Server rendering of an app on `@nano_kit/react-router` with Vite: a plugin that builds client, renderer and server entries, a renderer that awaits page stores, collects head tags and cookies, and a client entry that hydrates. For routing see the `nano-kit-react-router` skill, for stores, DI and hydration `nano-kit-store`.

## Reference

`DOCS.md` next to this file is the documentation of the released packages from https://nano-kit.js.org. Read it for the plugin options, the renderer API, the client entry and the request-bound tokens before writing code.

## App shape

- One index file exports `routes` and `pages`; the plugin, the renderer and the client entry all read it.
- Every store is an injectable factory, never a module-level signal: one process serves many requests and each request gets its own `InjectionContext`.
- Page and layout modules export `Stores$` (the accessors the server must await and dehydrate) and `Head$` next to the default component; layout and page factories are merged, head tags by the rules of the `nano-kit-react-router` skill.
- Select services that differ between browser and server with `import.meta.env.SSR`, and keep server-only code behind it.
- `Stores$` and `StatusCode$` are server-only: the plugin removes them from the client build, but only from a module with a default export. Keep a page's default export in the same file as its `Stores$`; an index file that adds the default export over `export *` leaves them in the client build.

## Request flow

- The renderer creates a virtual navigation for the URL, builds the request context (router tokens plus the platform tokens enabled with the plugin's `inject` options), runs `Stores$` through dehydration, reads `Head$` and `StatusCode$`, and only then renders. The result carries the HTML, the status code, a redirect target and the collected `Set-Cookie` headers.
- Forward the request headers the plugin expects (`cookie`, `accept-language`, `user-agent`) into `renderer.render`, append every returned `Set-Cookie` value, and honour `redirect` and `statusCode`.
- `vite dev` serves SSR in-process; the production `server` entry is only used by the built bundle.

## Data and request state

- Configure the query client for server rendering as the SSR section of the `nano-kit-query` skill's `DOCS.md` shows and return the query data signals from `Stores$`, so the renderer waits for them and the browser restores the cache.
- Read cookies, locale and user agent through the `@nano_kit/platform-web` tokens; enable the matching `inject` options so the server provides them per request. Cookie writes made while the stores run become `Set-Cookie` headers of the response.
- Requests that the stores make during SSR come from the server, so an API sees every anonymous reader at its address and under one rate limit. Send the reader's address on with `ForwardedHeaders$`: `forwarded` of `render` in the server entry and `dev.forwarded` of the plugin, with `X-Forwarded-For` built by `forwardedFor`.
- A store that navigates during server rendering (an auth guard in `Stores$`) turns into an HTTP redirect; a URL that matches no route renders the `notFound` page with status 404 unless the module exports `statusCode`.
- A page whose `Stores$`, `Head$`, `StatusCode$` or view throw is replaced by the `failed` page with status 500. It is rendered anew in a fresh context, so nothing that the page loaded, no cookie it set and no redirect it asked for survive, and it is sent without client scripts. The renderer reports the error nowhere: check `result.error` in the server entry and log it or send it to the error tracker. Without a `failed` page, `render` rejects.
- When the status depends on loaded data (a post that does not exist), export `StatusCode$` from the page or layout module and render the missing state in the page itself. Return `undefined` from it when there is nothing to say, never `200`, so the `statusCode` of a page inside a layout is not overridden.

## Client entry and renderer

- When the code of a page fails to load on a navigation, most often because a deploy has removed its chunk, the client loads the document of that page anew by itself: write no reload of your own. The `failed` page is left for the first page of the visit and for a browser that is offline.
- The default client entry hydrates `App` from the dehydrated snapshot; write your own only to add providers or wrap the tree, and set providers before hydrating.
- Extend the renderer class only to change the HTML document; keep everything it escapes escaped when you build markup by hand.

## Avoiding hydration mismatches

- Do not read `window`, `document`, storage or the current time while creating stores, in `onMount` hooks of stores returned from `Stores$`, or during rendering; use `@nano_kit/platform-web` signals or React `useEffect` for browser-only wiring.
- Resolve locale and session from the request so the server renders the same text the client will.
- Skip a fetch that already ran on the server with the hydration guard pattern from the `nano-kit-store` skill, or rely on the query cache.

## Testing

- Test store logic with an `InjectionContext` holding `virtualNavigation` and mocked services; for the server side call the store dehydration directly and assert on the snapshot, keeping dehydration enabled.

## Pitfalls

- `Stores$` must cover the data the page needs for its first paint; a missing accessor renders empty on the server and refetches on the client.
- A query no returned signal leads to is never started on the server: reading its signals during the render subscribes nothing, so it has no data, no error, and `$loading` is false. A component whose data the server does not load draws its waiting state from "no data and no error", not from `$loading`, or the server renders it as if it had loaded nothing and the browser replaces that as the request starts.
- Return from `Stores$` the stores of what the module renders and nothing else: the server waits for every request they lead to and ships its data. A `loadable` fallback is not rendered on the server or at hydration, as the server loads every page before it renders and the browser loads its page before it hydrates; it shows only while a later navigation waits for a page's code, so the stores it reads belong in no `Stores$`.
- Async work the server cannot see (a bare promise in `onMount`) is not awaited: use `resolved`, `@nano_kit/query` or the task helpers from the Working with Tasks section of the `nano-kit-store` skill's `DOCS.md`.
- `Set-Cookie` values are returned as an array; append each one instead of joining them.
