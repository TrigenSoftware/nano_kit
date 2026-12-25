# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.1...v6.4.0) (2026-12-25)

### Features

* add `toggleOf` to bind checkboxes to an array and radios to a value, and `fileUrl` to show a chosen file before it is sent ([#549](https://github.com/TrigenSoftware/nano_kit/issues/549)) ([c6ffeec](https://github.com/TrigenSoftware/nano_kit/commit/c6ffeec570f0aef98835a8c80141ff2b96e26c3d))

## [6.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.0...v6.2.1) (2026-12-21)

### Bug Fixes

* listen for the install offer as soon as `$installState` is imported ([#517](https://github.com/TrigenSoftware/nano_kit/issues/517)) ([cc2d6be](https://github.com/TrigenSoftware/nano_kit/commit/cc2d6beb0de09010f0836dcf20408699f4247b34))

## [6.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.1.1...v6.2.0) (2026-12-20)

### Features

* add `$installState` and `promptInstall` to offer installing the app ([#512](https://github.com/TrigenSoftware/nano_kit/issues/512)) ([58a8e52](https://github.com/TrigenSoftware/nano_kit/commit/58a8e527a21ca5e95b9454fda1992aa3174b9862))

### Performance Improvements

* leave the storage adapters out of the bundles that do not use them ([#514](https://github.com/TrigenSoftware/nano_kit/issues/514)) ([6ae338d](https://github.com/TrigenSoftware/nano_kit/commit/6ae338ddf0314f3cfb523531b7c049d875eee81d))

## [6.1.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.0...v6.1.1) (2026-12-20)

### Bug Fixes

* work where the browser denies `BroadcastChannel` and IndexedDB ([#508](https://github.com/TrigenSoftware/nano_kit/issues/508)) ([79fcaf4](https://github.com/TrigenSoftware/nano_kit/commit/79fcaf45b66f72db56035d4ff1fff10fce4177f5)), closes [#507](https://github.com/TrigenSoftware/nano_kit/issues/507)

## [6.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v6.0.0) (2026-12-19)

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

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* add `ForwardedHeaders$` to send the address of the reader on with the requests of server rendering ([#454](https://github.com/TrigenSoftware/nano_kit/issues/454)) ([f574230](https://github.com/TrigenSoftware/nano_kit/commit/f5742307882476f4eb3805c922ef4eeedfaf8dab)), closes [#450](https://github.com/TrigenSoftware/nano_kit/issues/450)

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.2...v5.0.0) (2026-11-25)

### Features

* add `localeCodec` and `selectLocale` to keep a locale from a request to the supported ones ([#429](https://github.com/TrigenSoftware/nano_kit/issues/429)) ([34236ed](https://github.com/TrigenSoftware/nano_kit/commit/34236ed8b3f93918da356db01837bbdf02bd7e58))

### Bug Fixes

* keep storage and broadcast helpers inert on the server ([#424](https://github.com/TrigenSoftware/nano_kit/issues/424)) ([a76f77f](https://github.com/TrigenSoftware/nano_kit/commit/a76f77fcf0f1d7d5a9923969feb96641c62a77a6))
* throw at the call of `VirtualCookieStore` `set` and `delete`, so a rejected cookie fails its request, not the process ([#423](https://github.com/TrigenSoftware/nano_kit/issues/423)) ([3822bdb](https://github.com/TrigenSoftware/nano_kit/commit/3822bdbb19ebe3e1d0b4e2c7be8c3fef1bcb84d0))

## [4.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.2.2) (2026-11-24)

### Bug Fixes

* read the request path as the browser does and never fail on a malformed one ([#411](https://github.com/TrigenSoftware/nano_kit/issues/411)) ([93e9bd7](https://github.com/TrigenSoftware/nano_kit/commit/93e9bd7bc66dddfa799a68012e6a4954457f789d))
* reject a cookie name or value that `cookieStore` rejects in the browser ([#415](https://github.com/TrigenSoftware/nano_kit/issues/415)) ([346eb06](https://github.com/TrigenSoftware/nano_kit/commit/346eb0650c18142be65a7396d5ca3b9fb307feb7))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v4.0.0) (2026-11-20)

Version bump to keep in sync with breaking changes in other packages.

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.0.1...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.0.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v3.0.1) (2026-11-14)

### Bug Fixes

* match `browserLocale()` by language, so `ro-RO` resolves to `ro` and `pt-PT` to `pt-BR` ([#373](https://github.com/TrigenSoftware/nano_kit/issues/373)) ([617df34](https://github.com/TrigenSoftware/nano_kit/commit/617df34c32913054f579b4d4cdfa191d6348ae03))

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

* accept `null` in `parseLocales` for a missing `Accept-Language` header ([#244](https://github.com/TrigenSoftware/nano_kit/issues/244)) ([1e29516](https://github.com/TrigenSoftware/nano_kit/commit/1e295161c9c2cb38c40601c849a91cc790324a55))
* broadcast `broadcasted` writes and resets while the signal is not observed ([#247](https://github.com/TrigenSoftware/nano_kit/issues/247)) ([2696386](https://github.com/TrigenSoftware/nano_kit/commit/26963862b0bb73136d31acabff82df2713ea0d6e))
* expire a cookie immediately with `maxAge: 0` ([#248](https://github.com/TrigenSoftware/nano_kit/issues/248)) ([bae248e](https://github.com/TrigenSoftware/nano_kit/commit/bae248e0ab35d34025ec8c1d64b1454ebd79b672))
* round-trip any value through the cookie storage on the server and in the browser ([#289](https://github.com/TrigenSoftware/nano_kit/issues/289)) ([8ed53a3](https://github.com/TrigenSoftware/nano_kit/commit/8ed53a3de08c9c6ef02aaa85111fded634132a11))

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

## [1.0.0-alpha.7](https://github.com/TrigenSoftware/nano_kit/compare/platform-web%401.0.0-alpha.6...platform-web%401.0.0-alpha.7) (2026-07-12)

### Features

* add `serializeCookies` ssr helper to cookie store ([543d1d6](https://github.com/TrigenSoftware/nano_kit/commit/543d1d6dbf4c43c864275a2e53ad1f31429b6a13))

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-alpha.6](https://github.com/TrigenSoftware/nano_kit/compare/platform-web@1.0.0-alpha.5...platform-web@1.0.0-alpha.6) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-alpha.5](https://github.com/TrigenSoftware/nano_kit/compare/platform-web@1.0.0-alpha.4...platform-web@1.0.0-alpha.5) (2026-05-28)

### Features

* add browserLocale overloads ([3875179](https://github.com/TrigenSoftware/nano_kit/commit/38751796ff56e4e4753e89f5bf6f50bf0cc9509d))
* add user agent injection token ([8a5331a](https://github.com/TrigenSoftware/nano_kit/commit/8a5331ac5e5e551268a0ed6d432fa432146733a7))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/platform-web@1.0.0-alpha.3...platform-web@1.0.0-alpha.4) (2026-05-14)

### Features

* add browser locale helper ([967a12c](https://github.com/TrigenSoftware/nano_kit/commit/967a12c6a15759be9eb222862a434259ca9e0643))
* add cookie store and locale helpers ([a6fb07d](https://github.com/TrigenSoftware/nano_kit/commit/a6fb07dc3d82790dc31796a7ed13ff0f9e118a7e))

## [1.0.0-alpha.3](https://github.com/TrigenSoftware/nano_kit/compare/platform-web@1.0.0-alpha.2...platform-web@1.0.0-alpha.3) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-alpha.2](https://github.com/TrigenSoftware/nano_kit/compare/platform-web@1.0.0-alpha.1...platform-web@1.0.0-alpha.2) (2026-04-29)

### Bug Fixes

* respect options when deleting cookie ([5ab0c9f](https://github.com/TrigenSoftware/nano_kit/commit/5ab0c9f285bf809d0bdc049707b227af33aec607))

## [1.0.0-alpha.1](https://github.com/TrigenSoftware/nano_kit/compare/platform-web@1.0.0-alpha.0...platform-web@1.0.0-alpha.1) (2026-04-28)

### Features

* `del` method is added to `Storage` interface ([21e8e2d](https://github.com/TrigenSoftware/nano_kit/commit/21e8e2d610e943ad71ae387155ca75f453e8fa19))

## 1.0.0-alpha.0 (2026-04-27)

### Features

* introduce web platform adapters and reactive helpers for `@nano_kit/store` ([e91aede](https://github.com/TrigenSoftware/nano_kit/commit/e91aedea655295d92634bbd6f32dd641f19a6d9f))

### Bug Fixes

* use `noop` and `identity` ([bfcc93f](https://github.com/TrigenSoftware/nano_kit/commit/bfcc93f4a366fcc2492a7ecae2594efc352ae213))
