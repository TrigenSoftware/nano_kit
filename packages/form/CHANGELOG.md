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

## [5.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.4.0...v5.5.0) (2026-12-15)

### Bug Fixes

* keep server errors when focus leaves a field ([#476](https://github.com/TrigenSoftware/nano_kit/issues/476)) ([19699ab](https://github.com/TrigenSoftware/nano_kit/commit/19699abc728c42246cfb3c3e02318aecbc5ebf51)), closes [#472](https://github.com/TrigenSoftware/nano_kit/issues/472)

## [5.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.3.0...v5.4.0) (2026-12-08)

### Features

* add `unmark` to drop what the checks found and keep the values ([#467](https://github.com/TrigenSoftware/nano_kit/issues/467)) ([4a775f8](https://github.com/TrigenSoftware/nano_kit/commit/4a775f816aad0a3f22b6c71d8aa2eb7685935907))

## [5.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.2.1...v5.3.0) (2026-12-08)

### Features

* add `refused` to give a field the error a submit's handler throws ([#465](https://github.com/TrigenSoftware/nano_kit/issues/465)) ([df2ba1d](https://github.com/TrigenSoftware/nano_kit/commit/df2ba1de543fa2fa053481eed8747c919f39c658))

## [5.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.2.1) (2026-12-07)

### Bug Fixes

* keep what validators read in use while the errors are read ([#462](https://github.com/TrigenSoftware/nano_kit/issues/462)) ([c6c9ad2](https://github.com/TrigenSoftware/nano_kit/commit/c6c9ad2095be5ab23579f511016e5dccf8893432))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* introduce forms as stores, with fields, validators and a submit that checks them ([#437](https://github.com/TrigenSoftware/nano_kit/issues/437)) ([9f56669](https://github.com/TrigenSoftware/nano_kit/commit/9f56669e4c51d9d2cdd28cd406063a4777141655))
