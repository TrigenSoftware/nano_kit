# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.3...v6.4.0) (2026-12-25)

### Features

* add `toggleOf` to bind checkboxes to an array and radios to a value, and `fileUrl` to show a chosen file before it is sent ([#549](https://github.com/TrigenSoftware/nano_kit/issues/549)) ([c6ffeec](https://github.com/TrigenSoftware/nano_kit/commit/c6ffeec570f0aef98835a8c80141ff2b96e26c3d))

## [6.2.3](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.0...v6.2.3) (2026-12-21)

### Bug Fixes

* pass the hooks of nanoviews in `store-inject-context` ([#525](https://github.com/TrigenSoftware/nano_kit/issues/525)) ([339128d](https://github.com/TrigenSoftware/nano_kit/commit/339128d96e7c996717c9c1884d829b280201c1ce))

## [6.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.2.0...v6.0.0) (2026-12-19)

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

* `abortable()` is removed, requests are abortable without it, and `abort()` takes
  the context of a request or the promise its call has returned. `addFn`, `settle`,
  `DEFAULT_CACHE_TIME` and the types `CacheEntry`, `MutationClientContext`, `AnyClientSetting` and
  `AnyClientExtension` are no longer exported, and `ClientContext`, `RequestContext` and
  `QueryContext` are types, not classes. The client context has other fields, so a setting of your
  own that reads or writes them has to be rewritten. `persistence()` is a setting of the client
  alone, and a `Storage` of your own keeps a `PackedEntry`. A mutation attaches its task to `$data`
  alone and clears its error when a new call starts. The rule
  `nano_kit/query-abort-signal-before-await` is gone from `@nano_kit/oxlint-plugin`: remove it from
  the config if it is set by name.

### Features

* rewrite the query client to be smaller and faster ([#485](https://github.com/TrigenSoftware/nano_kit/issues/485)) ([939cbe4](https://github.com/TrigenSoftware/nano_kit/commit/939cbe4181bd4b3ddf7f564f77b15fc9f3c3a56e))

### Bug Fixes

* report `localStored`, `sessionStored` and `broadcasted` at the top level of a module ([#488](https://github.com/TrigenSoftware/nano_kit/issues/488)) ([7d73379](https://github.com/TrigenSoftware/nano_kit/commit/7d733792810483de49ec43d8f401fc8a7277ca29))

## [5.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.2...v5.2.0) (2026-12-07)

### Bug Fixes

* let `onStart` and `onStop` pass in the code of an app ([#459](https://github.com/TrigenSoftware/nano_kit/issues/459)) ([5b69033](https://github.com/TrigenSoftware/nano_kit/commit/5b69033a936288ffaa562af99debfe499a15b42f))

## [5.1.2](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.1...v5.1.2) (2026-12-07)

### Bug Fixes

* leave the wait to the view without `aria-busy`, check a field as focus leaves its control, bind a field of a union of strings to a select ([#457](https://github.com/TrigenSoftware/nano_kit/issues/457)) ([a60529a](https://github.com/TrigenSoftware/nano_kit/commit/a60529a040cb58fb42bc87d360a84ec598dc851a))

## [5.1.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.1.1) (2026-12-07)

### Bug Fixes

* switch the rules off in the config of Storybook, as in stories ([#455](https://github.com/TrigenSoftware/nano_kit/issues/455)) ([65c89b6](https://github.com/TrigenSoftware/nano_kit/commit/65c89b66dc6139d3564c45b95a74f5f3fa5f09cf))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* introduce lint rules and presets that catch the mistakes of apps on Nano Kit ([#453](https://github.com/TrigenSoftware/nano_kit/issues/453)) ([a9b1f0b](https://github.com/TrigenSoftware/nano_kit/commit/a9b1f0bf6d2d8dc450a563ab7864c1f41c2aea02))
