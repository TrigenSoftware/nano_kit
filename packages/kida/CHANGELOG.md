# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.2...v6.4.0) (2026-12-25)

### Features

* add `toggleOf` to bind checkboxes to an array and radios to a value, and `fileUrl` to show a chosen file before it is sent ([#549](https://github.com/TrigenSoftware/nano_kit/issues/549)) ([c6ffeec](https://github.com/TrigenSoftware/nano_kit/commit/c6ffeec570f0aef98835a8c80141ff2b96e26c3d))

## [6.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.0...v6.2.2) (2026-12-21)

### Bug Fixes

* infer the type of `when` without `otherwise` from its operands ([#519](https://github.com/TrigenSoftware/nano_kit/issues/519)) ([b08cc48](https://github.com/TrigenSoftware/nano_kit/commit/b08cc48e71b9fc2bdaa756119762cf9a4061ccdb))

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

### Performance Improvements

* free the data of an unmounted store without waiting for the delay ([#494](https://github.com/TrigenSoftware/nano_kit/issues/494)) ([b1ca49d](https://github.com/TrigenSoftware/nano_kit/commit/b1ca49d914ce2e214164569e4932469731f7da62))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

Version bump to keep in sync with breaking changes in other packages.

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.2...v5.0.0) (2026-11-25)

Version bump to keep in sync with breaking changes in other packages.

## [4.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.2.2) (2026-11-24)

### Bug Fixes

* leave out a boolean head attribute that is `false` ([#409](https://github.com/TrigenSoftware/nano_kit/issues/409)) ([4462459](https://github.com/TrigenSoftware/nano_kit/commit/4462459b9e066d590701980c4657d5207dd02639))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v4.0.0) (2026-11-20)

Version bump to keep in sync with breaking changes in other packages.

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.0.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.5.0...v3.0.0) (2026-11-13)

### ⚠ BREAKING CHANGES

* `MaybeAccessorValue` is removed from `agera`, use `SignalishValue`.
  `ValueOrAccessor`, `AnyValueOrAccessor`, `ValueOrSignal` and `ValueOrWritableSignal` are
  removed from `kida`, and with it from `@nano_kit/store`, which re-exports it: use
  `Signalish` and `AnySignalish`, or `T | WritableSignal<T>` where only a writable signal fits.

### Features

* drop the type aliases deprecated by the `Signalish` rename ([#356](https://github.com/TrigenSoftware/nano_kit/issues/356)) ([2568ccb](https://github.com/TrigenSoftware/nano_kit/commit/2568ccb127915715f6859ed0e91bc105292fdbb4)), references [#210](https://github.com/TrigenSoftware/nano_kit/issues/210)

## [2.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v2.5.0) (2026-11-01)

### Features

* add `pendingTasks` to tell at once whether a signal has tasks to wait for ([#321](https://github.com/TrigenSoftware/nano_kit/issues/321)) ([3a1d53f](https://github.com/TrigenSoftware/nano_kit/commit/3a1d53f15f29e08bea243fb7e8f2a18f3ffaf124))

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

* `effect` no longer defers when created inside a deferred scope body: use
  `deferEffect` there. `subscribe`, `listen`, `observe` and `subscribeAny` no longer accept the
  `noDefer` argument.
* `InjectionContext` no longer extends `Map`: its values are in the public `deps`
  map, so `context.set(token, value)` becomes `context.deps.set(token, value)`. A dependency that
  is not provided is no longer created in the context that injects it first, and a context no
  longer takes a dependency from above when it overrides what that dependency reads.
* `resolved` hands values through verbatim - a falsy source value is data, not a
  reset to `undefined`: emptiness is expressed by `T` itself (e.g. `T | null`), and the input type
  drops the falsy arm.
* an operator called with static operands returns the value, not an accessor.
  `concat` is removed, the `f` tag takes its place.
* the packages require Node.js 24 or newer.
* the tasks pool is gone — `TasksPool$`, `TasksRunner$`, `tasksRunner`, `addTask`,
  `waitCurrentTasks` and `taskPromise` are removed, `waitTasks` takes a signal instead of a pool, and
  the `tasks()` and `ssr()` query settings are removed: `hydratable()` is the whole SSR setting.

### Features

* add `deferEffect` for effects owned by a deferred scope ([#257](https://github.com/TrigenSoftware/nano_kit/issues/257)) ([12cb14b](https://github.com/TrigenSoftware/nano_kit/commit/12cb14b4ca39645dbd2899e8e2b79738d387c854))
* add `latest` for the value of the source that changed last ([#231](https://github.com/TrigenSoftware/nano_kit/issues/231)) ([84efaed](https://github.com/TrigenSoftware/nano_kit/commit/84efaed2453ab10542afad83958fdea2f709c899))
* add `uninspected` to keep the nodes of a listener out of `inspect`, and the old value to `UpdateEvent` ([#262](https://github.com/TrigenSoftware/nano_kit/issues/262)) ([83384ce](https://github.com/TrigenSoftware/nano_kit/commit/83384ce8e61f37d27bf8989df91c503f0ec3200e))
* add development diagnostics with separate development and production builds ([#236](https://github.com/TrigenSoftware/nano_kit/issues/236)) ([39be996](https://github.com/TrigenSoftware/nano_kit/commit/39be99600aa5c5066b8eb5205431740986df3dee))
* attach tasks to the signals they fill ([#222](https://github.com/TrigenSoftware/nano_kit/issues/222)) ([841acd1](https://github.com/TrigenSoftware/nano_kit/commit/841acd12fcb3c2bd6c494f9ff47dfe998c962457))
* attach the `resolved` promise as a task and hand values through verbatim ([#223](https://github.com/TrigenSoftware/nano_kit/issues/223)) ([8fabbeb](https://github.com/TrigenSoftware/nano_kit/commit/8fabbeb80f6462ac32c90a8b1ac523c8086971e7))
* create a dependency in the deepest context that provides what it reads, and add `provideAs` ([#279](https://github.com/TrigenSoftware/nano_kit/issues/279)) ([5052174](https://github.com/TrigenSoftware/nano_kit/commit/50521746f15cd1e6641160784cbfa0b662319faf))
* export `child` to build custom child signals ([#250](https://github.com/TrigenSoftware/nano_kit/issues/250)) ([8794697](https://github.com/TrigenSoftware/nano_kit/commit/8794697145e338684cf90e91fc6ceb81eb4e9adb))
* move `latest` from `kida` to `@nano_kit/store` ([#296](https://github.com/TrigenSoftware/nano_kit/issues/296)) ([f503e28](https://github.com/TrigenSoftware/nano_kit/commit/f503e2876e20f4bc78838a9c48f602d378a1c46a))
* rename the template tag `f` to `text` ([505d947](https://github.com/TrigenSoftware/nano_kit/commit/505d9479b4d75b4008d11718606392322cec1e89))
* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))
* return a plain result from the operators when every operand is static ([#260](https://github.com/TrigenSoftware/nano_kit/issues/260)) ([3a8b32f](https://github.com/TrigenSoftware/nano_kit/commit/3a8b32f674e045cc42fd422803983f604b5cb4f9))

### Bug Fixes

* keep `onMount` subscribed when a signal remounts within the unmount delay ([#229](https://github.com/TrigenSoftware/nano_kit/issues/229)) ([b911d4c](https://github.com/TrigenSoftware/nano_kit/commit/b911d4ce7657e67e47427f4863e0ab4b90212949))
* type `record()` and `deepRecord()` of a `Signalish` source as readable ([#295](https://github.com/TrigenSoftware/nano_kit/issues/295)) ([ffe5453](https://github.com/TrigenSoftware/nano_kit/commit/ffe5453a8c64bc8b0b716988796000685ee6d839))

## [1.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0...v1.2.0) (2026-08-30)

### Features

* bottom-up deferred effect scopes ([#189](https://github.com/TrigenSoftware/nano_kit/issues/189)) ([dd3169f](https://github.com/TrigenSoftware/nano_kit/commit/dd3169fbddcffbb3d8000f1f6127e40c37ec2386))
* move tasks from `@nano_kit/store` to `kida` ([#220](https://github.com/TrigenSoftware/nano_kit/issues/220)) ([2e5c07c](https://github.com/TrigenSoftware/nano_kit/commit/2e5c07c9ed377856699f33b1ce1deb23d30beba5))
* rename `ValueOrAccessor` to `Signalish` ([#210](https://github.com/TrigenSoftware/nano_kit/issues/210)) ([c42723a](https://github.com/TrigenSoftware/nano_kit/commit/c42723a56944cea0f3935b1456a45b607924f0a9))

### Bug Fixes

* keep a `resolved` factory unstarted until the first read ([#221](https://github.com/TrigenSoftware/nano_kit/issues/221)) ([bc13a53](https://github.com/TrigenSoftware/nano_kit/commit/bc13a53dc9652b27606a3a0acae5aa319a34d27a))
* keep a child write in the caller's context ([#198](https://github.com/TrigenSoftware/nano_kit/issues/198)) ([0816533](https://github.com/TrigenSoftware/nano_kit/commit/0816533769ca523e64fcca760546b22716c89847))
* run user reducers and event handlers untracked ([#193](https://github.com/TrigenSoftware/nano_kit/issues/193)) ([03c78db](https://github.com/TrigenSoftware/nano_kit/commit/03c78db4332524c25393098980731c222a938647))
* type `toAccessor` by what it actually returns ([#208](https://github.com/TrigenSoftware/nano_kit/issues/208)) ([024e812](https://github.com/TrigenSoftware/nano_kit/commit/024e81231b894245199c1a8962eb709b36513b86))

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

## [1.0.0-beta.8](https://github.com/TrigenSoftware/nano_kit/compare/kida%401.0.0-beta.7...kida%401.0.0-beta.8) (2026-07-12)

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-beta.7](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.6...kida@1.0.0-beta.7) (2026-06-19)

### Features

* cache facade now can revert changes and passes entry params into reducers ([#153](https://github.com/TrigenSoftware/nano_kit/issues/153)) ([a1c9af1](https://github.com/TrigenSoftware/nano_kit/commit/a1c9af1226897aeddb918a0edbce563980917a59))
* rename list utils to array utils ([#148](https://github.com/TrigenSoftware/nano_kit/issues/148)) ([37914a4](https://github.com/TrigenSoftware/nano_kit/commit/37914a49056704b9bba08759d6bdf87e1a10cd07))

## [1.0.0-beta.6](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.5...kida@1.0.0-beta.6) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-beta.5](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.4...kida@1.0.0-beta.5) (2026-06-03)

### Features

* support of injectable classes was added ([#133](https://github.com/TrigenSoftware/nano_kit/issues/133)) ([c7021a5](https://github.com/TrigenSoftware/nano_kit/commit/c7021a5360b78cd0cc97e2232ef7f833ec07a9ae))

## [1.0.0-beta.4](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.3...kida@1.0.0-beta.4) (2026-05-28)

### Features

* support static values in resolved ([cd3fb8f](https://github.com/TrigenSoftware/nano_kit/commit/cd3fb8f6d4a0228fa095c06ce408f7b61a2b60a6))

## [1.0.0-beta.3](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.2...kida@1.0.0-beta.3) (2026-05-14)

### Bug Fixes

* avoid recomputing resolved accessors ([3f7cad4](https://github.com/TrigenSoftware/nano_kit/commit/3f7cad42051255e3ca78019565acea0be3774b72))

## [1.0.0-beta.2](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.1...kida@1.0.0-beta.2) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-beta.1](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-beta.0...kida@1.0.0-beta.1) (2026-04-27)

### Features

* `resolved` now also accepts raw value ([ece95b5](https://github.com/TrigenSoftware/nano_kit/commit/ece95b56df943d9ee9cc56ade4ca68d2dbec70a0))

## [1.0.0-beta.0](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-alpha.6...kida@1.0.0-beta.0) (2026-04-12)

### Features

* `subscribeAny` and `isEmpty` are moved from nanoviews, `get` util and `DependencyNotFound` error class are added ([1734be8](https://github.com/TrigenSoftware/nano_kit/commit/1734be81037ba01ca6d5dc943d18a6c7571145d0))
* add `resolved` utility for reactive promise unwrapping ([70a4f15](https://github.com/TrigenSoftware/nano_kit/commit/70a4f156e5dd1ea4348d33ce050341f0ed81056f))
* move `FalsyValue` type to kida ([52bb15c](https://github.com/TrigenSoftware/nano_kit/commit/52bb15cc82a1759a9219142b62a75a54b1d2b023))

### Bug Fixes

* di dependency is not propagating to root anymore ([4ca2eaf](https://github.com/TrigenSoftware/nano_kit/commit/4ca2eaf25383200a3c3bebfe9a0e25115f7bae69))
* use child context when resolving transitive dependencies ([ef6f17b](https://github.com/TrigenSoftware/nano_kit/commit/ef6f17ba24ac15c4c5402c0b4f33ffa9e297ea36))

## [1.0.0-alpha.6](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-alpha.5...kida@1.0.0-alpha.6) (2026-02-15)

### Features

* map -> object, signals map api, tasks minor rework, destroy function for onStart and onStop ([91d1683](https://github.com/TrigenSoftware/nano_kit/commit/91d1683cfec08de0f88c6ee53ff0f01dee24a20e))
* move extra methods to @nano_kit/store ([5cf1645](https://github.com/TrigenSoftware/nano_kit/commit/5cf16451758f1cc08b0b3856f55664f45e4f3525))

### Bug Fixes

* fix child getter to return empty value if parent is empty ([5c258ec](https://github.com/TrigenSoftware/nano_kit/commit/5c258ecfb53032ca3b10ae3e9d44547d77f1f942))
* isolate injection ([54d4952](https://github.com/TrigenSoftware/nano_kit/commit/54d4952893c7e2d608ac6a97481bd342b6ce77b2))

### Performance Improvements

* disable minification ([3d6ad47](https://github.com/TrigenSoftware/nano_kit/commit/3d6ad47eb8cca42002d71f865cd6d136f9eada5a))

## [1.0.0-alpha.5](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-alpha.4...kida@1.0.0-alpha.5) (2025-11-17)

### Bug Fixes

* use esbuild for minification ([2e48553](https://github.com/TrigenSoftware/nano_kit/commit/2e48553b567e56cc88f68c4a14936b715b1c0577))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/kida@1.0.0-alpha.3...kida@1.0.0-alpha.4) (2025-11-16)

### Bug Fixes

* list utils can return undefined on out of range index ([08eb7b3](https://github.com/TrigenSoftware/nano_kit/commit/08eb7b3f7515550c2de56e0fc585c04e74c817e1))

## 1.0.0-alpha.3 (2025-11-15)

### Features

* `mountable` support, rm `lazy`, deprecate `channel`, `action` helper refactor, `previous` util, new DI factory naming ([751b6f7](https://github.com/TrigenSoftware/nano_kit/commit/751b6f7c0b6bded2e2460446ff90421b25fbb318))
* accessor type and function operators experement are added ([ce08acd](https://github.com/TrigenSoftware/nano_kit/commit/ce08acd2dc9454651869b12e83094880a949d477))
* add atFindIndex signal creator ([806e083](https://github.com/TrigenSoftware/nano_kit/commit/806e083c5e37c0735b59f4501ef4d97554dcba67))
* add concat util ([2aa29e7](https://github.com/TrigenSoftware/nano_kit/commit/2aa29e7e265642da921489c38ad658daa18fb979))
* add toAccessorOrSignal util ([18b676b](https://github.com/TrigenSoftware/nano_kit/commit/18b676bc98c3e90ce5b790f116d4af4950bddfda))
* composeDestroys util ([654e1a7](https://github.com/TrigenSoftware/nano_kit/commit/654e1a7e59b476c66e8ce7d078aa0f599027aef5))
* enhance di methods to accept external context ([0fb96ae](https://github.com/TrigenSoftware/nano_kit/commit/0fb96ae17e656394126eed33dfe1c86e3e30ea55))
* introduce new state manager ([42cd6d8](https://github.com/TrigenSoftware/nano_kit/commit/42cd6d8f013bfdf0605eb6257b473890c874db30))
* mark certain functions as no side effects ([a4a4a1c](https://github.com/TrigenSoftware/nano_kit/commit/a4a4a1c66316f3e1a4cd5cd3f519f72e9eb556b3))
* migrate kida and nanoviews to agera ([#52](https://github.com/TrigenSoftware/nano_kit/issues/52)) ([382d526](https://github.com/TrigenSoftware/nano_kit/commit/382d526dd3a4d4f1bad2fa29e4fefcf5fd9cab47))
* new naming for reactivity utils ([85d7bd3](https://github.com/TrigenSoftware/nano_kit/commit/85d7bd35355afd8e542e426b7b83fc1d5c812db7))
* onMountEffectScope method ([8fe8ab1](https://github.com/TrigenSoftware/nano_kit/commit/8fe8ab1cd2ecc59e8803bef437d4e9665c3b7996))
* record accepts object ([1dca3ed](https://github.com/TrigenSoftware/nano_kit/commit/1dca3ede5873d68fba894c4e66e9ae27cc982de5))
* writable guard support ([6ad666e](https://github.com/TrigenSoftware/nano_kit/commit/6ad666e2c304ea43280d79b2749c4f899ef7128c))

### Bug Fixes

* fix inject call with given context ([ed69301](https://github.com/TrigenSoftware/nano_kit/commit/ed6930194a1605762ac0880b3ab9fa52887b4d2a))
* toSignal types fix ([30ee879](https://github.com/TrigenSoftware/nano_kit/commit/30ee87935de467cb653d1d4e4b6a4e690e693bc5))
