# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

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

### Bug Fixes

* stop the stores when a codec fails in `dehydrate()` ([#495](https://github.com/TrigenSoftware/nano_kit/issues/495)) ([347566e](https://github.com/TrigenSoftware/nano_kit/commit/347566ed7c320dce145d2645d9b1372cf674de70))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

Version bump to keep in sync with breaking changes in other packages.

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v5.0.0) (2026-11-25)

Version bump to keep in sync with breaking changes in other packages.

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v4.0.0) (2026-11-20)

Version bump to keep in sync with breaking changes in other packages.

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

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

* `$getMapKey`, `setMapKey`, `deleteMapKey`, `clearMap`, `subMapEvent`,
  `fireMapEvent`, `$$insert`, `$$clear`, `$$deleted` and the `SignalsMapEvent` and
  `SignalsMapEvents` types are removed from `@nano_kit/store`, and `SignalsMap` is a class to
  create with `new`, not a type over a plain `Map`. The `cache` of a query client context is
  a `ShardedSignalsMap`: its `has`, `set` and `delete` take a sharded key.
* `InjectionContext` no longer extends `Map`: its values are in the public `deps`
  map, so `context.set(token, value)` becomes `context.deps.set(token, value)`. A dependency that
  is not provided is no longer created in the context that injects it first, and a context no
  longer takes a dependency from above when it overrides what that dependency reads.
* an operator called with static operands returns the value, not an accessor.
  `concat` is removed, the `f` tag takes its place.
* the packages require Node.js 24 or newer.
* the tasks pool is gone — `TasksPool$`, `TasksRunner$`, `tasksRunner`, `addTask`,
  `waitCurrentTasks` and `taskPromise` are removed, `waitTasks` takes a signal instead of a pool, and
  the `tasks()` and `ssr()` query settings are removed: `hydratable()` is the whole SSR setting.

### Features

* add `uninspected` to keep the nodes of a listener out of `inspect`, and the old value to `UpdateEvent` ([#262](https://github.com/TrigenSoftware/nano_kit/issues/262)) ([83384ce](https://github.com/TrigenSoftware/nano_kit/commit/83384ce8e61f37d27bf8989df91c503f0ec3200e))
* add development diagnostics with separate development and production builds ([#236](https://github.com/TrigenSoftware/nano_kit/issues/236)) ([39be996](https://github.com/TrigenSoftware/nano_kit/commit/39be99600aa5c5066b8eb5205431740986df3dee))
* add the DevTools panel ([#263](https://github.com/TrigenSoftware/nano_kit/issues/263)) ([bc1e51a](https://github.com/TrigenSoftware/nano_kit/commit/bc1e51a9c8e5979aa7813039c4e78bfd052bccc0))
* attach tasks to the signals they fill ([#222](https://github.com/TrigenSoftware/nano_kit/issues/222)) ([841acd1](https://github.com/TrigenSoftware/nano_kit/commit/841acd12fcb3c2bd6c494f9ff47dfe998c962457))
* create a dependency in the deepest context that provides what it reads, and add `provideAs` ([#279](https://github.com/TrigenSoftware/nano_kit/issues/279)) ([5052174](https://github.com/TrigenSoftware/nano_kit/commit/50521746f15cd1e6641160784cbfa0b662319faf))
* move `latest` from `kida` to `@nano_kit/store` ([#296](https://github.com/TrigenSoftware/nano_kit/issues/296)) ([f503e28](https://github.com/TrigenSoftware/nano_kit/commit/f503e2876e20f4bc78838a9c48f602d378a1c46a))
* replace the signals map functions with the `SignalsMap` and `IndexedSignalsMap` classes ([#261](https://github.com/TrigenSoftware/nano_kit/issues/261)) ([c062f06](https://github.com/TrigenSoftware/nano_kit/commit/c062f068a65f3869ec907175f0e1cc14e96d54a8))
* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))
* return a plain result from the operators when every operand is static ([#260](https://github.com/TrigenSoftware/nano_kit/issues/260)) ([3a8b32f](https://github.com/TrigenSoftware/nano_kit/commit/3a8b32f674e045cc42fd422803983f604b5cb4f9))

## [1.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0...v1.2.0) (2026-08-30)

### Features

* move tasks from `@nano_kit/store` to `kida` ([#220](https://github.com/TrigenSoftware/nano_kit/issues/220)) ([2e5c07c](https://github.com/TrigenSoftware/nano_kit/commit/2e5c07c9ed377856699f33b1ce1deb23d30beba5))

### Performance Improvements

* replace `morph` with the signal constructor protocol ([#197](https://github.com/TrigenSoftware/nano_kit/issues/197)) ([23b3370](https://github.com/TrigenSoftware/nano_kit/commit/23b337007b4898d5e0d2fc0e4e127a2df71d392e))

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

## [1.0.0-beta.10](https://github.com/TrigenSoftware/nano_kit/compare/store%401.0.0-beta.9...store%401.0.0-beta.10) (2026-07-12)

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-beta.9](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.8...store@1.0.0-beta.9) (2026-06-19)

### Features

* rename list utils to array utils ([#148](https://github.com/TrigenSoftware/nano_kit/issues/148)) ([37914a4](https://github.com/TrigenSoftware/nano_kit/commit/37914a49056704b9bba08759d6bdf87e1a10cd07))

## [1.0.0-beta.8](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.7...store@1.0.0-beta.8) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-beta.7](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.6...store@1.0.0-beta.7) (2026-06-03)

### Features

* support of injectable classes was added ([#133](https://github.com/TrigenSoftware/nano_kit/issues/133)) ([c7021a5](https://github.com/TrigenSoftware/nano_kit/commit/c7021a5360b78cd0cc97e2232ef7f833ec07a9ae))

## [1.0.0-beta.6](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.5...store@1.0.0-beta.6) (2026-05-14)

### Bug Fixes

* improve hydration context handling ([3942b0c](https://github.com/TrigenSoftware/nano_kit/commit/3942b0c9cb3ed2f11bb6d8c6d1343e2ae34d98b3))

## [1.0.0-beta.5](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.4...store@1.0.0-beta.5) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-beta.4](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.3...store@1.0.0-beta.4) (2026-04-28)

### Features

* `del` method is added to `Storage` interface ([21e8e2d](https://github.com/TrigenSoftware/nano_kit/commit/21e8e2d610e943ad71ae387155ca75f453e8fa19))

## [1.0.0-beta.3](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.2...store@1.0.0-beta.3) (2026-04-27)

### Bug Fixes

* fix circular self import ([b792721](https://github.com/TrigenSoftware/nano_kit/commit/b792721fab2fac0f9d827f811a3a4072c681efd2))

## [1.0.0-beta.2](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.1...store@1.0.0-beta.2) (2026-04-27)

### Features

* codec support in `hydratable` ([fc7e21b](https://github.com/TrigenSoftware/nano_kit/commit/fc7e21bdd93d641c44192bc92c70fde49afdf8d9))
* introduce codecs and `stored` and `syncedStored` signals ([0af4852](https://github.com/TrigenSoftware/nano_kit/commit/0af48523b16a893f43ed5a6f1c974b6074f4af69))
* new `interval(ms)` signal util ([dd8b566](https://github.com/TrigenSoftware/nano_kit/commit/dd8b566f7584922c5f8ed30cfb30e2e0773ad78a))
* new store methods overrides mechanism in `external` ([2321596](https://github.com/TrigenSoftware/nano_kit/commit/2321596a92ca636a88874e7b808fc3ca4c9d3982))

### Bug Fixes

* bind storage setter in `stored` and `syncedStored` ([9f7f6fe](https://github.com/TrigenSoftware/nano_kit/commit/9f7f6fe3d2b9b5580a042392d7e72407ff99b21b))
* use `noop` and `identity` ([bfcc93f](https://github.com/TrigenSoftware/nano_kit/commit/bfcc93f4a366fcc2492a7ecae2594efc352ae213))

## [1.0.0-beta.1](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-beta.0...store@1.0.0-beta.1) (2026-04-18)

### Features

* add pace accessor helper ([fc8f78b](https://github.com/TrigenSoftware/nano_kit/commit/fc8f78bcff1fe70ec1bd96633984effb4fd4dc04))

## [1.0.0-beta.0](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-alpha.1...store@1.0.0-beta.0) (2026-04-12)

### Features

* new Hydrator interface ([b40c6d9](https://github.com/TrigenSoftware/nano_kit/commit/b40c6d9ecb1e52d08c5ff8be9f5d68bce8e7f3a8))
* remove deprecated `channel` ([6418492](https://github.com/TrigenSoftware/nano_kit/commit/6418492fab2af060b0b42bfab8003ed9cda3b912))
* serialization -> hydration refactoring, `isHydrated` util to check signal state ([40b7aa5](https://github.com/TrigenSoftware/nano_kit/commit/40b7aa531de32acfb7c1f06413bb934ca4f4ae11))
* use hydrator interface instead of raw dehydrated data ([34a431f](https://github.com/TrigenSoftware/nano_kit/commit/34a431fbb19a4686550770026cabacaea9be6610))

### Bug Fixes

* reuse map passed to hydrator ([07a4eeb](https://github.com/TrigenSoftware/nano_kit/commit/07a4eeb218d3913206bf2968080068a323ab22da))

## [1.0.0-alpha.1](https://github.com/TrigenSoftware/nano_kit/compare/store@1.0.0-alpha.0...store@1.0.0-alpha.1) (2026-02-16)

### Bug Fixes

* migrate to nano-kit.js.org domain ([8106368](https://github.com/TrigenSoftware/nano_kit/commit/81063687c88bb8622602946428659954b38fc3b1))

## 1.0.0-alpha.0 (2026-02-15)

### Features

* introduce @nano_kit/store state manager library ([155ab55](https://github.com/TrigenSoftware/nano_kit/commit/155ab551a0eef1ffbd6e09d2918d4c1d03ee025f))
* paced rework ([0ef6db1](https://github.com/TrigenSoftware/nano_kit/commit/0ef6db1582675a7046988c4ba3eef681492e3327))

### Performance Improvements

* disable minification ([3d6ad47](https://github.com/TrigenSoftware/nano_kit/commit/3d6ad47eb8cca42002d71f865cd6d136f9eada5a))
