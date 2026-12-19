# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.6.1...v6.0.0) (2026-12-19)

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

* `messages()` returns `[$t, $error, $pending]`: the error now goes before the
  pending flag, and code that takes the second element as the flag breaks with no exception.
  `$error` is the message of the error or `null`, not the error itself. `text()` is renamed to
  `string()`. `choose()` is removed, `wrap()` takes an object of formats in its place. The formats
  take no fallback value and no `false` for the options: use `fallback(format, value)` and `raw()`.
  `match()` and `plural()` are called with an object of values only. `plural()` formats the number
  for the locale, `1,234` in place of `1234`. `range()` takes a ready format,
  `range(number(options))`. The handlers of `rich()` get `(chunks, values, index)`. A format of your
  own gets `(input, locale)`, with no context. The names of placeholders are case-sensitive: `{Name}`
  is not filled by `name`. `intl()` with a namespace loader gives no `$loading` and `$error`.
  `mapTags`, `rtlLocales`, the class `IntlContext` and the types `Loader`, `IntlFormatRange`,
  `FormatContext` and `Bound` are no longer exported.

### Features

* rewrite the package to be smaller and faster ([#492](https://github.com/TrigenSoftware/nano_kit/issues/492)) ([ec435ea](https://github.com/TrigenSoftware/nano_kit/commit/ec435ea96c47fdb311c34e3e3bbc510c18ce1c2a))

## [5.6.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.6.0...v5.6.1) (2026-12-16)

### Bug Fixes

* do not warn that a `format()` message inside another format is missing from the translations ([#482](https://github.com/TrigenSoftware/nano_kit/issues/482)) ([a700aa5](https://github.com/TrigenSoftware/nano_kit/commit/a700aa5e57ef9fa21b129002c961fe8a9765a7b2))

## [5.6.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.5.0...v5.6.0) (2026-12-16)

### Features

* let the function of `wrap()` declare the values its message takes ([#479](https://github.com/TrigenSoftware/nano_kit/issues/479)) ([a26e334](https://github.com/TrigenSoftware/nano_kit/commit/a26e33470ddf4fa263c3158999b06a619b27ef66))

## [5.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.5.0) (2026-12-15)

### Features

* accept per-call options in `format` and `choose` ([#474](https://github.com/TrigenSoftware/nano_kit/issues/474)) ([0935db0](https://github.com/TrigenSoftware/nano_kit/commit/0935db0c6579fb77a30e490aaa893d451e9f3fa4)), closes [#469](https://github.com/TrigenSoftware/nano_kit/issues/469)
* add `displayname` for localized names of currencies, regions, languages and scripts ([#473](https://github.com/TrigenSoftware/nano_kit/issues/473)) ([12fcf11](https://github.com/TrigenSoftware/nano_kit/commit/12fcf11adc29f716e464a113e7c42629b1b5585e)), closes [#470](https://github.com/TrigenSoftware/nano_kit/issues/470)

### Bug Fixes

* replace missing values in `params` with an empty string ([#471](https://github.com/TrigenSoftware/nano_kit/issues/471)) ([f4f0e61](https://github.com/TrigenSoftware/nano_kit/commit/f4f0e612a20df3ecac93bd0fee9091bbdf5c15f8)), references [#470](https://github.com/TrigenSoftware/nano_kit/issues/470)

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

Version bump to keep in sync with breaking changes in other packages.

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.0...v5.0.0) (2026-11-25)

### Bug Fixes

* fill every placeholder of `params` in one pass, so a value is never filled again ([#425](https://github.com/TrigenSoftware/nano_kit/issues/425)) ([39487e0](https://github.com/TrigenSoftware/nano_kit/commit/39487e0018e0387c1ea534a3b657b0663f440129))
* find the tags of a `rich` message before its values go in ([#426](https://github.com/TrigenSoftware/nano_kit/issues/426)) ([234ae88](https://github.com/TrigenSoftware/nano_kit/commit/234ae8837bd1379323d558c4f92cafabb2826451))
* take no inherited property for a case of `match` or `plural` ([#431](https://github.com/TrigenSoftware/nano_kit/issues/431)) ([e234969](https://github.com/TrigenSoftware/nano_kit/commit/e234969b740e202a19cd5a04a7358d499d13e5e7))

## [4.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.1.0...v4.2.0) (2026-11-23)

### Features

* pass the values of the call to the tag handlers of `rich` and `markup` ([#400](https://github.com/TrigenSoftware/nano_kit/issues/400)) ([9c1f3be](https://github.com/TrigenSoftware/nano_kit/commit/9c1f3be6055594a423b0c27d128b00d2722be0a2))

## [4.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.1.0) (2026-11-22)

### Features

* let `rich` and `markup` take `plural` and `match` as the preformat ([#398](https://github.com/TrigenSoftware/nano_kit/issues/398)) ([af500ff](https://github.com/TrigenSoftware/nano_kit/commit/af500ffbd5f77d866e8de0b469bc40f387c0bbeb))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v4.0.0) (2026-11-20)

Version bump to keep in sync with breaking changes in other packages.

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.0.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.9.0...v3.0.0) (2026-11-13)

### ⚠ BREAKING CHANGES

* for a message function, like one of `params`, `plural` or `match`, the
  function of `wrap()` receives `(message, values, locale)`, not `(values, message, locale)`:
  `(place, message) => message(place)` becomes `(message, place) => message(place)`. The
  value form keeps `(message, locale)`.

### Features

* pass the message to the function of `wrap()` before the values of its call ([#357](https://github.com/TrigenSoftware/nano_kit/issues/357)) ([daff68b](https://github.com/TrigenSoftware/nano_kit/commit/daff68b0bca751bc559ab26200d2023e0da3eea7))

## [2.9.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.7.0...v2.9.0) (2026-11-06)

### Bug Fixes

* let `params` format the value of `plural` and `match` ([#341](https://github.com/TrigenSoftware/nano_kit/issues/341)) ([dbec84c](https://github.com/TrigenSoftware/nano_kit/commit/dbec84c7b05cfa9b92d48d732f09a8739c671830))

## [2.7.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.2...v2.7.0) (2026-11-05)

### Features

* add `choose` to render a value with the format a function picks ([#333](https://github.com/TrigenSoftware/nano_kit/issues/333)) ([f31147e](https://github.com/TrigenSoftware/nano_kit/commit/f31147eb9246b0092b3e9a7fcd0d93497ce2dd1d))
* fill values into rich and markup messages through a preformat ([#331](https://github.com/TrigenSoftware/nano_kit/issues/331)) ([ae0b7cf](https://github.com/TrigenSoftware/nano_kit/commit/ae0b7cf0de88d092ccddc431bacda5ee8ca2c165))

## [2.4.2](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.1...v2.4.2) (2026-10-28)

### Bug Fixes

* restore SSR with a query loader ([#319](https://github.com/TrigenSoftware/nano_kit/issues/319)) ([94a4332](https://github.com/TrigenSoftware/nano_kit/commit/94a43326df26542ff9797fa0d3cb8cf418dbec22))

## [2.4.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.2.0...v2.4.1) (2026-10-28)

### Bug Fixes

* keep the previous locale until the next one loads ([#317](https://github.com/TrigenSoftware/nano_kit/issues/317)) ([99cdb19](https://github.com/TrigenSoftware/nano_kit/commit/99cdb197b73f34dc696feeffcfcf02c00878688d))

## [2.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v2.2.0) (2026-10-26)

### Features

* add `wrap` to decide what a message renders ([#311](https://github.com/TrigenSoftware/nano_kit/issues/311)) ([2b556cc](https://github.com/TrigenSoftware/nano_kit/commit/2b556cc035b56562776bfd277a0339248ff84120))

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

* `relativetime()` takes a moment, a date, a timestamp or a date string,
  instead of a count of units, and its `unit` option is gone, so a call that passes it no
  longer compiles. Format in one unit with `largestUnit` and `smallestUnit` set to it, and
  format a count of units with `Intl.RelativeTimeFormat` or a `plural()` message.
* the packages require Node.js 24 or newer.

### Features

* accept a signal, an accessor or `null` as the value of a `format()` message ([#286](https://github.com/TrigenSoftware/nano_kit/issues/286)) ([4010477](https://github.com/TrigenSoftware/nano_kit/commit/4010477f8da7aa5de3e758a31a11c6bdc984934d))
* add development diagnostics with separate development and production builds ([#236](https://github.com/TrigenSoftware/nano_kit/issues/236)) ([39be996](https://github.com/TrigenSoftware/nano_kit/commit/39be99600aa5c5066b8eb5205431740986df3dee))
* make `relativetime()` take a moment and pick the unit by the distance ([#287](https://github.com/TrigenSoftware/nano_kit/issues/287)) ([cdf1238](https://github.com/TrigenSoftware/nano_kit/commit/cdf12388cc3cb310145cd5d1be1f43b0d1f8614f))
* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))
* use a plain string translation for every plural form and match case ([#246](https://github.com/TrigenSoftware/nano_kit/issues/246)) ([82d45cf](https://github.com/TrigenSoftware/nano_kit/commit/82d45cfaf2c9008a6a1bc23841343eb25982c301))

### Bug Fixes

* do not warn that a `format()` message is missing from the translations ([#285](https://github.com/TrigenSoftware/nano_kit/issues/285)) ([3c12504](https://github.com/TrigenSoftware/nano_kit/commit/3c1250469f147248e9268e8abfc4c72c6f610cf0))
* require explicit options next to a fallback in the Intl formatters ([#245](https://github.com/TrigenSoftware/nano_kit/issues/245)) ([6b3d44e](https://github.com/TrigenSoftware/nano_kit/commit/6b3d44e26df8d26e455912c43ad6f47835b3ea0e))

## [1.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.1.0...v1.2.0) (2026-08-30)

### Features

* rename `ValueOrAccessor` to `Signalish` ([#210](https://github.com/TrigenSoftware/nano_kit/issues/210)) ([c42723a](https://github.com/TrigenSoftware/nano_kit/commit/c42723a56944cea0f3935b1456a45b607924f0a9))

## [1.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.0.0...v1.1.0) (2026-08-03)

### ✨ Highlights

#### Self-closing tags in rich text (`@nano_kit/intl`)

`rich` (and `mapTags`) now understand self-closing tags like `<br/>` and `<br />` — handy for line breaks and other void elements in translations. Handlers for such tags are called with empty chunks. Unknown self-closing tags are still stripped as markup.

```tsx
const [$t] = messages('pages', {
  sticker: rich({
    br: () => '\n'
  })
})

// 'First line<br/>second line' → ['First line', '\n', 'second line']
```

#### Rich tag handlers receive an unique index (`@nano_kit/intl`)

Every tag handler now gets an unique index as the second argument — use it as a `key` for framework nodes:

```tsx
const [$t] = messages('pages', {
  sticker: rich({
    title: (chunks, i) => <strong key={i}>{chunks}</strong>,
    br: (_, i) => <br key={i} />
  })
})
```

No more `key` warnings and `Children.toArray(t.sticker)` workarounds in React.

Bonus: `mapTags` is now reentrant — nested calls from tag handlers no longer clobber the outer call's parsing state.

### Features

* pass unique index to rich tag handlers to use as framework key ([#187](https://github.com/TrigenSoftware/nano_kit/issues/187)) ([5b4008b](https://github.com/TrigenSoftware/nano_kit/commit/5b4008b2bba8196a66aa5e30e49bde84783cc2a6))
* support self-closing tags in rich-text formatter ([#185](https://github.com/TrigenSoftware/nano_kit/issues/185)) ([fa4fcb8](https://github.com/TrigenSoftware/nano_kit/commit/fa4fcb8e64b5afafd1f407328f72f7bf32c3d384))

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

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/intl%401.0.0-alpha.3...intl%401.0.0-alpha.4) (2026-07-12)

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-alpha.3](https://github.com/TrigenSoftware/nano_kit/compare/intl@1.0.0-alpha.2...intl@1.0.0-alpha.3) (2026-06-12)

### Bug Fixes

* fix proxy handler for signal props ([6ddfac6](https://github.com/TrigenSoftware/nano_kit/commit/6ddfac64a85a222a64a52edb414424011a9bf2f0))

## [1.0.0-alpha.2](https://github.com/TrigenSoftware/nano_kit/compare/intl@1.0.0-alpha.1...intl@1.0.0-alpha.2) (2026-06-10)

### Features

* rework `match`, `other` helper is added ([#139](https://github.com/TrigenSoftware/nano_kit/issues/139)) ([24eec8a](https://github.com/TrigenSoftware/nano_kit/commit/24eec8a0d427deb5dbc284c771108dfde3025219))

## [1.0.0-alpha.1](https://github.com/TrigenSoftware/nano_kit/compare/intl@1.0.0-alpha.0...intl@1.0.0-alpha.1) (2026-06-09)

### Features

* string support in datetime ([#138](https://github.com/TrigenSoftware/nano_kit/issues/138)) ([347ae68](https://github.com/TrigenSoftware/nano_kit/commit/347ae682b2c191f120a2aa720c32890cacfa89c6))

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## 1.0.0-alpha.0 (2026-05-28)

### Features

* expose locale direction helpers ([a1945bb](https://github.com/TrigenSoftware/nano_kit/commit/a1945bb017cdc12e97da0876f63510d31e90ea62))
* introduce internationalization library ([3cb8451](https://github.com/TrigenSoftware/nano_kit/commit/3cb84513c61764bdde3a32e0b03c9d15edbff363))
