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

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

Version bump to keep in sync with breaking changes in other packages.

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.2...v5.0.0) (2026-11-25)

Version bump to keep in sync with breaking changes in other packages.

## [4.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.2.2) (2026-11-24)

### Bug Fixes

* unmount a signal whose own mount effect reads it through computeds ([#406](https://github.com/TrigenSoftware/nano_kit/issues/406)) ([d93ca12](https://github.com/TrigenSoftware/nano_kit/commit/d93ca12d0895db05627f1aa4dec1e5661d5db644))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v4.0.0) (2026-11-20)

Version bump to keep in sync with breaking changes in other packages.

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.0.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.6.0...v3.0.0) (2026-11-13)

### ⚠ BREAKING CHANGES

* `MaybeAccessorValue` is removed from `agera`, use `SignalishValue`.
  `ValueOrAccessor`, `AnyValueOrAccessor`, `ValueOrSignal` and `ValueOrWritableSignal` are
  removed from `kida`, and with it from `@nano_kit/store`, which re-exports it: use
  `Signalish` and `AnySignalish`, or `T | WritableSignal<T>` where only a writable signal fits.

### Features

* drop the type aliases deprecated by the `Signalish` rename ([#356](https://github.com/TrigenSoftware/nano_kit/issues/356)) ([2568ccb](https://github.com/TrigenSoftware/nano_kit/commit/2568ccb127915715f6859ed0e91bc105292fdbb4)), references [#210](https://github.com/TrigenSoftware/nano_kit/issues/210)

## [2.6.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.5.0...v2.6.0) (2026-11-02)

### Features

* add `createLazyScope` to make an empty deferred scope ([#329](https://github.com/TrigenSoftware/nano_kit/issues/329)) ([c54a72a](https://github.com/TrigenSoftware/nano_kit/commit/c54a72af1b20b84704e350d1a5668f814dd25d47))

## [2.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.1.0...v2.5.0) (2026-11-01)

### Features

* add `createTracker` and `track` to collect what a function reads ([#322](https://github.com/TrigenSoftware/nano_kit/issues/322)) ([d1083d2](https://github.com/TrigenSoftware/nano_kit/commit/d1083d228788225e9362b33a4d39564935297cf0))
* export `pushActiveSub` and `popActiveSub` to enter a scope made before ([#323](https://github.com/TrigenSoftware/nano_kit/issues/323)) ([11bdabd](https://github.com/TrigenSoftware/nano_kit/commit/11bdabdc61d323b2eac7b2e35434754100ea73dd))

### Bug Fixes

* run a compute that threw again on the next read ([#325](https://github.com/TrigenSoftware/nano_kit/issues/325)) ([96262ab](https://github.com/TrigenSoftware/nano_kit/commit/96262ab9a28f86a58ea436953d930eb987ffcabe))
* stop an effect whose first run throws ([#326](https://github.com/TrigenSoftware/nano_kit/issues/326)) ([47c718a](https://github.com/TrigenSoftware/nano_kit/commit/47c718a3863c4278d75f0cbe50f6092e47ee7b30))

### Performance Improvements

* keep one link from a scope to a signal it reads again ([#324](https://github.com/TrigenSoftware/nano_kit/issues/324)) ([e181e13](https://github.com/TrigenSoftware/nano_kit/commit/e181e1331d26c36cd2007224ed008c91ad54eb09))

## [2.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v2.1.0) (2026-10-25)

### Features

* export `createScope` to stop a deferred scope whose body threw ([#309](https://github.com/TrigenSoftware/nano_kit/issues/309)) ([6402337](https://github.com/TrigenSoftware/nano_kit/commit/6402337a7b23aaed2ed14f0b957ea6a75c8bee05))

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
* the packages require Node.js 24 or newer.

### Features

* add `deferEffect` for effects owned by a deferred scope ([#257](https://github.com/TrigenSoftware/nano_kit/issues/257)) ([12cb14b](https://github.com/TrigenSoftware/nano_kit/commit/12cb14b4ca39645dbd2899e8e2b79738d387c854))
* add `inspect` to report graph events in the development build ([#237](https://github.com/TrigenSoftware/nano_kit/issues/237)) ([07e4290](https://github.com/TrigenSoftware/nano_kit/commit/07e4290790f7c2b75864fa0e82e2fa7acd0ed76c))
* add `uninspected` to keep the nodes of a listener out of `inspect`, and the old value to `UpdateEvent` ([#262](https://github.com/TrigenSoftware/nano_kit/issues/262)) ([83384ce](https://github.com/TrigenSoftware/nano_kit/commit/83384ce8e61f37d27bf8989df91c503f0ec3200e))
* add development diagnostics with separate development and production builds ([#236](https://github.com/TrigenSoftware/nano_kit/issues/236)) ([39be996](https://github.com/TrigenSoftware/nano_kit/commit/39be99600aa5c5066b8eb5205431740986df3dee))
* call the `inspect` listener with one event object ([#264](https://github.com/TrigenSoftware/nano_kit/issues/264)) ([f49ec73](https://github.com/TrigenSoftware/nano_kit/commit/f49ec734647dee7bd97ee3ffc908232e2f095ccb))
* enclose the lifecycle listeners of a node between `FireEvent` and `FireEndEvent` ([#267](https://github.com/TrigenSoftware/nano_kit/issues/267)) ([ef084b7](https://github.com/TrigenSoftware/nano_kit/commit/ef084b7d898f21c70d96bec8702ffd490ff3cf15))
* report the end of a run with `RunEndEvent`, and leave `oldValue` out of a first evaluation ([#265](https://github.com/TrigenSoftware/nano_kit/issues/265)) ([61186e0](https://github.com/TrigenSoftware/nano_kit/commit/61186e07a5f6e8ff77fb782c1d177b5534d4462a))
* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))

### Bug Fixes

* drop the development warning about a signal written inside a computed ([#266](https://github.com/TrigenSoftware/nano_kit/issues/266)) ([21e269b](https://github.com/TrigenSoftware/nano_kit/commit/21e269b0f4aab003f3559229d8146e3b67bfe8eb))
* mount a mountable first read on a re-run of a computed that another computed reads ([#294](https://github.com/TrigenSoftware/nano_kit/issues/294)) ([df898de](https://github.com/TrigenSoftware/nano_kit/commit/df898de41257bf7b5725b88c8891157e7fb88d19))
* queue `batch` and `trigger` writes onto a running flush instead of draining it ([#256](https://github.com/TrigenSoftware/nano_kit/issues/256)) ([d6afbdd](https://github.com/TrigenSoftware/nano_kit/commit/d6afbdd0dcd8dd02ecf8172698b9cca9f4d290c5))

## [1.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0...v1.2.0) (2026-08-30)

### Features

* add `selector` to wake only the keys whose answer changed ([#200](https://github.com/TrigenSoftware/nano_kit/issues/200)) ([ac6b35f](https://github.com/TrigenSoftware/nano_kit/commit/ac6b35f8a18c1e6eb04541d7b8838fe3b712a12f))
* add `show_` with pausable effect scopes ([#225](https://github.com/TrigenSoftware/nano_kit/issues/225)) ([4c2490d](https://github.com/TrigenSoftware/nano_kit/commit/4c2490d58a22f83337496b8e5bb8a896873abc93))
* bottom-up deferred effect scopes ([#189](https://github.com/TrigenSoftware/nano_kit/issues/189)) ([dd3169f](https://github.com/TrigenSoftware/nano_kit/commit/dd3169fbddcffbb3d8000f1f6127e40c37ec2386))
* derive mounted state from the graph instead of counting subscribers ([#191](https://github.com/TrigenSoftware/nano_kit/issues/191)) ([9c43fce](https://github.com/TrigenSoftware/nano_kit/commit/9c43fcedac7b7a46ac3ce3106bb89ea00f2233f9))
* keep the source cold when observing through a derivation ([#199](https://github.com/TrigenSoftware/nano_kit/issues/199)) ([ecc0434](https://github.com/TrigenSoftware/nano_kit/commit/ecc043449ed9d1ee3f5f5b91e6acb8ca95b1c39f))
* rename `ValueOrAccessor` to `Signalish` ([#210](https://github.com/TrigenSoftware/nano_kit/issues/210)) ([c42723a](https://github.com/TrigenSoftware/nano_kit/commit/c42723a56944cea0f3935b1456a45b607924f0a9))

### Bug Fixes

* run user reducers and event handlers untracked ([#193](https://github.com/TrigenSoftware/nano_kit/issues/193)) ([03c78db](https://github.com/TrigenSoftware/nano_kit/commit/03c78db4332524c25393098980731c222a938647))

### Performance Improvements

* cut allocations and graph work on the binding paths ([#196](https://github.com/TrigenSoftware/nano_kit/issues/196)) ([3d1c93b](https://github.com/TrigenSoftware/nano_kit/commit/3d1c93b987f5ee8e161c42005b07b9ab11a2a63f))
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

## [1.0.0-beta.7](https://github.com/TrigenSoftware/nano_kit/compare/agera%401.0.0-beta.6...agera%401.0.0-beta.7) (2026-07-22)

### Performance Improvements

* speed up effect runs by splitting warmup and rerun paths ([#178](https://github.com/TrigenSoftware/nano_kit/issues/178)) ([f550458](https://github.com/TrigenSoftware/nano_kit/commit/f5504584815c8fe2df16fef44001bccb32ed7574))

## [1.0.0-beta.6](https://github.com/TrigenSoftware/nano_kit/compare/agera%401.0.0-beta.5...agera%401.0.0-beta.6) (2026-07-12)

### Bug Fixes

* prevent subs count desync when mountable signal is read by non-subscriber node ([#159](https://github.com/TrigenSoftware/nano_kit/issues/159)) ([1410c97](https://github.com/TrigenSoftware/nano_kit/commit/1410c9759567e67acb39c9cbb4313f82a7f7dce6))
* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))
* sync with alien-signals v3.2.1 ([#160](https://github.com/TrigenSoftware/nano_kit/issues/160)) ([d943a8d](https://github.com/TrigenSoftware/nano_kit/commit/d943a8dee548d03baaeaf1a0b5a68a79d2c7dc82))

## [1.0.0-beta.5](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-beta.4...agera@1.0.0-beta.5) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-beta.4](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-beta.3...agera@1.0.0-beta.4) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-beta.3](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-beta.2...agera@1.0.0-beta.3) (2026-05-08)

### Bug Fixes

* fix subscribers notification when computed updates another signal ([5cdf1be](https://github.com/TrigenSoftware/nano_kit/commit/5cdf1be2178306a62e9670de3c204f9518d457bf))

## [1.0.0-beta.2](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-beta.1...agera@1.0.0-beta.2) (2026-04-30)

### Features

* `onSignal` method to intercept each new signal instance ([6b59d15](https://github.com/TrigenSoftware/nano_kit/commit/6b59d159683e46665b326aa59cec0055102f2ae0))

### Bug Fixes

* improve tree-shaking ([6dfcaa8](https://github.com/TrigenSoftware/nano_kit/commit/6dfcaa83c7d35ad3b44139620d5a93d885cfc3e8))

## [1.0.0-beta.1](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-beta.0...agera@1.0.0-beta.1) (2026-04-27)

### Features

* add `nextValue` and `signalNextValue` helpers ([4519b57](https://github.com/TrigenSoftware/nano_kit/commit/4519b57866cbd449c78e8c00db391487e12295f2))

### Bug Fixes

* use `noop` and `identity` ([bfcc93f](https://github.com/TrigenSoftware/nano_kit/commit/bfcc93f4a366fcc2492a7ecae2594efc352ae213))

## [1.0.0-beta.0](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-alpha.5...agera@1.0.0-beta.0) (2026-04-12)

### Features

* export ExternalModesBase to create modes in external packages ([c8d0569](https://github.com/TrigenSoftware/nano_kit/commit/c8d0569a8b041b0ace3413a53fc935bd3c621eeb))

## [1.0.0-alpha.5](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-alpha.4...agera@1.0.0-alpha.5) (2026-02-15)

### Features

* new batch api, observer methods ([41d98ad](https://github.com/TrigenSoftware/nano_kit/commit/41d98adac431df8c8267cc894631d7bb8a31002b))
* rollback trigger util signature ([fbc4008](https://github.com/TrigenSoftware/nano_kit/commit/fbc4008b5245b1df63efac1a87a025815c3f4540))
* sync with alien-signals v3 ([e66fdf4](https://github.com/TrigenSoftware/nano_kit/commit/e66fdf435f361e0b915870448fa542988ac0ead6))

### Bug Fixes

* fix signal mount escaping ([9496e4f](https://github.com/TrigenSoftware/nano_kit/commit/9496e4f7878d8f5ed54f24834c88a032bc267540))
* noMount usage fix ([ffb688c](https://github.com/TrigenSoftware/nano_kit/commit/ffb688c93a9a353db69bb1321fba29b430cd0c38))
* onMounted no defer listener ([46bc8fa](https://github.com/TrigenSoftware/nano_kit/commit/46bc8fa3e97eff5b3e9df3539581bbcaba3a8539))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/agera@1.0.0-alpha.3...agera@1.0.0-alpha.4) (2025-11-17)

### Bug Fixes

* use esbuild for minification ([2e48553](https://github.com/TrigenSoftware/nano_kit/commit/2e48553b567e56cc88f68c4a14936b715b1c0577))

## 1.0.0-alpha.3 (2025-11-15)

### Features

* accessor type is added ([99b0892](https://github.com/TrigenSoftware/nano_kit/commit/99b08921f29f8091c59743bde9ba3063b34ec2e7))
* batch of mods and fixes ([#51](https://github.com/TrigenSoftware/nano_kit/issues/51)) ([9bf10e5](https://github.com/TrigenSoftware/nano_kit/commit/9bf10e522948ed1f097632f663880f5d1e8ad4ac))
* introduce new reactivity system ([#49](https://github.com/TrigenSoftware/nano_kit/issues/49)) ([168c177](https://github.com/TrigenSoftware/nano_kit/commit/168c1771d8996ace6a2cecf04f37d828470a355c))
* mark certain functions as no side effects ([a4a4a1c](https://github.com/TrigenSoftware/nano_kit/commit/a4a4a1c66316f3e1a4cd5cd3f519f72e9eb556b3))
* signal activation rework, signal writable guard ([40d2cc3](https://github.com/TrigenSoftware/nano_kit/commit/40d2cc399d3ee49b42e027c65ec579726651b1a3))
* writable and mountable signal modes, onActivate -> onMounted, escape deadlock for mount effects, set new signal value by function ([840fab5](https://github.com/TrigenSoftware/nano_kit/commit/840fab5fd7c9f428109decabb3d73579ae13911a))

### Bug Fixes

* export NewValue type ([015c192](https://github.com/TrigenSoftware/nano_kit/commit/015c1928911333f3ffd89f5004049c1df50e8d5b))
* fix `readonly` return types ([c0c32fc](https://github.com/TrigenSoftware/nano_kit/commit/c0c32fc78aa7a8571b604b9e957abd1eb3572ccc))
