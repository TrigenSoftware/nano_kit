---
name: nano-kit-react-router
description: Routing in a React app with @nano_kit/react-router. Apply when adding, changing or testing routes, links, layouts, lazy pages, a 404 or an error page, navigation, state kept in the URL, page titles, head tags or scroll in an app on Nano Kit.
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
    - router
    - routing
    - signals
    - ssr
  docs:
    paths:
      - router
      - router-integrations/react.mdx
    tabs:
      - React
      - React SSR
---

# @nano_kit/react-router

`@nano_kit/router` is a signal-based router: the current location is a signal, routes are a typed table, pages and layouts are matched into a page signal, and links, head tags and scroll are utilities on top. `@nano_kit/react-router` re-exports it and adds the React pieces. For signals, stores and DI see the `nano-kit-store` skill, for component bindings `nano-kit-react`.

## Reference

`DOCS.md` next to this file is the documentation of the released packages from https://nano-kit.js.org. Read it for the route syntax, tokens, hooks, components and descriptors before writing code.

## Setup contract

- Declare the route table once, `as const`, and augment `AppContext.routes` exactly once, so `Location$`, `Navigation$`, `Paths$` and `Link` are typed by it.
- When several paths render one page, declare one route with a parameter of listed values, such as `'/gardens/:id/:tab(posts|plants)?'`, instead of several routes pointing at the same page.
- Provide `LocationNavigation$` (from `browserNavigation(routes)`), `Page$` (from `router($location, pages)`) and `Pages$` together at the root; the derived tokens come for free.
- Render with the ready-made `App`, let layouts render children through `Outlet`, and call `useSyncHead()`, `useTitleAnnouncer()`, `useLinkComponentPreload()` and `useLinkComponentAriaCurrent()` once in the root layout.
- Page modules export the component as `default` and, when needed, `Stores$` (what SSR awaits and dehydrates), `Head$` (head descriptors), `statusCode` and `StatusCode$` (the response status: a fixed one, or one that depends on the loaded data).

## URL-derived state

- Derive signals from `Location$` in an injectable `Params$` factory with `param`, `searchParams` and `searchParam`, and let stores and queries read those instead of parsing the URL in components.
- Scope a parameter to its route with `forRoute` when several pages share a parameter name; otherwise a query keyed by that parameter, still observed on the page being left, receives the destination page's value during navigation.
- Update search parameters with `navigation.replace` while the user types into a filter, so Back leaves the page instead of replaying keystrokes.
- Ask about unsaved changes with `useBlocker` in the component that holds the form, not by overriding `navigation.transition`: the override misses the browser's Back button and closing the tab. Keep `transition` for scroll bookkeeping around programmatic navigation.
- Mark a form as saved before navigating away from it, in the same handler: navigation from inside the mutation still meets unsaved changes and is held.

## Pages and head

- Split by route with `loadable(() => import(...), Fallback)`; preload on hover with the link preload hooks.
- Add `failed(FailedPage)` at the top level, outside of layouts (the types reject it inside one), and import it eagerly: the router shows it in place of a page whose code fails to load, instead of a fallback that never ends, and `App` in place of a page whose view throws, instead of a blank document; SSR renders it with status 500 in place of a page that throws. It goes without layouts, so it sets its own head tags and calls `useSyncHead()` itself, and its `Stores$` load as little as possible and nothing from the server, so that it has nothing to fail with.
- Declare the head defaults of a group of pages (a default `title`, the description, Open Graph `meta`) in the `Head$` of their layout: a page's `title`, `lang`, `dir` and `meta` with the same `name` or `property` replace the layout's, other tags are kept from both; declare `title`, `lang` and `dir` at most once in a `Head$`.
- Give every view a distinct title in `Head$` and keep values that change often, like timers, out of it: the title announcer announces every new title, and moving between two pages with the same title announces nothing. Read the title in components with `useTitle()` and in stores with `inject(Title$)`, not `document.title`.
- Scroll utilities touch `window`, and stores returned from `Stores$` are mounted on the server during dehydration: start scroll effects only in the browser.

## Testing

- Provide `virtualNavigation('/users/1', routes)` as `LocationNavigation$` (plus `Page$` and `Pages$` for component tests) and render `App`; store tests provide only `LocationNavigation$` and navigate through the returned `navigation`.

## Pitfalls

- Without `as const`, the route table loses parameter typing for `params`, `paths` and `Link`.
- `App`, `usePage`, `useSyncHead`, `useTitle` and `useTitleAnnouncer` need `Page$`; `useLinkComponentPreload` needs `Pages$`.
- Next.js announces route changes itself: with `@nano_kit/next-router`, do not add `useTitleAnnouncer`.
- The `Link` built with `linkComponent` and the DI `Link` are different components; do not mix the hooks of one with the settings of the other.
- Splat values are not encoded by the path builders; encode user input before building a splat path.
