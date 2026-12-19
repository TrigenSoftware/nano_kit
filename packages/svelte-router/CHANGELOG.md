# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.5.0...v6.0.0) (2026-12-19)

### Nano Kit 6.0 🎉

#### What's new

- **Smaller and faster.** The query, router and intl packages are rewritten. An app that routes and fetches data ships 14% less Nano Kit code, and its queries run about 1.5 times faster.
- **One cache for all tabs.** With [`synced()`](https://nano-kit.js.org/query/advanced/#synced) an edit in one tab shows in the others without a request.
- **Versions of stored data.** Give [`persistence()`](https://nano-kit.js.org/query/advanced/#persistence) a version, and a new release of your app never shows data in the old format.
- **Abort without setup.** Any query or mutation can be aborted, with no extra setting.
- **Formats that mix freely.** Rich text, plurals and parameters nest in any order in [intl](https://nano-kit.js.org/intl/api/), and the new `fallback()` gives any message a default.
- **Relative navigation.** `push('?page=2')` stays on the page, as a link does.
- **Faster SSR.** A React page renders in about 15% less time, and its translations over 10 times faster.
- **Fixed edge cases.** Routes with non-English letters match, Kurdish and Hausa get the right text direction, and deleted data no longer comes back from the storage.
- **Hono 5** is supported by `@nano_kit/testing`.

#### Upgrading from 5.x

Update all `@nano_kit/*` packages at once. The breaking changes below list everything. The usual edits:

- `const [$t, $pending, $error] = messages(...)` becomes `const [$t, $error, $pending] = messages(...)`. Look for this one by hand: with the old order the code runs, but shows no loading state.
- `text()` becomes `string()`, and `text('Untitled')` becomes `fallback(string(), 'Untitled')`.
- `choose({ date: datetime() }, fn)` becomes `wrap({ date: format(datetime()) }, fn)`.
- `t.errors(type)` of `match` and `plural` becomes `t.errors({ type })`, and `range(number, options)` becomes `range(number(options))`.
- The handlers of `rich` take `(chunks, values, index)`, not `(chunks, index, values)`.
- `plural()` formats its number, `1,234` in place of `1234`. For a year use `plural('year', { useGrouping: false })`.
- `push('?page=2')` used to lead to the home page: write `push('/?page=2')` for that. The same goes for `replace()`.
- `$location().pathname` has no trailing slash, `/posts` in place of `/posts/`.
- Remove `abortable()` from the settings, and the rule `nano_kit/query-abort-signal-before-await` from the lint config.
- Pass `persistence()` to the client, not to a single query. The stored cache starts empty once after the update.
- A query setting or an intl format of your own may need a rewrite: see the notes below.

#### Where to start

- 📚 [Documentation](https://nano-kit.js.org): guides for every package
- 📊 [Comparison](https://nano-kit.js.org/getting-started/comparison/): Nano Kit next to Zustand, Jotai, Nano Stores and TanStack, with fresh measurements
- 🤖 [Agent Skills](https://nano-kit.js.org/getting-started/agent-skills/): teach your coding agent the new API

## [5.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.5.0) (2026-12-15)

### Features

* add `blocker` and `useBlocker` to ask about unsaved changes before leaving a page ([#478](https://github.com/TrigenSoftware/nano_kit/issues/478)) ([0102075](https://github.com/TrigenSoftware/nano_kit/commit/0102075de223b7594633f77c21f9892228d07531))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* add `failed` to show a page in place of a page that fails to load or to render on the server ([#446](https://github.com/TrigenSoftware/nano_kit/issues/446)) ([b950183](https://github.com/TrigenSoftware/nano_kit/commit/b95018387dc4d54d6df15a98348d0dad884f8cc3))

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v5.0.0) (2026-11-25)

Version bump to keep in sync with breaking changes in other packages.

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v4.0.0) (2026-11-20)

### ⚠ BREAKING CHANGES

* `Navigation.length`, the `canGoBack` function and the `CanGoBack$` token are
  removed. Read `navigation.$canGoBack()` instead, or `inject(Navigation$).$canGoBack` in a
  store, and give a custom `Navigation` a `$canGoBack` accessor instead of `length`.

### Bug Fixes

* tell whether going back stays in the app with `navigation.$canGoBack` ([#396](https://github.com/TrigenSoftware/nano_kit/issues/396)) ([7c22308](https://github.com/TrigenSoftware/nano_kit/commit/7c223089c84aacb70bb314af6e3f048d60df0e7e))

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.1.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.0...v3.1.0) (2026-11-14)

### Bug Fixes

* accept a `notFound()` page in a layout of its own ([#375](https://github.com/TrigenSoftware/nano_kit/issues/375)) ([fa21e7c](https://github.com/TrigenSoftware/nano_kit/commit/fa21e7c56d22a2fb1000b6b64c20619abc651a61))

## [2.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.3.0...v2.4.0) (2026-10-27)

### Features

* add the `Title$` token ([#315](https://github.com/TrigenSoftware/nano_kit/issues/315)) ([2a02c64](https://github.com/TrigenSoftware/nano_kit/commit/2a02c6411d33f00df06fcf43a4d2c9c4a91e8e75))

## [2.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v2.3.0) (2026-10-27)

### Features

* read and announce the page title ([#313](https://github.com/TrigenSoftware/nano_kit/issues/313)) ([06436c0](https://github.com/TrigenSoftware/nano_kit/commit/06436c036fc7f90323da6d9fc31154979ca18d4a))

## [2.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0...v2.0.0) (2026-10-21)

### Nano Kit 2.0 🎉

#### What's new

- **DevTools.** [`@nano_kit/devtools`](https://nano-kit.js.org/store/devtools/) is a panel right on the page to inspect your stores: your signals, their values and a log of every change.
- **Development warnings.** In development, the packages warn about common mistakes, like a missing route parameter or a missing translation.
- **Tasks on signals.** SSR and tests wait only for the data they need, not for every request in flight.
- **Smarter dependency injection.** Stores are shared between nested contexts unless a context overrides what they depend on. The new `provideAs` swaps an implementation, like a mock API in tests.
- **`SignalsMap` class.** The reactive map now has the familiar `Map` API.
- **Operators.** With static operands they return a plain value, and `pick`, `text` and `latest` are new.
- **intl.** `relativetime()` picks the unit by itself, from "5 minutes ago" to "yesterday", and `format()` messages accept signals.
- **Preact 11 and SvelteKit 3** are supported.

#### Upgrading from 1.x

The breaking changes below list everything. The usual edits:

- Node.js 24 or newer is required.
- `inject(TasksRunner$)` with `task(fn)` becomes `task($signal, fn)`, `waitTasks(pool)` becomes `waitTasks($signal)`, and `client(ssr())` or `client(tasks(), hydratable())` becomes `client(hydratable())`.
- `context.set(token, value)` becomes `context.deps.set(token, value)`. To keep a store per context, provide it in that context.
- `$getMapKey(map, key)`, `setMapKey`, `deleteMapKey` and `clearMap` become `map.$get(key)`, `map.set`, `map.delete` and `map.clear` of a `new SignalsMap()`.
- An operator with static operands returns the value, not an accessor, and `concat($first, ' ', $last)` becomes `` text`${$first} ${$last}` `` (the `f` tag in the notes below shipped as `text`).
- `resolved` keeps a falsy value as data: express an empty state with the type, such as `User | null`.
- An `effect` created in a deferred scope body no longer defers: use `deferEffect` there.
- `relativetime()` takes a moment instead of a count, and its `unit` option is gone: set `largestUnit` and `smallestUnit` to one unit to format in it.

#### Where to start

- 📚 [Documentation](https://nano-kit.js.org): guides for every package
- 🛠️ [DevTools](https://nano-kit.js.org/store/devtools/): install the panel and open it with Alt+Shift+D
- 🤖 [Agent Skills](https://nano-kit.js.org/getting-started/agent-skills/): teach your coding agent the Nano Kit API

### ⚠ BREAKING CHANGES

* the packages require Node.js 24 or newer.

### Features

* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))

### Bug Fixes

* re-render `App` when the matched page component changes ([#241](https://github.com/TrigenSoftware/nano_kit/issues/241)) ([0d44ed1](https://github.com/TrigenSoftware/nano_kit/commit/0d44ed15aa9d10b517e57a3255b4abd595f523d9))
* resolve `getLocation`, `getNavigation`, `getPaths` and `getCanGoBack` through the Svelte context ([#240](https://github.com/TrigenSoftware/nano_kit/issues/240)) ([2e465d3](https://github.com/TrigenSoftware/nano_kit/commit/2e465d36cbc0733f848301a570c52e5610559b1e))

## [1.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0-alpha.1...v1.0.0) (2026-07-22)

### Nano Kit 1.0 🎉

After a year of alphas and betas, Nano Kit is stable. It is a lightweight, modular state management ecosystem: a signals-based store, data fetching, routing, i18n, and SSR — separate packages, take only what you need. Works with React, Preact, and Svelte, with ready-made integrations for Next.js and SvelteKit.

#### Why Nano Kit

- **Fast.** Reactivity is powered by [Agera](https://github.com/TrigenSoftware/nano_kit/tree/main/packages/agera), our fork of [alien-signals](https://github.com/stackblitz/alien-signals) — one of the fastest reactivity algorithms around. In [benchmarks](https://nano-kit.js.org/getting-started/#performance) it runs within ~3% of alien-signals itself — ~3.4M subscription updates per second, roughly 1.4× faster than svelte/store and rxjs, 4.5× faster than nanostores, and an order of magnitude ahead of mobx, valtio, and jotai.
- **Small.** The whole store is ~5 kB min+brotli, a single signal — ~1.6 kB. A real React app with Nano Kit + DI bundles smaller than the same app with TanStack Query or Reatom, and our SSR stack ships 237 kB of frontend JS where TanStack Start ships 375 kB — see [bundle size comparisons](https://nano-kit.js.org/getting-started/#bundle-sizes).
- **Dependency injection out of the box.** Swap services for tests, SSR, or different platforms without context plumbing — it costs about 1 kB.
- **SSR without a meta-framework.** Streaming-friendly renderer, hydration, cookies and locale injection — a full SSR app fits in [one small hono server](https://github.com/TrigenSoftware/nano_kit/tree/main/examples/rick-and-morty/react-nano_kit-ssr).
- **TypeScript-first.** Strictly typed stores and typed route params, TypeScript 7 ready.

#### Where to start

- 📚 [Documentation](https://nano-kit.js.org) — guides for every package
- 🎓 [Tutorial](https://nano-kit.js.org/tutorial/) — build your first app step by step
- 🌤️ [Examples](https://nano-kit.js.org/examples/) — the same weather and Rick and Morty apps implemented across React, Preact, Svelte, Next.js, SvelteKit, and TanStack stacks, so you can compare like for like

#### Credits

Kida is inspired by [Nano Stores](https://github.com/nanostores/nanostores), Agera builds on [alien-signals](https://github.com/stackblitz/alien-signals) — thanks to both communities.

## [1.0.0-alpha.6](https://github.com/TrigenSoftware/nano_kit/compare/svelte-router%401.0.0-alpha.5...svelte-router%401.0.0-alpha.6) (2026-07-12)

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-alpha.5](https://github.com/TrigenSoftware/nano_kit/compare/svelte-router@1.0.0-alpha.4...svelte-router@1.0.0-alpha.5) (2026-06-15)

### Bug Fixes

* fix link component types ([#142](https://github.com/TrigenSoftware/nano_kit/issues/142)) ([1e129c5](https://github.com/TrigenSoftware/nano_kit/commit/1e129c5418eae690bf89ef62d379ea53f1a4cb02))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/svelte-router@1.0.0-alpha.3...svelte-router@1.0.0-alpha.4) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-alpha.3](https://github.com/TrigenSoftware/nano_kit/compare/svelte-router@1.0.0-alpha.2...svelte-router@1.0.0-alpha.3) (2026-05-14)

### Bug Fixes

* keep dynamic component props reactive ([d11e22c](https://github.com/TrigenSoftware/nano_kit/commit/d11e22c6a1330566043c1d0e2b6cc8d1120bfe96))

## [1.0.0-alpha.2](https://github.com/TrigenSoftware/nano_kit/compare/svelte-router@1.0.0-alpha.1...svelte-router@1.0.0-alpha.2) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-alpha.1](https://github.com/TrigenSoftware/nano_kit/compare/svelte-router@1.0.0-alpha.0...svelte-router@1.0.0-alpha.1) (2026-05-09)

### Bug Fixes

* use `svelte-package` to build package ([#124](https://github.com/TrigenSoftware/nano_kit/issues/124)) ([27e1041](https://github.com/TrigenSoftware/nano_kit/commit/27e1041428764e08bdeea33966cf8bf3a62daf9d))

## 1.0.0-alpha.0 (2026-05-08)

### Features

* introduce router adapter for Svelte ([0ed86a6](https://github.com/TrigenSoftware/nano_kit/commit/0ed86a63998b23a7bc293cf144830c1cdfed534d))
* override router functions types for better inference, remove `asModule` helper ([752f797](https://github.com/TrigenSoftware/nano_kit/commit/752f79734fe04ddb6d4e4ff34429fa00d17d4313))
* rename `inject` to `getInject` to prevent naming conflicts ([a643506](https://github.com/TrigenSoftware/nano_kit/commit/a6435065bbde4fe2ca1ea7ca6daf0dc73f584779))
* rename head sync helpers ([3e740d5](https://github.com/TrigenSoftware/nano_kit/commit/3e740d53fc13f9dad36aa4d94e65bb8f6d818804))
