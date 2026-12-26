# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.4.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.0...v6.4.1) (2026-12-26)

### Bug Fixes

* keep `storybook dev` working when the vite plugin is in the config, and render only requests for a page in `vite dev` ([#552](https://github.com/TrigenSoftware/nano_kit/issues/552)) ([666aba5](https://github.com/TrigenSoftware/nano_kit/commit/666aba5aedbc3b7e79c6199821b10742d7da2169)), closes [#551](https://github.com/TrigenSoftware/nano_kit/issues/551)

## [6.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.0...v6.2.0) (2026-12-20)

### Bug Fixes

* keep the public files out of the renderer and server builds ([#513](https://github.com/TrigenSoftware/nano_kit/issues/513)) ([963d0fa](https://github.com/TrigenSoftware/nano_kit/commit/963d0fa360a0b87d5b648c0744816c3aa581034d))

## [6.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.6.0...v6.0.0) (2026-12-19)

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

* write the dehydrated state and the head tags faster ([#496](https://github.com/TrigenSoftware/nano_kit/issues/496)) ([306d7f5](https://github.com/TrigenSoftware/nano_kit/commit/306d7f5b1f7ae09df1226546a3339f15a91de10d))

## [5.6.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.6.0) (2026-12-16)

### Bug Fixes

* show the failed page when the code of the first page fails to load ([#481](https://github.com/TrigenSoftware/nano_kit/issues/481)) ([f34eef2](https://github.com/TrigenSoftware/nano_kit/commit/f34eef20c80ca6f8e1d400bd023e79fcf4ded45c))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* add `failed` to show a page in place of a page that fails to load or to render on the server ([#446](https://github.com/TrigenSoftware/nano_kit/issues/446)) ([b950183](https://github.com/TrigenSoftware/nano_kit/commit/b95018387dc4d54d6df15a98348d0dad884f8cc3))
* add `ForwardedHeaders$` to send the address of the reader on with the requests of server rendering ([#454](https://github.com/TrigenSoftware/nano_kit/issues/454)) ([f574230](https://github.com/TrigenSoftware/nano_kit/commit/f5742307882476f4eb3805c922ef4eeedfaf8dab)), closes [#450](https://github.com/TrigenSoftware/nano_kit/issues/450)

### Bug Fixes

* remove the server exports of Svelte pages from the client build ([#451](https://github.com/TrigenSoftware/nano_kit/issues/451)) ([f5cd1d9](https://github.com/TrigenSoftware/nano_kit/commit/f5cd1d9bf413252009edb3e09bbc5b2f9d5ea63b))

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.2...v5.0.0) (2026-11-25)

### Bug Fixes

* keep a href built from a location a path of the current site ([#422](https://github.com/TrigenSoftware/nano_kit/issues/422)) ([87eb914](https://github.com/TrigenSoftware/nano_kit/commit/87eb9145368fa2eb12c16867d5f97e3afbc4b074))

## [4.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.1...v4.2.2) (2026-11-24)

### Bug Fixes

* close head scripts with an end tag and escape `</script` and `<!--` in their code ([#408](https://github.com/TrigenSoftware/nano_kit/issues/408)) ([731ba7f](https://github.com/TrigenSoftware/nano_kit/commit/731ba7fc41c089f4828ddbeda4211dc54d5d082e))
* leave out a boolean head attribute that is `false` ([#409](https://github.com/TrigenSoftware/nano_kit/issues/409)) ([4462459](https://github.com/TrigenSoftware/nano_kit/commit/4462459b9e066d590701980c4657d5207dd02639))
* move the Vite manifest out of the files that a static server serves ([#414](https://github.com/TrigenSoftware/nano_kit/issues/414)) ([ddc62d0](https://github.com/TrigenSoftware/nano_kit/commit/ddc62d092a492fed6444b39a552c3949ffcb5f29))
* read the dehydrated state with `JSON.parse`, so a `__proto__` key stays a key on the client ([#413](https://github.com/TrigenSoftware/nano_kit/issues/413)) ([43b925c](https://github.com/TrigenSoftware/nano_kit/commit/43b925cc05aa2eba7ef61563e07b2a2cf4539c34))
* throw on a redirect that dot segments turn into a path to another host ([#412](https://github.com/TrigenSoftware/nano_kit/issues/412)) ([60decb4](https://github.com/TrigenSoftware/nano_kit/commit/60decb433171618d9da9f4ba4a160a8e9dfd9d33))

## [4.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.2.1) (2026-11-24)

### Bug Fixes

* keep the ids of `useId` the same on the server and the client ([#404](https://github.com/TrigenSoftware/nano_kit/issues/404)) ([c8dff98](https://github.com/TrigenSoftware/nano_kit/commit/c8dff9846d673faacf99318d6460e2b456ccafdf))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.3.1...v4.0.0) (2026-11-20)

Version bump to keep in sync with breaking changes in other packages.

## [3.3.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.3...v3.3.1) (2026-11-18)

### Bug Fixes

* keep `storybook build` working when the vite plugin is in the config ([#393](https://github.com/TrigenSoftware/nano_kit/issues/393)) ([a0ca4b7](https://github.com/TrigenSoftware/nano_kit/commit/a0ca4b7247eff43db23cdcef34b44157212d4943))

## [3.2.3](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.2...v3.2.3) (2026-11-16)

### Bug Fixes

* rename the `Status$` page export to `StatusCode$` ([#385](https://github.com/TrigenSoftware/nano_kit/issues/385)) ([224a300](https://github.com/TrigenSoftware/nano_kit/commit/224a300ff10d3765d0cf0b9d147628ce95c5a6fe))

## [3.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v3.2.2) (2026-11-16)

### Bug Fixes

* remove `Stores$` that only lists injected stores from the client build ([#383](https://github.com/TrigenSoftware/nano_kit/issues/383)) ([af85123](https://github.com/TrigenSoftware/nano_kit/commit/af851239a86e3882a2c6d46fcaca8efee5b9cc26))

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v3.2.0) (2026-11-16)

### Features

* add `Status$` to set the response status of a page by its loaded data ([#381](https://github.com/TrigenSoftware/nano_kit/issues/381)) ([990459a](https://github.com/TrigenSoftware/nano_kit/commit/990459abfa200107f80a5b0886b59529b96cb0de))

### Bug Fixes

* pre-bundle the app's dependencies when the dev server starts ([#379](https://github.com/TrigenSoftware/nano_kit/issues/379)) ([6a51edd](https://github.com/TrigenSoftware/nano_kit/commit/6a51edd417799a2199e6a41f4074798ade2dae54))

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

* escape head values and the dehydrated snapshot in the rendered html ([#239](https://github.com/TrigenSoftware/nano_kit/issues/239)) ([60eefe2](https://github.com/TrigenSoftware/nano_kit/commit/60eefe2cb6e80d54306d15fcc63dab26cc878396))
* link the stylesheets of a chunk after those of the chunks it imports ([#282](https://github.com/TrigenSoftware/nano_kit/issues/282)) ([07b0c48](https://github.com/TrigenSoftware/nano_kit/commit/07b0c48f58801e7a60c14910780aac856b5a2032))
* render the `httpEquiv` meta prop as the `http-equiv` attribute ([#253](https://github.com/TrigenSoftware/nano_kit/issues/253)) ([568df71](https://github.com/TrigenSoftware/nano_kit/commit/568df7139c2138e0a20f75d397ed6d9a6f4cdc9c))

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

## [1.0.0-alpha.7](https://github.com/TrigenSoftware/nano_kit/compare/ssr%401.0.0-alpha.6...ssr%401.0.0-alpha.7) (2026-07-13)

### Features

* add server entrypoint ([#164](https://github.com/TrigenSoftware/nano_kit/issues/164)) ([eefd560](https://github.com/TrigenSoftware/nano_kit/commit/eefd5606bfdb477409f649be3b34e67d3da7dd91))

## [1.0.0-alpha.6](https://github.com/TrigenSoftware/nano_kit/compare/ssr%401.0.0-alpha.5...ssr%401.0.0-alpha.6) (2026-07-12)

### Bug Fixes

* support TypeScript 7 ([#156](https://github.com/TrigenSoftware/nano_kit/issues/156)) ([6d9edce](https://github.com/TrigenSoftware/nano_kit/commit/6d9edce57bd709859deb9cf86d9a982ab7cf4a11))

## [1.0.0-alpha.5](https://github.com/TrigenSoftware/nano_kit/compare/ssr@1.0.0-alpha.4...ssr@1.0.0-alpha.5) (2026-06-09)

### Bug Fixes

* use oxlint ([#135](https://github.com/TrigenSoftware/nano_kit/issues/135)) ([e16f28a](https://github.com/TrigenSoftware/nano_kit/commit/e16f28a22549f911a8c133e83d46a945b05aac85))

## [1.0.0-alpha.4](https://github.com/TrigenSoftware/nano_kit/compare/ssr@1.0.0-alpha.3...ssr@1.0.0-alpha.4) (2026-05-28)

### Features

* add inject options ([1ff8ebf](https://github.com/TrigenSoftware/nano_kit/commit/1ff8ebf3c5535a6837d2de009b33dfd0f6dbce20))
* add shared location navigation token ([a837823](https://github.com/TrigenSoftware/nano_kit/commit/a837823ab37e3adf723c584af8f7eb18af1ebcef))
* add user agent injection token ([8a5331a](https://github.com/TrigenSoftware/nano_kit/commit/8a5331ac5e5e551268a0ed6d432fa432146733a7))

## [1.0.0-alpha.3](https://github.com/TrigenSoftware/nano_kit/compare/ssr@1.0.0-alpha.2...ssr@1.0.0-alpha.3) (2026-05-14)

### Features

* replace cookie-store with platform-web and add browserLocale renderer option ([9a088e7](https://github.com/TrigenSoftware/nano_kit/commit/9a088e7e32cb60f3798fc8158b2de50794becb0b))

## [1.0.0-alpha.2](https://github.com/TrigenSoftware/nano_kit/compare/ssr@1.0.0-alpha.1...ssr@1.0.0-alpha.2) (2026-05-09)

### Bug Fixes

* fix generated sourcemaps ([cd3457f](https://github.com/TrigenSoftware/nano_kit/commit/cd3457f3c5550266f8b233d35f672febf8dbaa7b))

## [1.0.0-alpha.1](https://github.com/TrigenSoftware/nano_kit/compare/ssr@1.0.0-alpha.0...ssr@1.0.0-alpha.1) (2026-04-28)

### Features

* cookie store api support ([2e148f1](https://github.com/TrigenSoftware/nano_kit/commit/2e148f1bd85909acbf707892153d75cda46be1a8))

## 1.0.0-alpha.0 (2026-04-12)

### Features

* add redirect support and statusCode propagation in renderer ([d4fa3c3](https://github.com/TrigenSoftware/nano_kit/commit/d4fa3c396a83a5bf3572c5939df46381cd94765c))
* handle redirects and status codes ([36228a9](https://github.com/TrigenSoftware/nano_kit/commit/36228a9453e0d339c19caa862bb2d5f1e29dc626))
* introduce ssr and react-ssr packages for server-side rendering capabilities in Nano Kit ([c44ef67](https://github.com/TrigenSoftware/nano_kit/commit/c44ef676887d14c678fb3df16f51d3486f7e1456))
* new Hydrator interface ([b40c6d9](https://github.com/TrigenSoftware/nano_kit/commit/b40c6d9ecb1e52d08c5ff8be9f5d68bce8e7f3a8))
* upgrade to vite 8 ([43e42a3](https://github.com/TrigenSoftware/nano_kit/commit/43e42a3eea89a254a53238cbf753ad5d66589570))
* use hydrator interface instead of raw dehydrated data ([34a431f](https://github.com/TrigenSoftware/nano_kit/commit/34a431fbb19a4686550770026cabacaea9be6610))
