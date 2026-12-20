# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.1.2](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.0...v6.1.2) (2026-12-20)

### Bug Fixes

* keep `ScrollRestorator` from throwing where the browser denies the storage ([#510](https://github.com/TrigenSoftware/nano_kit/issues/510)) ([ee2b351](https://github.com/TrigenSoftware/nano_kit/commit/ee2b351e981372e89e73dd8f6d1fe66cbcc04d7a)), references [#507](https://github.com/TrigenSoftware/nano_kit/issues/507)

## [6.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.7.0...v6.0.0) (2026-12-19)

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

### ⚠ BREAKING CHANGES

* `push()`, `replace()` and `updateHref()` resolve a string from the current address,
  as a link is: `?page=2` stays on the page, where it used to lead to `/?page=2`.
  `$location().pathname` comes without a trailing slash. `notFound()` is also shown for a route that
  has no page. Links with any `target` and with a `download` without a value are left to the browser.
  `params.splat` is optional in the types, since `/files/*` matches `/files` as well.
  `createCachedMatcher` is replaced by `createRouteMatcher`, which takes a location and fills it in.
  `isSamePath`, `parseInitialHref`, `getHref`, `createHrefObject`, `updateHrefObject`,
  `composeMatchers`, `sharedRouter`, `PassedTraversalInfo` and the types `PseudoElement`, `LayoutRef`,
  `GenericHeadTagDescriptor`, `GenericHeadPropertyDescriptor` and `GenericHeadDescriptor` are no
  longer exported.

### Features

* rewrite the package to be smaller and faster ([#493](https://github.com/TrigenSoftware/nano_kit/issues/493)) ([91217e6](https://github.com/TrigenSoftware/nano_kit/commit/91217e6ba7cf13e5343a12eaafbf463c95541205))

## [5.7.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.5.0...v5.7.0) (2026-12-17)

### Features

* add `reload` to load the page again as a whole document ([#490](https://github.com/TrigenSoftware/nano_kit/issues/490)) ([baddfe8](https://github.com/TrigenSoftware/nano_kit/commit/baddfe87e671bf48c4277cb05384f8b45ed43cb5))

## [5.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.5.0) (2026-12-15)

### Features

* add `blocker` and `useBlocker` to ask about unsaved changes before leaving a page ([#478](https://github.com/TrigenSoftware/nano_kit/issues/478)) ([0102075](https://github.com/TrigenSoftware/nano_kit/commit/0102075de223b7594633f77c21f9892228d07531))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* add `failed` to show a page in place of a page that fails to load or to render on the server ([#446](https://github.com/TrigenSoftware/nano_kit/issues/446)) ([b950183](https://github.com/TrigenSoftware/nano_kit/commit/b95018387dc4d54d6df15a98348d0dad884f8cc3))

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.2...v5.0.0) (2026-11-25)

### Bug Fixes

* keep a href built from a location a path of the current site ([#422](https://github.com/TrigenSoftware/nano_kit/issues/422)) ([87eb914](https://github.com/TrigenSoftware/nano_kit/commit/87eb9145368fa2eb12c16867d5f97e3afbc4b074))

## [4.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.2.2) (2026-11-24)

### Bug Fixes

* leave out a boolean head attribute that is `false` ([#409](https://github.com/TrigenSoftware/nano_kit/issues/409)) ([4462459](https://github.com/TrigenSoftware/nano_kit/commit/4462459b9e066d590701980c4657d5207dd02639))
* read the request path as the browser does and never fail on a malformed one ([#411](https://github.com/TrigenSoftware/nano_kit/issues/411)) ([93e9bd7](https://github.com/TrigenSoftware/nano_kit/commit/93e9bd7bc66dddfa799a68012e6a4954457f789d))
* stop SSR from leaking memory on a lazy page outside of layouts and from failing on a page without `Stores$` or `Head$` ([#410](https://github.com/TrigenSoftware/nano_kit/issues/410)) ([a2e7eac](https://github.com/TrigenSoftware/nano_kit/commit/a2e7eac3507d0d3acb2b38f0f485b12d3242dc41))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.5...v4.0.0) (2026-11-20)

### ⚠ BREAKING CHANGES

* `Navigation.length`, the `canGoBack` function and the `CanGoBack$` token are
  removed. Read `navigation.$canGoBack()` instead, or `inject(Navigation$).$canGoBack` in a
  store, and give a custom `Navigation` a `$canGoBack` accessor instead of `length`.

### Bug Fixes

* tell whether going back stays in the app with `navigation.$canGoBack` ([#396](https://github.com/TrigenSoftware/nano_kit/issues/396)) ([7c22308](https://github.com/TrigenSoftware/nano_kit/commit/7c223089c84aacb70bb314af6e3f048d60df0e7e))

## [3.2.5](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.4...v3.2.5) (2026-11-17)

### Bug Fixes

* go back on `replace` to the URL of the previous entry instead of duplicating it ([#389](https://github.com/TrigenSoftware/nano_kit/issues/389)) ([5387184](https://github.com/TrigenSoftware/nano_kit/commit/53871846fa591293c74f809e5834ccb3056c8a5a))

## [3.2.4](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.3...v3.2.4) (2026-11-16)

### Bug Fixes

* keep `syncHead` working when a value of a head tag has a line break or a backslash ([#387](https://github.com/TrigenSoftware/nano_kit/issues/387)) ([b74b850](https://github.com/TrigenSoftware/nano_kit/commit/b74b850cf4218c84c09542c5904b09f7e85ea6d2))

## [3.2.3](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v3.2.3) (2026-11-16)

### Bug Fixes

* rename the `Status$` page export to `StatusCode$` ([#385](https://github.com/TrigenSoftware/nano_kit/issues/385)) ([224a300](https://github.com/TrigenSoftware/nano_kit/commit/224a300ff10d3765d0cf0b9d147628ce95c5a6fe))

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.1.0...v3.2.0) (2026-11-16)

### Features

* add `Status$` to set the response status of a page by its loaded data ([#381](https://github.com/TrigenSoftware/nano_kit/issues/381)) ([990459a](https://github.com/TrigenSoftware/nano_kit/commit/990459abfa200107f80a5b0886b59529b96cb0de))

## [3.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.10.1...v3.1.0) (2026-11-14)

### Features

* replace a layout's `meta` with the page's `meta` of the same `name` or `property` ([#377](https://github.com/TrigenSoftware/nano_kit/issues/377)) ([ba3b5bd](https://github.com/TrigenSoftware/nano_kit/commit/ba3b5bd11ca87511ab067987e0cafcfa0bd41f4f))

### Bug Fixes

* accept a `notFound()` page in a layout of its own ([#375](https://github.com/TrigenSoftware/nano_kit/issues/375)) ([fa21e7c](https://github.com/TrigenSoftware/nano_kit/commit/fa21e7c56d22a2fb1000b6b64c20619abc651a61))

## [2.10.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.8.0...v2.10.1) (2026-11-08)

### Bug Fixes

* keep the title announcer from making a short page scroll ([#344](https://github.com/TrigenSoftware/nano_kit/issues/344)) ([79ebcd6](https://github.com/TrigenSoftware/nano_kit/commit/79ebcd6981cca009b17e62aef90ec9b025f5fc33))

## [2.8.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.0...v2.8.0) (2026-11-05)

### Features

* support route parameters with listed values like `:tab(posts|plants)?` ([#336](https://github.com/TrigenSoftware/nano_kit/issues/336)) ([fbc8caf](https://github.com/TrigenSoftware/nano_kit/commit/fbc8caf50c5fcb629b894a7011140cec2bd1afe4))

## [2.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.3.0...v2.4.0) (2026-10-27)

### Features

* add the `Title$` token ([#315](https://github.com/TrigenSoftware/nano_kit/issues/315)) ([2a02c64](https://github.com/TrigenSoftware/nano_kit/commit/2a02c6411d33f00df06fcf43a4d2c9c4a91e8e75))

## [2.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v2.3.0) (2026-10-27)

### Features

* read and announce the page title ([#313](https://github.com/TrigenSoftware/nano_kit/issues/313)) ([06436c0](https://github.com/TrigenSoftware/nano_kit/commit/06436c036fc7f90323da6d9fc31154979ca18d4a))

## [2.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.2.0...v2.0.0) (2026-10-21)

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

* add development diagnostics with separate development and production builds ([#236](https://github.com/TrigenSoftware/nano_kit/issues/236)) ([39be996](https://github.com/TrigenSoftware/nano_kit/commit/39be99600aa5c5066b8eb5205431740986df3dee))
* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))

### Bug Fixes

* render the `httpEquiv` meta prop as the `http-equiv` attribute ([#253](https://github.com/TrigenSoftware/nano_kit/issues/253)) ([568df71](https://github.com/TrigenSoftware/nano_kit/commit/568df7139c2138e0a20f75d397ed6d9a6f4cdc9c))
* stop `back()` and `forward()` of `browserNavigation` from throwing `Illegal invocation` ([#290](https://github.com/TrigenSoftware/nano_kit/issues/290)) ([f747eaf](https://github.com/TrigenSoftware/nano_kit/commit/f747eaf0f259d6050a16694361045bc060f308b0))

## [1.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0...v1.2.0) (2026-08-30)

### Features

* rename `ValueOrAccessor` to `Signalish` ([#210](https://github.com/TrigenSoftware/nano_kit/issues/210)) ([c42723a](https://github.com/TrigenSoftware/nano_kit/commit/c42723a56944cea0f3935b1456a45b607924f0a9))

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

## [1.0.0-alpha.17](https://github.com/TrigenSoftware/nano_kit/compare/router%401.0.0-alpha.16...router%401.0.0-alpha.17) (2026-07-17)

### Bug Fixes

* preserve `statusCode` of loadable `notFound` pages ([#166](https://github.com/TrigenSoftware/nano_kit/issues/166)) ([40da5a6](https://github.com/TrigenSoftware/nano_kit/commit/40da5a6c688e7406242267e1a973f974a0f3843c))

## [1.0.0-alpha.16](https://github.com/TrigenSoftware/nano_kit/compare/router%401.0.0-alpha.15...router%401.0.0-alpha.16) (2026-07-12)

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-alpha.15](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.14...router@1.0.0-alpha.15) (2026-06-19)

### Features

* rename list utils to array utils ([#148](https://github.com/TrigenSoftware/nano_kit/issues/148)) ([37914a4](https://github.com/TrigenSoftware/nano_kit/commit/37914a49056704b9bba08759d6bdf87e1a10cd07))

## [1.0.0-alpha.14](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.13...router@1.0.0-alpha.14) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-alpha.13](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.12...router@1.0.0-alpha.13) (2026-06-03)

### Features

* support of injectable classes was added ([#133](https://github.com/TrigenSoftware/nano_kit/issues/133)) ([c7021a5](https://github.com/TrigenSoftware/nano_kit/commit/c7021a5360b78cd0cc97e2232ef7f833ec07a9ae))

## [1.0.0-alpha.12](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.11...router@1.0.0-alpha.12) (2026-05-28)

### Features

* add shared location navigation token ([a837823](https://github.com/TrigenSoftware/nano_kit/commit/a837823ab37e3adf723c584af8f7eb18af1ebcef))

## [1.0.0-alpha.11](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.10...router@1.0.0-alpha.11) (2026-05-14)

### Features

* remove virtual navigation provider helper ([b022906](https://github.com/TrigenSoftware/nano_kit/commit/b022906c6a2eea263101fb6c0942334445fc4c17))

## [1.0.0-alpha.10](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.9...router@1.0.0-alpha.10) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-alpha.9](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.8...router@1.0.0-alpha.9) (2026-05-08)

### Features

* override router functions types for better inference, remove `asModule` helper ([752f797](https://github.com/TrigenSoftware/nano_kit/commit/752f79734fe04ddb6d4e4ff34429fa00d17d4313))

### Bug Fixes

* fix child page head tags override ([bb2af5e](https://github.com/TrigenSoftware/nano_kit/commit/bb2af5e3359562c99dff665d2730461c7d8c2d7e))

## [1.0.0-alpha.8](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.7...router@1.0.0-alpha.8) (2026-04-27)

### Bug Fixes

* use `noop` and `identity` ([bfcc93f](https://github.com/TrigenSoftware/nano_kit/commit/bfcc93f4a366fcc2492a7ecae2594efc352ae213))

## [1.0.0-alpha.7](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.6...router@1.0.0-alpha.7) (2026-04-12)

### Features

* add `asModule()` helper for explicit page module type inference ([540af7a](https://github.com/TrigenSoftware/nano_kit/commit/540af7af701ee9e38f0d622504085e82495770e7))
* add `canGoBack` utility and `CanGoBack$` injection token ([88bb960](https://github.com/TrigenSoftware/nano_kit/commit/88bb9605a24069ab7c88b15e790261ef9881456f))
* add permanent replace history action ([42baacb](https://github.com/TrigenSoftware/nano_kit/commit/42baacba2f0fb04aa2a880c47785c5a4e17dd2c2))
* add statusCode support to PageModule and notFound page reference ([59db13e](https://github.com/TrigenSoftware/nano_kit/commit/59db13ea418d0766bb57b86fad5c68b7c4723321))
* export `createCachedMatcher` function ([514b0ac](https://github.com/TrigenSoftware/nano_kit/commit/514b0ac8ca6a4dd809d74e7a8e43464553f878f1))
* remove `module()` wrapper, `page` and `layout` now supports module objects ([db93fde](https://github.com/TrigenSoftware/nano_kit/commit/db93fdefb0e55a39e1e7de78ffda3530854a8e76))
* rename `routeParam` to `param`, new `forRoute` helper ([52a7c98](https://github.com/TrigenSoftware/nano_kit/commit/52a7c98b6144117305a1d086d9ade34678a323f4))
* rename wildcard to splat ([06f2812](https://github.com/TrigenSoftware/nano_kit/commit/06f2812548c575a847d598b5c9377ca61590783f))
* ssr ready features like `Head$` and `Stores$` page methods, `precompose` util for optimized ssr ([dba0c3a](https://github.com/TrigenSoftware/nano_kit/commit/dba0c3a5e243c5c9b017c34df5d3c3952e58bcde))

### Bug Fixes

* fix listenLinks types ([205e70e](https://github.com/TrigenSoftware/nano_kit/commit/205e70e6e7cb8df5d796fa5df3a3ac9c7cedbfae))

## [1.0.0-alpha.6](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.5...router@1.0.0-alpha.6) (2026-02-16)

### Bug Fixes

* migrate to nano-kit.js.org domain ([8106368](https://github.com/TrigenSoftware/nano_kit/commit/81063687c88bb8622602946428659954b38fc3b1))

## [1.0.0-alpha.5](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.4...router@1.0.0-alpha.5) (2026-02-15)

### Features

* rename to @nano_kit/router ([6cafa79](https://github.com/TrigenSoftware/nano_kit/commit/6cafa7973aa904ca53627d6b9d28a528be0857de))

### Performance Improvements

* disable minification ([3d6ad47](https://github.com/TrigenSoftware/nano_kit/commit/3d6ad47eb8cca42002d71f865cd6d136f9eada5a))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.4...router@1.0.0-alpha.4) (2026-02-15)

### Features

* rename to @nano_kit/router ([6cafa79](https://github.com/TrigenSoftware/nano_kit/commit/6cafa7973aa904ca53627d6b9d28a528be0857de))

### Performance Improvements

* disable minification ([3d6ad47](https://github.com/TrigenSoftware/nano_kit/commit/3d6ad47eb8cca42002d71f865cd6d136f9eada5a))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.3...router@1.0.0-alpha.4) (2025-11-17)

### Features

* allow nullish as base for basePath ([8a25222](https://github.com/TrigenSoftware/nano_kit/commit/8a252228da63e58237103094fe373c0dde436d27))

## [1.0.0-alpha.3](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.2...router@1.0.0-alpha.3) (2025-11-17)

### Features

* basePath util to add base for routes ([d8fa8dc](https://github.com/TrigenSoftware/nano_kit/commit/d8fa8dc6c252e11eaa9e7adf2b1854052fa55626))

### Bug Fixes

* handle trailing slashes in url ([5d2d1fd](https://github.com/TrigenSoftware/nano_kit/commit/5d2d1fd75b5faab8f1d781ae086176162b1fd753))

## [1.0.0-alpha.2](https://github.com/TrigenSoftware/nano_kit/compare/router@1.0.0-alpha.1...router@1.0.0-alpha.2) (2025-11-16)

### Bug Fixes

* fix atIndex types ([553026e](https://github.com/TrigenSoftware/nano_kit/commit/553026e44b191fdde906677d2409f4c6de2afacc))

## 1.0.0-alpha.1 (2025-11-15)

### Features

* introduce kida router library ([8965947](https://github.com/TrigenSoftware/nano_kit/commit/8965947c3c6d71f403a5972b37565ddc4d319a91))
* notFound page ref, onLinkClick reusable handler ([f034883](https://github.com/TrigenSoftware/nano_kit/commit/f034883d006dac95bfc2130c12d919bf99b11215))
* refactor, loadable pages ([a5f5843](https://github.com/TrigenSoftware/nano_kit/commit/a5f58431e3970011700242c3ccf73c830707c349))

### Bug Fixes

* fix searchParams types ([65314a1](https://github.com/TrigenSoftware/nano_kit/commit/65314a1ff6265f32987a1fd0b4a6d1437251c44c))
* mark exports as no side effects ([71449e2](https://github.com/TrigenSoftware/nano_kit/commit/71449e2baf495717b003a8fe8af7f6979fa28ff3))
