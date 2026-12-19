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

## [5.6.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.5.0...v5.6.1) (2026-12-16)

### Bug Fixes

* focus an invalid control that stands outside its form element ([#483](https://github.com/TrigenSoftware/nano_kit/issues/483)) ([7c203b8](https://github.com/TrigenSoftware/nano_kit/commit/7c203b8e8b439690057661c009340bb07ade1e27))

## [5.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.2.0...v5.5.0) (2026-12-15)

### Bug Fixes

* keep server errors when focus leaves a field ([#476](https://github.com/TrigenSoftware/nano_kit/issues/476)) ([19699ab](https://github.com/TrigenSoftware/nano_kit/commit/19699abc728c42246cfb3c3e02318aecbc5ebf51)), closes [#472](https://github.com/TrigenSoftware/nano_kit/issues/472)

## [5.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.2...v5.2.0) (2026-12-07)

### Features

* call `onSuccess` once a submit of the form element has passed ([#460](https://github.com/TrigenSoftware/nano_kit/issues/460)) ([19ce301](https://github.com/TrigenSoftware/nano_kit/commit/19ce301725253875b57ab16cb94fe165b6f9db82))

## [5.1.2](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.1.2) (2026-12-07)

### Bug Fixes

* leave the wait to the view without `aria-busy`, check a field as focus leaves its control, bind a field of a union of strings to a select ([#457](https://github.com/TrigenSoftware/nano_kit/issues/457)) ([a60529a](https://github.com/TrigenSoftware/nano_kit/commit/a60529a040cb58fb42bc87d360a84ec598dc851a))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* introduce functions that bind forms to Svelte components ([#440](https://github.com/TrigenSoftware/nano_kit/issues/440)) ([830f360](https://github.com/TrigenSoftware/nano_kit/commit/830f3606c57df586e1b7c55a9cd9a38389cd14c7))
