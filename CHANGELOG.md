# Changelog

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [6.4.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.4.0...v6.4.1) (2026-12-26)

### Bug Fixes

* **ssr:** keep `storybook dev` working when the vite plugin is in the config, and render only requests for a page in `vite dev` ([#552](https://github.com/TrigenSoftware/nano_kit/issues/552)) ([666aba5](https://github.com/TrigenSoftware/nano_kit/commit/666aba5aedbc3b7e79c6199821b10742d7da2169)), closes [#551](https://github.com/TrigenSoftware/nano_kit/issues/551)

## [6.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.3.0...v6.4.0) (2026-12-25)

### Features

* **kida,platform-web,oxlint-plugin:** add `toggleOf` to bind checkboxes to an array and radios to a value, and `fileUrl` to show a chosen file before it is sent ([#549](https://github.com/TrigenSoftware/nano_kit/issues/549)) ([c6ffeec](https://github.com/TrigenSoftware/nano_kit/commit/c6ffeec570f0aef98835a8c80141ff2b96e26c3d))

## [6.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.3...v6.3.0) (2026-12-23)

### Features

* **query:** add `refetching` to show how a refresh of everything on screen goes ([#538](https://github.com/TrigenSoftware/nano_kit/issues/538)) ([2a2bba2](https://github.com/TrigenSoftware/nano_kit/commit/2a2bba242ceffa67e6e56c1525c3af4908bda688)), closes [#533](https://github.com/TrigenSoftware/nano_kit/issues/533)
* **query:** add `revalidateOnRace` to keep what was written when an older answer comes ([#537](https://github.com/TrigenSoftware/nano_kit/issues/537)) ([de32a1e](https://github.com/TrigenSoftware/nano_kit/commit/de32a1ed1b45d6f52cb5cfe0bc88c1ae06249b9e)), closes [#532](https://github.com/TrigenSoftware/nano_kit/issues/532)

### Bug Fixes

* **devtools:** update nanoviews to v2 so the panel shares one core with the app ([#548](https://github.com/TrigenSoftware/nano_kit/issues/548)) ([1a0d6b4](https://github.com/TrigenSoftware/nano_kit/commit/1a0d6b42dd276ac805c6c37bbf7be9e91d6e2547))
* **query:** keep the data of other tabs when `$data()` updates a key that is not loaded ([#534](https://github.com/TrigenSoftware/nano_kit/issues/534)) ([2508ac9](https://github.com/TrigenSoftware/nano_kit/commit/2508ac9c696df3e8583e018b52e4c7eaf85ca69d)), references [#530](https://github.com/TrigenSoftware/nano_kit/issues/530)
* **query:** keep the stored data when `$data()` updates a key that is not loaded ([#535](https://github.com/TrigenSoftware/nano_kit/issues/535)) ([67d6df8](https://github.com/TrigenSoftware/nano_kit/commit/67d6df851eadccce277cfad4dd7c7b528f0f0adc)), closes [#530](https://github.com/TrigenSoftware/nano_kit/issues/530)
* **query:** make `$data()` after a failed request reach the storage and other tabs ([#544](https://github.com/TrigenSoftware/nano_kit/issues/544)) ([5761feb](https://github.com/TrigenSoftware/nano_kit/commit/5761feba88ffd4bbb71b0621d1275d302d691808))
* **query:** make `$data()` of a whole shard reach the storage of `persistence()` ([#542](https://github.com/TrigenSoftware/nano_kit/issues/542)) ([0223759](https://github.com/TrigenSoftware/nano_kit/commit/0223759c981bdb023aeaef0c11297966aeb35671))
* **query:** make `$data()` of what is not loaded reach other tabs ([#545](https://github.com/TrigenSoftware/nano_kit/issues/545)) ([a1f4cb3](https://github.com/TrigenSoftware/nano_kit/commit/a1f4cb33fcc60188f4a89ac798c3115f5fc1ca22))
* **query:** make `revalidate()` reach the storage of `persistence()` ([#541](https://github.com/TrigenSoftware/nano_kit/issues/541)) ([6f9725c](https://github.com/TrigenSoftware/nano_kit/commit/6f9725c815a423b83ea6e589f8aa3305482a8535)), closes [#529](https://github.com/TrigenSoftware/nano_kit/issues/529)

### Performance Improvements

* **query:** shrink `synced()` and `persistence()` by sharing code with the core ([#543](https://github.com/TrigenSoftware/nano_kit/issues/543)) ([dd1a4cc](https://github.com/TrigenSoftware/nano_kit/commit/dd1a4ccbe1d92ac96d4b4b4b632506b5714503bf))

## [6.2.3](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.2...v6.2.3) (2026-12-21)

### Bug Fixes

* **oxlint-plugin:** pass the hooks of nanoviews in `store-inject-context` ([#525](https://github.com/TrigenSoftware/nano_kit/issues/525)) ([339128d](https://github.com/TrigenSoftware/nano_kit/commit/339128d96e7c996717c9c1884d829b280201c1ce))

## [6.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.1...v6.2.2) (2026-12-21)

### Bug Fixes

* **kida:** infer the type of `when` without `otherwise` from its operands ([#519](https://github.com/TrigenSoftware/nano_kit/issues/519)) ([b08cc48](https://github.com/TrigenSoftware/nano_kit/commit/b08cc48e71b9fc2bdaa756119762cf9a4061ccdb))

## [6.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.2.0...v6.2.1) (2026-12-21)

### Bug Fixes

* **platform-web:** listen for the install offer as soon as `$installState` is imported ([#517](https://github.com/TrigenSoftware/nano_kit/issues/517)) ([cc2d6be](https://github.com/TrigenSoftware/nano_kit/commit/cc2d6beb0de09010f0836dcf20408699f4247b34))

## [6.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.1.2...v6.2.0) (2026-12-20)

### Features

* **platform-web:** add `$installState` and `promptInstall` to offer installing the app ([#512](https://github.com/TrigenSoftware/nano_kit/issues/512)) ([58a8e52](https://github.com/TrigenSoftware/nano_kit/commit/58a8e527a21ca5e95b9454fda1992aa3174b9862))

### Bug Fixes

* **ssr:** keep the public files out of the renderer and server builds ([#513](https://github.com/TrigenSoftware/nano_kit/issues/513)) ([963d0fa](https://github.com/TrigenSoftware/nano_kit/commit/963d0fa360a0b87d5b648c0744816c3aa581034d))

### Performance Improvements

* **platform-web:** leave the storage adapters out of the bundles that do not use them ([#514](https://github.com/TrigenSoftware/nano_kit/issues/514)) ([6ae338d](https://github.com/TrigenSoftware/nano_kit/commit/6ae338ddf0314f3cfb523531b7c049d875eee81d))

## [6.1.2](https://github.com/TrigenSoftware/nano_kit/compare/v6.1.1...v6.1.2) (2026-12-20)

### Bug Fixes

* **router:** keep `ScrollRestorator` from throwing where the browser denies the storage ([#510](https://github.com/TrigenSoftware/nano_kit/issues/510)) ([ee2b351](https://github.com/TrigenSoftware/nano_kit/commit/ee2b351e981372e89e73dd8f6d1fe66cbcc04d7a)), references [#507](https://github.com/TrigenSoftware/nano_kit/issues/507)

## [6.1.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.1.0...v6.1.1) (2026-12-20)

### Bug Fixes

* **platform-web,query:** work where the browser denies `BroadcastChannel` and IndexedDB ([#508](https://github.com/TrigenSoftware/nano_kit/issues/508)) ([79fcaf4](https://github.com/TrigenSoftware/nano_kit/commit/79fcaf45b66f72db56035d4ff1fff10fce4177f5)), closes [#507](https://github.com/TrigenSoftware/nano_kit/issues/507)

## [6.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.1...v6.1.0) (2026-12-20)

### Features

* **query:** add `clear()` to empty the cache and the storage of `persistence()` ([#505](https://github.com/TrigenSoftware/nano_kit/issues/505)) ([7a28019](https://github.com/TrigenSoftware/nano_kit/commit/7a280194023458d076efd6d26e8f7fe4911f7746)), closes [#504](https://github.com/TrigenSoftware/nano_kit/issues/504)

## [6.0.1](https://github.com/TrigenSoftware/nano_kit/compare/v6.0.0...v6.0.1) (2026-12-19)

### Bug Fixes

* **query:** do not keep clients of `synced()` in memory on the server ([#500](https://github.com/TrigenSoftware/nano_kit/issues/500)) ([7cff340](https://github.com/TrigenSoftware/nano_kit/commit/7cff340ce5961283d624f79216356c61b573f669))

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

* **query,oxlint-plugin:** `abortable()` is removed, requests are abortable without it, and `abort()` takes
  the context of a request or the promise its call has returned. `addFn`, `settle`,
  `DEFAULT_CACHE_TIME` and the types `CacheEntry`, `MutationClientContext`, `AnyClientSetting` and
  `AnyClientExtension` are no longer exported, and `ClientContext`, `RequestContext` and
  `QueryContext` are types, not classes. The client context has other fields, so a setting of your
  own that reads or writes them has to be rewritten. `persistence()` is a setting of the client
  alone, and a `Storage` of your own keeps a `PackedEntry`. A mutation attaches its task to `$data`
  alone and clears its error when a new call starts. The rule
  `nano_kit/query-abort-signal-before-await` is gone from `@nano_kit/oxlint-plugin`: remove it from
  the config if it is set by name.
* **intl:** `messages()` returns `[$t, $error, $pending]`: the error now goes before the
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
* **router:** `push()`, `replace()` and `updateHref()` resolve a string from the current address,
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

* **intl:** rewrite the package to be smaller and faster ([#492](https://github.com/TrigenSoftware/nano_kit/issues/492)) ([ec435ea](https://github.com/TrigenSoftware/nano_kit/commit/ec435ea96c47fdb311c34e3e3bbc510c18ce1c2a))
* **query,oxlint-plugin:** rewrite the query client to be smaller and faster ([#485](https://github.com/TrigenSoftware/nano_kit/issues/485)) ([939cbe4](https://github.com/TrigenSoftware/nano_kit/commit/939cbe4181bd4b3ddf7f564f77b15fc9f3c3a56e))
* **query:** add `synced()` to share the cache between tabs ([#489](https://github.com/TrigenSoftware/nano_kit/issues/489)) ([9b28cab](https://github.com/TrigenSoftware/nano_kit/commit/9b28cab327aeb874a4426670154e0ddf382e79ea))
* **query:** add a version of the data format to `persistence()` ([#486](https://github.com/TrigenSoftware/nano_kit/issues/486)) ([a907e6e](https://github.com/TrigenSoftware/nano_kit/commit/a907e6e2af82136032c22eca96b8109d8e1768eb))
* **router:** rewrite the package to be smaller and faster ([#493](https://github.com/TrigenSoftware/nano_kit/issues/493)) ([91217e6](https://github.com/TrigenSoftware/nano_kit/commit/91217e6ba7cf13e5343a12eaafbf463c95541205))

### Bug Fixes

* **oxlint-plugin:** report `localStored`, `sessionStored` and `broadcasted` at the top level of a module ([#488](https://github.com/TrigenSoftware/nano_kit/issues/488)) ([7d73379](https://github.com/TrigenSoftware/nano_kit/commit/7d733792810483de49ec43d8f401fc8a7277ca29))
* **store:** stop the stores when a codec fails in `dehydrate()` ([#495](https://github.com/TrigenSoftware/nano_kit/issues/495)) ([347566e](https://github.com/TrigenSoftware/nano_kit/commit/347566ed7c320dce145d2645d9b1372cf674de70))
* **testing:** support hono v5 ([#499](https://github.com/TrigenSoftware/nano_kit/issues/499)) ([f4fc09a](https://github.com/TrigenSoftware/nano_kit/commit/f4fc09afb6cf41bdd4d5d678ca6b66cd8d065596))

### Performance Improvements

* **kida:** free the data of an unmounted store without waiting for the delay ([#494](https://github.com/TrigenSoftware/nano_kit/issues/494)) ([b1ca49d](https://github.com/TrigenSoftware/nano_kit/commit/b1ca49d914ce2e214164569e4932469731f7da62))
* **ssr:** write the dehydrated state and the head tags faster ([#496](https://github.com/TrigenSoftware/nano_kit/issues/496)) ([306d7f5](https://github.com/TrigenSoftware/nano_kit/commit/306d7f5b1f7ae09df1226546a3339f15a91de10d))

## [5.7.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.6.1...v5.7.0) (2026-12-17)

### Features

* **router,next-router,svelte-kit:** add `reload` to load the page again as a whole document ([#490](https://github.com/TrigenSoftware/nano_kit/issues/490)) ([baddfe8](https://github.com/TrigenSoftware/nano_kit/commit/baddfe87e671bf48c4277cb05384f8b45ed43cb5))

## [5.6.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.6.0...v5.6.1) (2026-12-16)

### Bug Fixes

* **intl:** do not warn that a `format()` message inside another format is missing from the translations ([#482](https://github.com/TrigenSoftware/nano_kit/issues/482)) ([a700aa5](https://github.com/TrigenSoftware/nano_kit/commit/a700aa5e57ef9fa21b129002c961fe8a9765a7b2))
* **react-form,preact-form,svelte-form:** focus an invalid control that stands outside its form element ([#483](https://github.com/TrigenSoftware/nano_kit/issues/483)) ([7c203b8](https://github.com/TrigenSoftware/nano_kit/commit/7c203b8e8b439690057661c009340bb07ade1e27))

## [5.6.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.5.0...v5.6.0) (2026-12-16)

### Features

* **intl:** let the function of `wrap()` declare the values its message takes ([#479](https://github.com/TrigenSoftware/nano_kit/issues/479)) ([a26e334](https://github.com/TrigenSoftware/nano_kit/commit/a26e33470ddf4fa263c3158999b06a619b27ef66))

### Bug Fixes

* **ssr:** show the failed page when the code of the first page fails to load ([#481](https://github.com/TrigenSoftware/nano_kit/issues/481)) ([f34eef2](https://github.com/TrigenSoftware/nano_kit/commit/f34eef20c80ca6f8e1d400bd023e79fcf4ded45c))

## [5.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.4.0...v5.5.0) (2026-12-15)

### Features

* **intl:** accept per-call options in `format` and `choose` ([#474](https://github.com/TrigenSoftware/nano_kit/issues/474)) ([0935db0](https://github.com/TrigenSoftware/nano_kit/commit/0935db0c6579fb77a30e490aaa893d451e9f3fa4)), closes [#469](https://github.com/TrigenSoftware/nano_kit/issues/469)
* **intl:** add `displayname` for localized names of currencies, regions, languages and scripts ([#473](https://github.com/TrigenSoftware/nano_kit/issues/473)) ([12fcf11](https://github.com/TrigenSoftware/nano_kit/commit/12fcf11adc29f716e464a113e7c42629b1b5585e)), closes [#470](https://github.com/TrigenSoftware/nano_kit/issues/470)
* **router,react-router,preact-router,svelte-router:** add `blocker` and `useBlocker` to ask about unsaved changes before leaving a page ([#478](https://github.com/TrigenSoftware/nano_kit/issues/478)) ([0102075](https://github.com/TrigenSoftware/nano_kit/commit/0102075de223b7594633f77c21f9892228d07531))

### Bug Fixes

* **form,react-form,preact-form,svelte-form:** keep server errors when focus leaves a field ([#476](https://github.com/TrigenSoftware/nano_kit/issues/476)) ([19699ab](https://github.com/TrigenSoftware/nano_kit/commit/19699abc728c42246cfb3c3e02318aecbc5ebf51)), closes [#472](https://github.com/TrigenSoftware/nano_kit/issues/472)
* **intl:** replace missing values in `params` with an empty string ([#471](https://github.com/TrigenSoftware/nano_kit/issues/471)) ([f4f0e61](https://github.com/TrigenSoftware/nano_kit/commit/f4f0e612a20df3ecac93bd0fee9091bbdf5c15f8)), references [#470](https://github.com/TrigenSoftware/nano_kit/issues/470)

## [5.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.3.0...v5.4.0) (2026-12-08)

### Features

* **form:** add `unmark` to drop what the checks found and keep the values ([#467](https://github.com/TrigenSoftware/nano_kit/issues/467)) ([4a775f8](https://github.com/TrigenSoftware/nano_kit/commit/4a775f816aad0a3f22b6c71d8aa2eb7685935907))

## [5.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.2.1...v5.3.0) (2026-12-08)

### Features

* **form:** add `refused` to give a field the error a submit's handler throws ([#465](https://github.com/TrigenSoftware/nano_kit/issues/465)) ([df2ba1d](https://github.com/TrigenSoftware/nano_kit/commit/df2ba1de543fa2fa053481eed8747c919f39c658))

## [5.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.2.0...v5.2.1) (2026-12-07)

### Bug Fixes

* **form:** keep what validators read in use while the errors are read ([#462](https://github.com/TrigenSoftware/nano_kit/issues/462)) ([c6c9ad2](https://github.com/TrigenSoftware/nano_kit/commit/c6c9ad2095be5ab23579f511016e5dccf8893432))

## [5.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.2...v5.2.0) (2026-12-07)

### Features

* **react-form,preact-form,svelte-form:** call `onSuccess` once a submit of the form element has passed ([#460](https://github.com/TrigenSoftware/nano_kit/issues/460)) ([19ce301](https://github.com/TrigenSoftware/nano_kit/commit/19ce301725253875b57ab16cb94fe165b6f9db82))

### Bug Fixes

* **oxlint-plugin:** let `onStart` and `onStop` pass in the code of an app ([#459](https://github.com/TrigenSoftware/nano_kit/issues/459)) ([5b69033](https://github.com/TrigenSoftware/nano_kit/commit/5b69033a936288ffaa562af99debfe499a15b42f))

## [5.1.2](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.1...v5.1.2) (2026-12-07)

### Bug Fixes

* **react-form,preact-form,svelte-form,oxlint-plugin:** leave the wait to the view without `aria-busy`, check a field as focus leaves its control, bind a field of a union of strings to a select ([#457](https://github.com/TrigenSoftware/nano_kit/issues/457)) ([a60529a](https://github.com/TrigenSoftware/nano_kit/commit/a60529a040cb58fb42bc87d360a84ec598dc851a))

## [5.1.1](https://github.com/TrigenSoftware/nano_kit/compare/v5.1.0...v5.1.1) (2026-12-07)

### Bug Fixes

* **oxlint-plugin:** switch the rules off in the config of Storybook, as in stories ([#455](https://github.com/TrigenSoftware/nano_kit/issues/455)) ([65c89b6](https://github.com/TrigenSoftware/nano_kit/commit/65c89b66dc6139d3564c45b95a74f5f3fa5f09cf))

## [5.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v5.0.0...v5.1.0) (2026-12-06)

### Features

* **form:** introduce forms as stores, with fields, validators and a submit that checks them ([#437](https://github.com/TrigenSoftware/nano_kit/issues/437)) ([9f56669](https://github.com/TrigenSoftware/nano_kit/commit/9f56669e4c51d9d2cdd28cd406063a4777141655))
* **oxlint-plugin:** introduce lint rules and presets that catch the mistakes of apps on Nano Kit ([#453](https://github.com/TrigenSoftware/nano_kit/issues/453)) ([a9b1f0b](https://github.com/TrigenSoftware/nano_kit/commit/a9b1f0bf6d2d8dc450a563ab7864c1f41c2aea02))
* **platform-web,ssr:** add `ForwardedHeaders$` to send the address of the reader on with the requests of server rendering ([#454](https://github.com/TrigenSoftware/nano_kit/issues/454)) ([f574230](https://github.com/TrigenSoftware/nano_kit/commit/f5742307882476f4eb3805c922ef4eeedfaf8dab)), closes [#450](https://github.com/TrigenSoftware/nano_kit/issues/450)
* **preact-form:** introduce hooks that bind forms to Preact components ([#439](https://github.com/TrigenSoftware/nano_kit/issues/439)) ([d5ef7f1](https://github.com/TrigenSoftware/nano_kit/commit/d5ef7f1d79ba4c16a909ee152e0539019504fcce))
* **query:** add `unwrap` to turn a call of a mutation into a promise that rejects with its error ([#436](https://github.com/TrigenSoftware/nano_kit/issues/436)) ([178add0](https://github.com/TrigenSoftware/nano_kit/commit/178add00d45f9eab5002350986c5786dd4200c4e))
* **react-form:** introduce hooks that bind forms to React components ([#438](https://github.com/TrigenSoftware/nano_kit/issues/438)) ([eb7f6f2](https://github.com/TrigenSoftware/nano_kit/commit/eb7f6f2edc4f7601c664f00e5654a929590aa462))
* **router,ssr,react-router,preact-router,svelte-router:** add `failed` to show a page in place of a page that fails to load or to render on the server ([#446](https://github.com/TrigenSoftware/nano_kit/issues/446)) ([b950183](https://github.com/TrigenSoftware/nano_kit/commit/b95018387dc4d54d6df15a98348d0dad884f8cc3))
* **svelte-form:** introduce functions that bind forms to Svelte components ([#440](https://github.com/TrigenSoftware/nano_kit/issues/440)) ([830f360](https://github.com/TrigenSoftware/nano_kit/commit/830f3606c57df586e1b7c55a9cd9a38389cd14c7))

### Bug Fixes

* **ssr:** remove the server exports of Svelte pages from the client build ([#451](https://github.com/TrigenSoftware/nano_kit/issues/451)) ([f5cd1d9](https://github.com/TrigenSoftware/nano_kit/commit/f5cd1d9bf413252009edb3e09bbc5b2f9d5ea63b))

## [5.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.2...v5.0.0) (2026-11-25)

### ⚠ BREAKING CHANGES

* **svelte-kit:** `@sveltejs/kit` 2.27 or later is required. `setDehydrationContext` returns
  nothing and `setHydrationContext` has no `fromRef` option: the root layout load no longer
  returns a context reference, and `setHydrationContext()` in the root layout takes the context
  its loads filled.

### Features

* **platform-web:** add `localeCodec` and `selectLocale` to keep a locale from a request to the supported ones ([#429](https://github.com/TrigenSoftware/nano_kit/issues/429)) ([34236ed](https://github.com/TrigenSoftware/nano_kit/commit/34236ed8b3f93918da356db01837bbdf02bd7e58))

### Bug Fixes

* **intl:** fill every placeholder of `params` in one pass, so a value is never filled again ([#425](https://github.com/TrigenSoftware/nano_kit/issues/425)) ([39487e0](https://github.com/TrigenSoftware/nano_kit/commit/39487e0018e0387c1ea534a3b657b0663f440129))
* **intl:** find the tags of a `rich` message before its values go in ([#426](https://github.com/TrigenSoftware/nano_kit/issues/426)) ([234ae88](https://github.com/TrigenSoftware/nano_kit/commit/234ae8837bd1379323d558c4f92cafabb2826451))
* **intl:** take no inherited property for a case of `match` or `plural` ([#431](https://github.com/TrigenSoftware/nano_kit/issues/431)) ([e234969](https://github.com/TrigenSoftware/nano_kit/commit/e234969b740e202a19cd5a04a7358d499d13e5e7))
* **platform-web:** keep storage and broadcast helpers inert on the server ([#424](https://github.com/TrigenSoftware/nano_kit/issues/424)) ([a76f77f](https://github.com/TrigenSoftware/nano_kit/commit/a76f77fcf0f1d7d5a9923969feb96641c62a77a6))
* **platform-web:** throw at the call of `VirtualCookieStore` `set` and `delete`, so a rejected cookie fails its request, not the process ([#423](https://github.com/TrigenSoftware/nano_kit/issues/423)) ([3822bdb](https://github.com/TrigenSoftware/nano_kit/commit/3822bdbb19ebe3e1d0b4e2c7be8c3fef1bcb84d0))
* **query:** stop `abortable` from leaving a rejection nobody handles ([#427](https://github.com/TrigenSoftware/nano_kit/issues/427)) ([d8dcc57](https://github.com/TrigenSoftware/nano_kit/commit/d8dcc57cfba9541e6ab9b433826e0b3670350e58))
* **router,ssr:** keep a href built from a location a path of the current site ([#422](https://github.com/TrigenSoftware/nano_kit/issues/422)) ([87eb914](https://github.com/TrigenSoftware/nano_kit/commit/87eb9145368fa2eb12c16867d5f97e3afbc4b074))
* **svelte-kit:** keep the context of a request in its locals, so nothing of the request outlives it ([#421](https://github.com/TrigenSoftware/nano_kit/issues/421)) ([2fd4c21](https://github.com/TrigenSoftware/nano_kit/commit/2fd4c21bcb1bbb666d5bcdc89db06a6a259ca156))
* **svelte:** give a store its value once on the server instead of mounting it ([#428](https://github.com/TrigenSoftware/nano_kit/issues/428)) ([35cb5a4](https://github.com/TrigenSoftware/nano_kit/commit/35cb5a4ee61f9f76ffa2cb7b7137a63b779f5c3b))

## [4.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.1...v4.2.2) (2026-11-24)

### Bug Fixes

* **agera:** unmount a signal whose own mount effect reads it through computeds ([#406](https://github.com/TrigenSoftware/nano_kit/issues/406)) ([d93ca12](https://github.com/TrigenSoftware/nano_kit/commit/d93ca12d0895db05627f1aa4dec1e5661d5db644))
* **deps:** update dependency @astrojs/starlight to ^0.43.0 ([#372](https://github.com/TrigenSoftware/nano_kit/issues/372)) ([7044c13](https://github.com/TrigenSoftware/nano_kit/commit/7044c136c1887327226bdaff6747c34afaf5d30f))
* **kida,router,ssr:** leave out a boolean head attribute that is `false` ([#409](https://github.com/TrigenSoftware/nano_kit/issues/409)) ([4462459](https://github.com/TrigenSoftware/nano_kit/commit/4462459b9e066d590701980c4657d5207dd02639))
* **platform-web:** reject a cookie name or value that `cookieStore` rejects in the browser ([#415](https://github.com/TrigenSoftware/nano_kit/issues/415)) ([346eb06](https://github.com/TrigenSoftware/nano_kit/commit/346eb0650c18142be65a7396d5ca3b9fb307feb7))
* **router,platform-web:** read the request path as the browser does and never fail on a malformed one ([#411](https://github.com/TrigenSoftware/nano_kit/issues/411)) ([93e9bd7](https://github.com/TrigenSoftware/nano_kit/commit/93e9bd7bc66dddfa799a68012e6a4954457f789d))
* **router:** stop SSR from leaking memory on a lazy page outside of layouts and from failing on a page without `Stores$` or `Head$` ([#410](https://github.com/TrigenSoftware/nano_kit/issues/410)) ([a2e7eac](https://github.com/TrigenSoftware/nano_kit/commit/a2e7eac3507d0d3acb2b38f0f485b12d3242dc41))
* **ssr:** close head scripts with an end tag and escape `</script` and `<!--` in their code ([#408](https://github.com/TrigenSoftware/nano_kit/issues/408)) ([731ba7f](https://github.com/TrigenSoftware/nano_kit/commit/731ba7fc41c089f4828ddbeda4211dc54d5d082e))
* **ssr:** move the Vite manifest out of the files that a static server serves ([#414](https://github.com/TrigenSoftware/nano_kit/issues/414)) ([ddc62d0](https://github.com/TrigenSoftware/nano_kit/commit/ddc62d092a492fed6444b39a552c3949ffcb5f29))
* **ssr:** read the dehydrated state with `JSON.parse`, so a `__proto__` key stays a key on the client ([#413](https://github.com/TrigenSoftware/nano_kit/issues/413)) ([43b925c](https://github.com/TrigenSoftware/nano_kit/commit/43b925cc05aa2eba7ef61563e07b2a2cf4539c34))
* **ssr:** throw on a redirect that dot segments turn into a path to another host ([#412](https://github.com/TrigenSoftware/nano_kit/issues/412)) ([60decb4](https://github.com/TrigenSoftware/nano_kit/commit/60decb433171618d9da9f4ba4a160a8e9dfd9d33))

## [4.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v4.2.0...v4.2.1) (2026-11-24)

### Bug Fixes

* **ssr,react-ssr:** keep the ids of `useId` the same on the server and the client ([#404](https://github.com/TrigenSoftware/nano_kit/issues/404)) ([c8dff98](https://github.com/TrigenSoftware/nano_kit/commit/c8dff9846d673faacf99318d6460e2b456ccafdf))

## [4.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.1.0...v4.2.0) (2026-11-23)

### Features

* **intl:** pass the values of the call to the tag handlers of `rich` and `markup` ([#400](https://github.com/TrigenSoftware/nano_kit/issues/400)) ([9c1f3be](https://github.com/TrigenSoftware/nano_kit/commit/9c1f3be6055594a423b0c27d128b00d2722be0a2))

## [4.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v4.0.0...v4.1.0) (2026-11-22)

### Features

* **intl:** let `rich` and `markup` take `plural` and `match` as the preformat ([#398](https://github.com/TrigenSoftware/nano_kit/issues/398)) ([af500ff](https://github.com/TrigenSoftware/nano_kit/commit/af500ffbd5f77d866e8de0b469bc40f387c0bbeb))

## [4.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.3.1...v4.0.0) (2026-11-20)

### ⚠ BREAKING CHANGES

* **router,react-router,preact-router,svelte-router,next-router,svelte-kit:** `Navigation.length`, the `canGoBack` function and the `CanGoBack$` token are
  removed. Read `navigation.$canGoBack()` instead, or `inject(Navigation$).$canGoBack` in a
  store, and give a custom `Navigation` a `$canGoBack` accessor instead of `length`.

### Bug Fixes

* **router,react-router,preact-router,svelte-router,next-router,svelte-kit:** tell whether going back stays in the app with `navigation.$canGoBack` ([#396](https://github.com/TrigenSoftware/nano_kit/issues/396)) ([7c22308](https://github.com/TrigenSoftware/nano_kit/commit/7c223089c84aacb70bb314af6e3f048d60df0e7e))

## [3.3.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.3.0...v3.3.1) (2026-11-18)

### Bug Fixes

* **ssr:** keep `storybook build` working when the vite plugin is in the config ([#393](https://github.com/TrigenSoftware/nano_kit/issues/393)) ([a0ca4b7](https://github.com/TrigenSoftware/nano_kit/commit/a0ca4b7247eff43db23cdcef34b44157212d4943))

## [3.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.5...v3.3.0) (2026-11-18)

### Features

* **testing:** introduce testing tools with a virtual backend for stories, tests and demos ([#391](https://github.com/TrigenSoftware/nano_kit/issues/391)) ([12265c9](https://github.com/TrigenSoftware/nano_kit/commit/12265c9bbf327d53f5df27705346441a928625dc))

## [3.2.5](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.4...v3.2.5) (2026-11-17)

### Bug Fixes

* **router,next-router,svelte-kit:** go back on `replace` to the URL of the previous entry instead of duplicating it ([#389](https://github.com/TrigenSoftware/nano_kit/issues/389)) ([5387184](https://github.com/TrigenSoftware/nano_kit/commit/53871846fa591293c74f809e5834ccb3056c8a5a))

## [3.2.4](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.3...v3.2.4) (2026-11-16)

### Bug Fixes

* **router:** keep `syncHead` working when a value of a head tag has a line break or a backslash ([#387](https://github.com/TrigenSoftware/nano_kit/issues/387)) ([b74b850](https://github.com/TrigenSoftware/nano_kit/commit/b74b850cf4218c84c09542c5904b09f7e85ea6d2))

## [3.2.3](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.2...v3.2.3) (2026-11-16)

### Bug Fixes

* **router,ssr:** rename the `Status$` page export to `StatusCode$` ([#385](https://github.com/TrigenSoftware/nano_kit/issues/385)) ([224a300](https://github.com/TrigenSoftware/nano_kit/commit/224a300ff10d3765d0cf0b9d147628ce95c5a6fe))

## [3.2.2](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.1...v3.2.2) (2026-11-16)

### Bug Fixes

* **ssr:** remove `Stores$` that only lists injected stores from the client build ([#383](https://github.com/TrigenSoftware/nano_kit/issues/383)) ([af85123](https://github.com/TrigenSoftware/nano_kit/commit/af851239a86e3882a2c6d46fcaca8efee5b9cc26))

## [3.2.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.2.0...v3.2.1) (2026-11-16)

### What's new

- Every package is released together, so each one accepts the latest versions of the others.

### Upgrading

- Update all `@nano_kit/*` packages, `kida` and `agera` to `3.2.1` at once.

## [3.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.1.0...v3.2.0) (2026-11-16)

### Features

* **router,ssr:** add `Status$` to set the response status of a page by its loaded data ([#381](https://github.com/TrigenSoftware/nano_kit/issues/381)) ([990459a](https://github.com/TrigenSoftware/nano_kit/commit/990459abfa200107f80a5b0886b59529b96cb0de))

### Bug Fixes

* **ssr:** pre-bundle the app's dependencies when the dev server starts ([#379](https://github.com/TrigenSoftware/nano_kit/issues/379)) ([6a51edd](https://github.com/TrigenSoftware/nano_kit/commit/6a51edd417799a2199e6a41f4074798ade2dae54))

## [3.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v3.0.1...v3.1.0) (2026-11-14)

### Features

* **router:** replace a layout's `meta` with the page's `meta` of the same `name` or `property` ([#377](https://github.com/TrigenSoftware/nano_kit/issues/377)) ([ba3b5bd](https://github.com/TrigenSoftware/nano_kit/commit/ba3b5bd11ca87511ab067987e0cafcfa0bd41f4f))

### Bug Fixes

* **router,react-router,preact-router,svelte-router:** accept a `notFound()` page in a layout of its own ([#375](https://github.com/TrigenSoftware/nano_kit/issues/375)) ([fa21e7c](https://github.com/TrigenSoftware/nano_kit/commit/fa21e7c56d22a2fb1000b6b64c20619abc651a61))

## [3.0.1](https://github.com/TrigenSoftware/nano_kit/compare/v3.0.0...v3.0.1) (2026-11-14)

### Bug Fixes

* **platform-web:** match `browserLocale()` by language, so `ro-RO` resolves to `ro` and `pt-PT` to `pt-BR` ([#373](https://github.com/TrigenSoftware/nano_kit/issues/373)) ([617df34](https://github.com/TrigenSoftware/nano_kit/commit/617df34c32913054f579b4d4cdfa191d6348ae03))

## [3.0.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.10.1...v3.0.0) (2026-11-13)

### ⚠ BREAKING CHANGES

* **query:** `encodeEntry`, `decodeEntry`, `encodeEntryData`, `decodeEntryData`,
  `encodeEntryDetails` and `decodeEntryDetails` are no longer exported. `ClientContext` has no
  `handleError()` method, its `codec` is `undefined` until the `codec()` setting sets it, and its
  `settled()` takes the revision of the request as a required argument.
* **query:** `keys()`, which iterates over every registered cache key builder, is
  renamed to `eachKeyBuilder()`, and `keys` now names the client extension that adds
  `eachKey()`: `keys(Key => invalidate(Key))` becomes `eachKeyBuilder(Key => invalidate(Key))`.
* **agera,kida:** `MaybeAccessorValue` is removed from `agera`, use `SignalishValue`.
  `ValueOrAccessor`, `AnyValueOrAccessor`, `ValueOrSignal` and `ValueOrWritableSignal` are
  removed from `kida`, and with it from `@nano_kit/store`, which re-exports it: use
  `Signalish` and `AnySignalish`, or `T | WritableSignal<T>` where only a writable signal fits.
* **query:** `QueryClientContext` takes the type of the query parameters first,
  `QueryClientContext<P, R>`, so a setting typed as `QueryClientContext<T>` becomes
  `QueryClientContext<unknown[], T>`.
* **query:** after the last page, `next` of the infinite data is `undefined`, as its type
  says, rather than the falsy value that `next` returned. Read `more` to tell whether there is
  a next page.
* **intl:** for a message function, like one of `params`, `plural` or `match`, the
  function of `wrap()` receives `(message, values, locale)`, not `(values, message, locale)`:
  `(place, message) => message(place)` becomes `(message, place) => message(place)`. The
  value form keeps `(message, locale)`.
* **query:** the tuple of `infinite()` gets `$nextError` and `$nextLoading` after
  `$loading`, so `$key` moves from the fifth place to the seventh.

### Features

* **agera,kida:** drop the type aliases deprecated by the `Signalish` rename ([#356](https://github.com/TrigenSoftware/nano_kit/issues/356)) ([2568ccb](https://github.com/TrigenSoftware/nano_kit/commit/2568ccb127915715f6859ed0e91bc105292fdbb4)), references [#210](https://github.com/TrigenSoftware/nano_kit/issues/210)
* **intl:** pass the message to the function of `wrap()` before the values of its call ([#357](https://github.com/TrigenSoftware/nano_kit/issues/357)) ([daff68b](https://github.com/TrigenSoftware/nano_kit/commit/daff68b0bca751bc559ab26200d2023e0da3eea7))
* **query:** add `$nextError` and `$nextLoading` of the next page to `infinite()` ([#362](https://github.com/TrigenSoftware/nano_kit/issues/362)) ([42b5070](https://github.com/TrigenSoftware/nano_kit/commit/42b507070d0f2f36776ea7bff973d778868e7c5e))
* **query:** add `hold()` to show the data of the previous key while the next one loads ([#361](https://github.com/TrigenSoftware/nano_kit/issues/361)) ([681ffcf](https://github.com/TrigenSoftware/nano_kit/commit/681ffcf5c57bed65cd0aa08b48ec19cc636d4a8e))
* **query:** let `entities()` take the entity id from the query parameters to show the entity before the query has its own data ([#363](https://github.com/TrigenSoftware/nano_kit/issues/363)) ([bd6948a](https://github.com/TrigenSoftware/nano_kit/commit/bd6948ad009e24acd6bb4dc76543580c4cc7abcc))
* **query:** pick the cached keys of a builder by their parameters with the `keys()` extension, and rename the old `keys()` to `eachKeyBuilder()` ([#355](https://github.com/TrigenSoftware/nano_kit/issues/355)) ([87970c1](https://github.com/TrigenSoftware/nano_kit/commit/87970c1d98487b6ed201131fdaec2b5fb4c930a4))
* **query:** rename `hold()` to `preserve()` before its first release ([#364](https://github.com/TrigenSoftware/nano_kit/issues/364)) ([716671a](https://github.com/TrigenSoftware/nano_kit/commit/716671a4c91ecb25aba0e25a2eef065b66492766)), references [#361](https://github.com/TrigenSoftware/nano_kit/issues/361)
* **query:** skip a query while a parameter wrapped in `required()` has no value ([#360](https://github.com/TrigenSoftware/nano_kit/issues/360)) ([a5fa5f5](https://github.com/TrigenSoftware/nano_kit/commit/a5fa5f53505fd95f33b9fb01418d8fd38fbb4062))
* **query:** stop exporting the entry codec helpers and trim the client context ([#369](https://github.com/TrigenSoftware/nano_kit/issues/369)) ([ca3a622](https://github.com/TrigenSoftware/nano_kit/commit/ca3a6225ad2a5a3c878feef371c0678ab76d6086))

### Bug Fixes

* **query:** ask again in the browser for a key the server was still loading ([#351](https://github.com/TrigenSoftware/nano_kit/issues/351)) ([6d74bab](https://github.com/TrigenSoftware/nano_kit/commit/6d74babca5970f7af82ea1d8f278b87dce57e31f))
* **query:** ask for a failed key again when it is read again ([#350](https://github.com/TrigenSoftware/nano_kit/issues/350)) ([ec69fef](https://github.com/TrigenSoftware/nano_kit/commit/ec69fef08e722db65eeb61d58e372347cc37a75a))
* **query:** keep cache writes made while `fetchNext` loads a page ([#346](https://github.com/TrigenSoftware/nano_kit/issues/346)) ([646ee41](https://github.com/TrigenSoftware/nano_kit/commit/646ee4193e96ee66ef537f7b8d298422fe2622f2))
* **query:** keep data written with `$data` while a key loads for the first time ([#349](https://github.com/TrigenSoftware/nano_kit/issues/349)) ([bd46da4](https://github.com/TrigenSoftware/nano_kit/commit/bd46da4cf8a660eef9a52b95b8f7eac8c429a5d3))
* **query:** keep entity updates when `fetchNext` loads a page ([#347](https://github.com/TrigenSoftware/nano_kit/issues/347)) ([a3dd4e1](https://github.com/TrigenSoftware/nano_kit/commit/a3dd4e12d6016d89165c3f69c1fb6a6b9437d7f1))
* **query:** keep the data and the loaded pages when `retryOnError` retries ([#354](https://github.com/TrigenSoftware/nano_kit/issues/354)) ([4783420](https://github.com/TrigenSoftware/nano_kit/commit/47834204447c063df308b48b4179e4763ff98c67))
* **query:** keep the falsy values that `next` of `infinite()` returns out of the cursor type ([#358](https://github.com/TrigenSoftware/nano_kit/issues/358)) ([b5518ba](https://github.com/TrigenSoftware/nano_kit/commit/b5518bad0587e89f65b1fb84d77d95b9b871e629))
* **query:** refetch every loaded page when an infinite query is revalidated ([#353](https://github.com/TrigenSoftware/nano_kit/issues/353)) ([023aaaf](https://github.com/TrigenSoftware/nano_kit/commit/023aaaff14ec7857476b85fa3183e454914c3f8e))
* **query:** revalidate every query that shares a condition of `revalidateOn()` when the client has conditions too ([#365](https://github.com/TrigenSoftware/nano_kit/issues/365)) ([839480d](https://github.com/TrigenSoftware/nano_kit/commit/839480d3e828241f7b0ccc5d592cf41485747a4b))

### Performance Improvements

* **query:** drop dead checks and single-use helpers from the core and the settings ([#368](https://github.com/TrigenSoftware/nano_kit/issues/368)) ([d5274bb](https://github.com/TrigenSoftware/nano_kit/commit/d5274bb92f2cb7fcc9f3db7728d5adaccf8af0b1))
* **query:** shrink `indexedDbStorage()` and delete a shard with one request ([#367](https://github.com/TrigenSoftware/nano_kit/issues/367)) ([ca2b09c](https://github.com/TrigenSoftware/nano_kit/commit/ca2b09c87f360622e3dbf38cc8f91b40872888c9))
* **query:** shrink `query()`, `infinite()` and `operation()` by sharing their mount logic ([#366](https://github.com/TrigenSoftware/nano_kit/issues/366)) ([39e0b5c](https://github.com/TrigenSoftware/nano_kit/commit/39e0b5c8303379a8b3e699863ba7d348757bedae))

## [2.10.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.10.0...v2.10.1) (2026-11-08)

### Bug Fixes

* **router:** keep the title announcer from making a short page scroll ([#344](https://github.com/TrigenSoftware/nano_kit/issues/344)) ([79ebcd6](https://github.com/TrigenSoftware/nano_kit/commit/79ebcd6981cca009b17e62aef90ec9b025f5fc33))

## [2.10.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.9.0...v2.10.0) (2026-11-06)

### Features

* **query:** add `restore` and `restorePages` to undo `drop` ([#342](https://github.com/TrigenSoftware/nano_kit/issues/342)) ([22be0e7](https://github.com/TrigenSoftware/nano_kit/commit/22be0e72501e0719333bfc11ee786931c2411306))

## [2.9.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.8.0...v2.9.0) (2026-11-06)

### Features

* **query:** add `undo` to `$data` to revert only its own change ([#337](https://github.com/TrigenSoftware/nano_kit/issues/337)) ([4adf879](https://github.com/TrigenSoftware/nano_kit/commit/4adf8798ab979a4a72f8119e48363ceef08d1aa6))

### Bug Fixes

* **intl:** let `params` format the value of `plural` and `match` ([#341](https://github.com/TrigenSoftware/nano_kit/issues/341)) ([dbec84c](https://github.com/TrigenSoftware/nano_kit/commit/dbec84c7b05cfa9b92d48d732f09a8739c671830))
* **query:** revert every entry of a shard to its own data ([#338](https://github.com/TrigenSoftware/nano_kit/issues/338)) ([cc54815](https://github.com/TrigenSoftware/nano_kit/commit/cc54815c9d55a7dc097e60a1ad39acda418a76e5))

## [2.8.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.7.0...v2.8.0) (2026-11-05)

### Features

* **query:** add `previous` to run requests one after another ([#334](https://github.com/TrigenSoftware/nano_kit/issues/334)) ([657f856](https://github.com/TrigenSoftware/nano_kit/commit/657f856b38767cf3505c0bfd3c177cf3759ccf19))
* **router:** support route parameters with listed values like `:tab(posts|plants)?` ([#336](https://github.com/TrigenSoftware/nano_kit/issues/336)) ([fbc8caf](https://github.com/TrigenSoftware/nano_kit/commit/fbc8caf50c5fcb629b894a7011140cec2bd1afe4))

## [2.7.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.6.0...v2.7.0) (2026-11-05)

### Features

* **intl:** add `choose` to render a value with the format a function picks ([#333](https://github.com/TrigenSoftware/nano_kit/issues/333)) ([f31147e](https://github.com/TrigenSoftware/nano_kit/commit/f31147eb9246b0092b3e9a7fcd0d93497ce2dd1d))
* **intl:** fill values into rich and markup messages through a preformat ([#331](https://github.com/TrigenSoftware/nano_kit/issues/331)) ([ae0b7cf](https://github.com/TrigenSoftware/nano_kit/commit/ae0b7cf0de88d092ccddc431bacda5ee8ca2c165))

## [2.6.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.5.0...v2.6.0) (2026-11-02)

### Features

* **agera:** add `createLazyScope` to make an empty deferred scope ([#329](https://github.com/TrigenSoftware/nano_kit/issues/329)) ([c54a72a](https://github.com/TrigenSoftware/nano_kit/commit/c54a72af1b20b84704e350d1a5668f814dd25d47))

## [2.5.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.2...v2.5.0) (2026-11-01)

### Features

* **agera:** add `createTracker` and `track` to collect what a function reads ([#322](https://github.com/TrigenSoftware/nano_kit/issues/322)) ([d1083d2](https://github.com/TrigenSoftware/nano_kit/commit/d1083d228788225e9362b33a4d39564935297cf0))
* **agera:** export `pushActiveSub` and `popActiveSub` to enter a scope made before ([#323](https://github.com/TrigenSoftware/nano_kit/issues/323)) ([11bdabd](https://github.com/TrigenSoftware/nano_kit/commit/11bdabdc61d323b2eac7b2e35434754100ea73dd))
* **kida:** add `pendingTasks` to tell at once whether a signal has tasks to wait for ([#321](https://github.com/TrigenSoftware/nano_kit/issues/321)) ([3a1d53f](https://github.com/TrigenSoftware/nano_kit/commit/3a1d53f15f29e08bea243fb7e8f2a18f3ffaf124))

### Bug Fixes

* **agera:** run a compute that threw again on the next read ([#325](https://github.com/TrigenSoftware/nano_kit/issues/325)) ([96262ab](https://github.com/TrigenSoftware/nano_kit/commit/96262ab9a28f86a58ea436953d930eb987ffcabe))
* **agera:** stop an effect whose first run throws ([#326](https://github.com/TrigenSoftware/nano_kit/issues/326)) ([47c718a](https://github.com/TrigenSoftware/nano_kit/commit/47c718a3863c4278d75f0cbe50f6092e47ee7b30))

### Performance Improvements

* **agera:** keep one link from a scope to a signal it reads again ([#324](https://github.com/TrigenSoftware/nano_kit/issues/324)) ([e181e13](https://github.com/TrigenSoftware/nano_kit/commit/e181e1331d26c36cd2007224ed008c91ad54eb09))

## [2.4.2](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.1...v2.4.2) (2026-10-28)

### Bug Fixes

* **intl:** restore SSR with a query loader ([#319](https://github.com/TrigenSoftware/nano_kit/issues/319)) ([94a4332](https://github.com/TrigenSoftware/nano_kit/commit/94a43326df26542ff9797fa0d3cb8cf418dbec22))

## [2.4.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.4.0...v2.4.1) (2026-10-28)

### Bug Fixes

* **intl:** keep the previous locale until the next one loads ([#317](https://github.com/TrigenSoftware/nano_kit/issues/317)) ([99cdb19](https://github.com/TrigenSoftware/nano_kit/commit/99cdb197b73f34dc696feeffcfcf02c00878688d))

## [2.4.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.3.0...v2.4.0) (2026-10-27)

### Features

* **router,react-router,preact-router,svelte-router:** add the `Title$` token ([#315](https://github.com/TrigenSoftware/nano_kit/issues/315)) ([2a02c64](https://github.com/TrigenSoftware/nano_kit/commit/2a02c6411d33f00df06fcf43a4d2c9c4a91e8e75))

## [2.3.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.2.0...v2.3.0) (2026-10-27)

### Features

* **router,react-router,preact-router,svelte-router:** read and announce the page title ([#313](https://github.com/TrigenSoftware/nano_kit/issues/313)) ([06436c0](https://github.com/TrigenSoftware/nano_kit/commit/06436c036fc7f90323da6d9fc31154979ca18d4a))

## [2.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.1.0...v2.2.0) (2026-10-26)

### Features

* **intl:** add `wrap` to decide what a message renders ([#311](https://github.com/TrigenSoftware/nano_kit/issues/311)) ([2b556cc](https://github.com/TrigenSoftware/nano_kit/commit/2b556cc035b56562776bfd277a0339248ff84120))

## [2.1.0](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.1...v2.1.0) (2026-10-25)

### Features

* **agera:** export `createScope` to stop a deferred scope whose body threw ([#309](https://github.com/TrigenSoftware/nano_kit/issues/309)) ([6402337](https://github.com/TrigenSoftware/nano_kit/commit/6402337a7b23aaed2ed14f0b957ea6a75c8bee05))

## [2.0.1](https://github.com/TrigenSoftware/nano_kit/compare/v2.0.0...v2.0.1) (2026-10-21)

### Bug Fixes

* **devtools:** depend on the stable nanoviews and keep the panel off with a production core ([#304](https://github.com/TrigenSoftware/nano_kit/issues/304)) ([c599764](https://github.com/TrigenSoftware/nano_kit/commit/c599764f4d1292718e1f400b287e2df2972bd5cf))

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

* **store,query:** `$getMapKey`, `setMapKey`, `deleteMapKey`, `clearMap`, `subMapEvent`,
  `fireMapEvent`, `$$insert`, `$$clear`, `$$deleted` and the `SignalsMapEvent` and
  `SignalsMapEvents` types are removed from `@nano_kit/store`, and `SignalsMap` is a class to
  create with `new`, not a type over a plain `Map`. The `cache` of a query client context is
  a `ShardedSignalsMap`: its `has`, `set` and `delete` take a sharded key.
* **agera,kida:** `effect` no longer defers when created inside a deferred scope body: use
  `deferEffect` there. `subscribe`, `listen`, `observe` and `subscribeAny` no longer accept the
  `noDefer` argument.
* **kida,store,react,svelte-kit:** `InjectionContext` no longer extends `Map`: its values are in the public `deps`
  map, so `context.set(token, value)` becomes `context.deps.set(token, value)`. A dependency that
  is not provided is no longer created in the context that injects it first, and a context no
  longer takes a dependency from above when it overrides what that dependency reads.
* **intl:** `relativetime()` takes a moment, a date, a timestamp or a date string,
  instead of a count of units, and its `unit` option is gone, so a call that passes it no
  longer compiles. Format in one unit with `largestUnit` and `smallestUnit` set to it, and
  format a count of units with `Intl.RelativeTimeFormat` or a `plural()` message.
* **kida:** `resolved` hands values through verbatim - a falsy source value is data, not a
  reset to `undefined`: emptiness is expressed by `T` itself (e.g. `T | null`), and the input type
  drops the falsy arm.
* **kida,store:** an operator called with static operands returns the value, not an accessor.
  `concat` is removed, the `f` tag takes its place.
* the packages require Node.js 24 or newer.
* **kida,store,query:** the tasks pool is gone — `TasksPool$`, `TasksRunner$`, `tasksRunner`, `addTask`,
  `waitCurrentTasks` and `taskPromise` are removed, `waitTasks` takes a signal instead of a pool, and
  the `tasks()` and `ssr()` query settings are removed: `hydratable()` is the whole SSR setting.

### Features

* add development diagnostics with separate development and production builds ([#236](https://github.com/TrigenSoftware/nano_kit/issues/236)) ([39be996](https://github.com/TrigenSoftware/nano_kit/commit/39be99600aa5c5066b8eb5205431740986df3dee))
* **agera,kida,store:** add `uninspected` to keep the nodes of a listener out of `inspect`, and the old value to `UpdateEvent` ([#262](https://github.com/TrigenSoftware/nano_kit/issues/262)) ([83384ce](https://github.com/TrigenSoftware/nano_kit/commit/83384ce8e61f37d27bf8989df91c503f0ec3200e))
* **agera,kida:** add `deferEffect` for effects owned by a deferred scope ([#257](https://github.com/TrigenSoftware/nano_kit/issues/257)) ([12cb14b](https://github.com/TrigenSoftware/nano_kit/commit/12cb14b4ca39645dbd2899e8e2b79738d387c854))
* **agera:** add `inspect` to report graph events in the development build ([#237](https://github.com/TrigenSoftware/nano_kit/issues/237)) ([07e4290](https://github.com/TrigenSoftware/nano_kit/commit/07e4290790f7c2b75864fa0e82e2fa7acd0ed76c))
* **agera:** call the `inspect` listener with one event object ([#264](https://github.com/TrigenSoftware/nano_kit/issues/264)) ([f49ec73](https://github.com/TrigenSoftware/nano_kit/commit/f49ec734647dee7bd97ee3ffc908232e2f095ccb))
* **agera:** enclose the lifecycle listeners of a node between `FireEvent` and `FireEndEvent` ([#267](https://github.com/TrigenSoftware/nano_kit/issues/267)) ([ef084b7](https://github.com/TrigenSoftware/nano_kit/commit/ef084b7d898f21c70d96bec8702ffd490ff3cf15))
* **agera:** report the end of a run with `RunEndEvent`, and leave `oldValue` out of a first evaluation ([#265](https://github.com/TrigenSoftware/nano_kit/issues/265)) ([61186e0](https://github.com/TrigenSoftware/nano_kit/commit/61186e07a5f6e8ff77fb782c1d177b5534d4462a))
* **devtools,store:** add the DevTools panel ([#263](https://github.com/TrigenSoftware/nano_kit/issues/263)) ([bc1e51a](https://github.com/TrigenSoftware/nano_kit/commit/bc1e51a9c8e5979aa7813039c4e78bfd052bccc0))
* **intl:** accept a signal, an accessor or `null` as the value of a `format()` message ([#286](https://github.com/TrigenSoftware/nano_kit/issues/286)) ([4010477](https://github.com/TrigenSoftware/nano_kit/commit/4010477f8da7aa5de3e758a31a11c6bdc984934d))
* **intl:** make `relativetime()` take a moment and pick the unit by the distance ([#287](https://github.com/TrigenSoftware/nano_kit/issues/287)) ([cdf1238](https://github.com/TrigenSoftware/nano_kit/commit/cdf12388cc3cb310145cd5d1be1f43b0d1f8614f))
* **intl:** use a plain string translation for every plural form and match case ([#246](https://github.com/TrigenSoftware/nano_kit/issues/246)) ([82d45cf](https://github.com/TrigenSoftware/nano_kit/commit/82d45cfaf2c9008a6a1bc23841343eb25982c301))
* **kida,store,query:** attach tasks to the signals they fill ([#222](https://github.com/TrigenSoftware/nano_kit/issues/222)) ([841acd1](https://github.com/TrigenSoftware/nano_kit/commit/841acd12fcb3c2bd6c494f9ff47dfe998c962457))
* **kida,store,react,svelte-kit:** create a dependency in the deepest context that provides what it reads, and add `provideAs` ([#279](https://github.com/TrigenSoftware/nano_kit/issues/279)) ([5052174](https://github.com/TrigenSoftware/nano_kit/commit/50521746f15cd1e6641160784cbfa0b662319faf))
* **kida,store:** move `latest` from `kida` to `@nano_kit/store` ([#296](https://github.com/TrigenSoftware/nano_kit/issues/296)) ([f503e28](https://github.com/TrigenSoftware/nano_kit/commit/f503e2876e20f4bc78838a9c48f602d378a1c46a))
* **kida,store:** return a plain result from the operators when every operand is static ([#260](https://github.com/TrigenSoftware/nano_kit/issues/260)) ([3a8b32f](https://github.com/TrigenSoftware/nano_kit/commit/3a8b32f674e045cc42fd422803983f604b5cb4f9))
* **kida:** add `latest` for the value of the source that changed last ([#231](https://github.com/TrigenSoftware/nano_kit/issues/231)) ([84efaed](https://github.com/TrigenSoftware/nano_kit/commit/84efaed2453ab10542afad83958fdea2f709c899))
* **kida:** attach the `resolved` promise as a task and hand values through verbatim ([#223](https://github.com/TrigenSoftware/nano_kit/issues/223)) ([8fabbeb](https://github.com/TrigenSoftware/nano_kit/commit/8fabbeb80f6462ac32c90a8b1ac523c8086971e7))
* **kida:** export `child` to build custom child signals ([#250](https://github.com/TrigenSoftware/nano_kit/issues/250)) ([8794697](https://github.com/TrigenSoftware/nano_kit/commit/8794697145e338684cf90e91fc6ceb81eb4e9adb))
* **kida:** rename the template tag `f` to `text` ([505d947](https://github.com/TrigenSoftware/nano_kit/commit/505d9479b4d75b4008d11718606392322cec1e89))
* **preact,preact-router,preact-ssr:** support Preact 11 ([#302](https://github.com/TrigenSoftware/nano_kit/issues/302)) ([b05c190](https://github.com/TrigenSoftware/nano_kit/commit/b05c1904ff37d42c2f423107b412842e60ed0e78))
* require Node.js 24 ([#268](https://github.com/TrigenSoftware/nano_kit/issues/268)) ([c6ed062](https://github.com/TrigenSoftware/nano_kit/commit/c6ed0627e0e76785941ede1bb8f280c5d80896a0))
* **store,query:** replace the signals map functions with the `SignalsMap` and `IndexedSignalsMap` classes ([#261](https://github.com/TrigenSoftware/nano_kit/issues/261)) ([c062f06](https://github.com/TrigenSoftware/nano_kit/commit/c062f068a65f3869ec907175f0e1cc14e96d54a8))
* **svelte-kit:** support SvelteKit 3 ([#299](https://github.com/TrigenSoftware/nano_kit/issues/299)) ([b2c54bb](https://github.com/TrigenSoftware/nano_kit/commit/b2c54bbeea3f300acfc890173af43b42af507f4d))

### Bug Fixes

* **agera:** drop the development warning about a signal written inside a computed ([#266](https://github.com/TrigenSoftware/nano_kit/issues/266)) ([21e269b](https://github.com/TrigenSoftware/nano_kit/commit/21e269b0f4aab003f3559229d8146e3b67bfe8eb))
* **agera:** mount a mountable first read on a re-run of a computed that another computed reads ([#294](https://github.com/TrigenSoftware/nano_kit/issues/294)) ([df898de](https://github.com/TrigenSoftware/nano_kit/commit/df898de41257bf7b5725b88c8891157e7fb88d19))
* **agera:** queue `batch` and `trigger` writes onto a running flush instead of draining it ([#256](https://github.com/TrigenSoftware/nano_kit/issues/256)) ([d6afbdd](https://github.com/TrigenSoftware/nano_kit/commit/d6afbdd0dcd8dd02ecf8172698b9cca9f4d290c5))
* **deps:** update dependency @astrojs/starlight to ^0.42.0 ([#228](https://github.com/TrigenSoftware/nano_kit/issues/228)) ([bb5a65c](https://github.com/TrigenSoftware/nano_kit/commit/bb5a65c147f669f393df3cce0418b5c3d53dea00))
* **deps:** update dependency jotai to v3 ([#243](https://github.com/TrigenSoftware/nano_kit/issues/243)) ([a6c972f](https://github.com/TrigenSoftware/nano_kit/commit/a6c972f169bc0a1c759647f2ee5cd71e59b83225))
* **deps:** update dependency mobx to v7 ([#184](https://github.com/TrigenSoftware/nano_kit/issues/184)) ([5c3ff53](https://github.com/TrigenSoftware/nano_kit/commit/5c3ff533967b61a4e30ee6fc9a5205159ef0a902))
* **deps:** update dependency starlight-llms-txt to ^0.12.0 ([#258](https://github.com/TrigenSoftware/nano_kit/issues/258)) ([d52874c](https://github.com/TrigenSoftware/nano_kit/commit/d52874c7711b45eec97a59150fef4e086fae9dc6))
* **deps:** update dependency starlight-sidebar-topics to ^0.9.0 ([#232](https://github.com/TrigenSoftware/nano_kit/issues/232)) ([65da70d](https://github.com/TrigenSoftware/nano_kit/commit/65da70d2e54f82470146309d0a6aadb9aad798c9))
* **intl:** do not warn that a `format()` message is missing from the translations ([#285](https://github.com/TrigenSoftware/nano_kit/issues/285)) ([3c12504](https://github.com/TrigenSoftware/nano_kit/commit/3c1250469f147248e9268e8abfc4c72c6f610cf0))
* **intl:** require explicit options next to a fallback in the Intl formatters ([#245](https://github.com/TrigenSoftware/nano_kit/issues/245)) ([6b3d44e](https://github.com/TrigenSoftware/nano_kit/commit/6b3d44e26df8d26e455912c43ad6f47835b3ea0e))
* **kida:** keep `onMount` subscribed when a signal remounts within the unmount delay ([#229](https://github.com/TrigenSoftware/nano_kit/issues/229)) ([b911d4c](https://github.com/TrigenSoftware/nano_kit/commit/b911d4ce7657e67e47427f4863e0ab4b90212949))
* **kida:** type `record()` and `deepRecord()` of a `Signalish` source as readable ([#295](https://github.com/TrigenSoftware/nano_kit/issues/295)) ([ffe5453](https://github.com/TrigenSoftware/nano_kit/commit/ffe5453a8c64bc8b0b716988796000685ee6d839))
* **next-router:** let a nested `NextNavigationProvider` pick up search params below a prerenderable layout ([#242](https://github.com/TrigenSoftware/nano_kit/issues/242)) ([13a2eb3](https://github.com/TrigenSoftware/nano_kit/commit/13a2eb3f5b5f5f5e619952a3bf052573c705a99c))
* **platform-web,svelte-kit:** round-trip any value through the cookie storage on the server and in the browser ([#289](https://github.com/TrigenSoftware/nano_kit/issues/289)) ([8ed53a3](https://github.com/TrigenSoftware/nano_kit/commit/8ed53a3de08c9c6ef02aaa85111fded634132a11))
* **platform-web:** accept `null` in `parseLocales` for a missing `Accept-Language` header ([#244](https://github.com/TrigenSoftware/nano_kit/issues/244)) ([1e29516](https://github.com/TrigenSoftware/nano_kit/commit/1e295161c9c2cb38c40601c849a91cc790324a55))
* **platform-web:** broadcast `broadcasted` writes and resets while the signal is not observed ([#247](https://github.com/TrigenSoftware/nano_kit/issues/247)) ([2696386](https://github.com/TrigenSoftware/nano_kit/commit/26963862b0bb73136d31acabff82df2713ea0d6e))
* **platform-web:** expire a cookie immediately with `maxAge: 0` ([#248](https://github.com/TrigenSoftware/nano_kit/issues/248)) ([bae248e](https://github.com/TrigenSoftware/nano_kit/commit/bae248e0ab35d34025ec8c1d64b1454ebd79b672))
* **preact:** reuse the parent context by default in `HydrationProvider`, as React does ([#249](https://github.com/TrigenSoftware/nano_kit/issues/249)) ([cb2d9e2](https://github.com/TrigenSoftware/nano_kit/commit/cb2d9e2dccd01f78fce30746f4d8696400a7f374))
* **query:** drop the development warning about a cache key shard registered twice ([#275](https://github.com/TrigenSoftware/nano_kit/issues/275)) ([6a0749b](https://github.com/TrigenSoftware/nano_kit/commit/6a0749be1ccb44674dc34916b196259e151d2ed3))
* **query:** refetch a query revalidated while its request is in flight ([#284](https://github.com/TrigenSoftware/nano_kit/issues/284)) ([2c0ed97](https://github.com/TrigenSoftware/nano_kit/commit/2c0ed976f7ba43f79af044b4e20a98cffc5de1fb))
* **router,ssr:** render the `httpEquiv` meta prop as the `http-equiv` attribute ([#253](https://github.com/TrigenSoftware/nano_kit/issues/253)) ([568df71](https://github.com/TrigenSoftware/nano_kit/commit/568df7139c2138e0a20f75d397ed6d9a6f4cdc9c))
* **router:** stop `back()` and `forward()` of `browserNavigation` from throwing `Illegal invocation` ([#290](https://github.com/TrigenSoftware/nano_kit/issues/290)) ([f747eaf](https://github.com/TrigenSoftware/nano_kit/commit/f747eaf0f259d6050a16694361045bc060f308b0))
* **ssr,react-ssr,preact-ssr,svelte-ssr:** escape head values and the dehydrated snapshot in the rendered html ([#239](https://github.com/TrigenSoftware/nano_kit/issues/239)) ([60eefe2](https://github.com/TrigenSoftware/nano_kit/commit/60eefe2cb6e80d54306d15fcc63dab26cc878396))
* **ssr:** link the stylesheets of a chunk after those of the chunks it imports ([#282](https://github.com/TrigenSoftware/nano_kit/issues/282)) ([07b0c48](https://github.com/TrigenSoftware/nano_kit/commit/07b0c48f58801e7a60c14910780aac856b5a2032))
* **svelte-router:** re-render `App` when the matched page component changes ([#241](https://github.com/TrigenSoftware/nano_kit/issues/241)) ([0d44ed1](https://github.com/TrigenSoftware/nano_kit/commit/0d44ed15aa9d10b517e57a3255b4abd595f523d9))
* **svelte-router:** resolve `getLocation`, `getNavigation`, `getPaths` and `getCanGoBack` through the Svelte context ([#240](https://github.com/TrigenSoftware/nano_kit/issues/240)) ([2e465d3](https://github.com/TrigenSoftware/nano_kit/commit/2e465d36cbc0733f848301a570c52e5610559b1e))

## [1.2.0](https://github.com/TrigenSoftware/nano_kit/compare/v1.1.0...v1.2.0) (2026-08-30)

### Features

* **agera,intl,kida,nanoviews,query,router,svelte-kit:** rename `ValueOrAccessor` to `Signalish` ([#210](https://github.com/TrigenSoftware/nano_kit/issues/210)) ([c42723a](https://github.com/TrigenSoftware/nano_kit/commit/c42723a56944cea0f3935b1456a45b607924f0a9))
* **agera,kida,nanoviews:** bottom-up deferred effect scopes ([#189](https://github.com/TrigenSoftware/nano_kit/issues/189)) ([dd3169f](https://github.com/TrigenSoftware/nano_kit/commit/dd3169fbddcffbb3d8000f1f6127e40c37ec2386))
* **agera,nanoviews:** add `show_` with pausable effect scopes ([#225](https://github.com/TrigenSoftware/nano_kit/issues/225)) ([4c2490d](https://github.com/TrigenSoftware/nano_kit/commit/4c2490d58a22f83337496b8e5bb8a896873abc93))
* **agera:** add `selector` to wake only the keys whose answer changed ([#200](https://github.com/TrigenSoftware/nano_kit/issues/200)) ([ac6b35f](https://github.com/TrigenSoftware/nano_kit/commit/ac6b35f8a18c1e6eb04541d7b8838fe3b712a12f))
* **agera:** derive mounted state from the graph instead of counting subscribers ([#191](https://github.com/TrigenSoftware/nano_kit/issues/191)) ([9c43fce](https://github.com/TrigenSoftware/nano_kit/commit/9c43fcedac7b7a46ac3ce3106bb89ea00f2233f9))
* **agera:** keep the source cold when observing through a derivation ([#199](https://github.com/TrigenSoftware/nano_kit/issues/199)) ([ecc0434](https://github.com/TrigenSoftware/nano_kit/commit/ecc043449ed9d1ee3f5f5b91e6acb8ca95b1c39f))
* **kida,store:** move tasks from `@nano_kit/store` to `kida` ([#220](https://github.com/TrigenSoftware/nano_kit/issues/220)) ([2e5c07c](https://github.com/TrigenSoftware/nano_kit/commit/2e5c07c9ed377856699f33b1ce1deb23d30beba5))
* **nanoviews:** add `as_` to hand a row through a transform ([#207](https://github.com/TrigenSoftware/nano_kit/issues/207)) ([2891ec4](https://github.com/TrigenSoftware/nano_kit/commit/2891ec4987cb2358c235739b430d6445b0325615))
* **nanoviews:** add `match_` for a cascade of conditions ([#219](https://github.com/TrigenSoftware/nano_kit/issues/219)) ([1065b20](https://github.com/TrigenSoftware/nano_kit/commit/1065b204d8e09b1b1cf82353ac7a34d6b1d33e1a))
* **nanoviews:** add `props$` to read any prop in accessor form ([#212](https://github.com/TrigenSoftware/nano_kit/issues/212)) ([3cd1d77](https://github.com/TrigenSoftware/nano_kit/commit/3cd1d7709fc721ae2ff87ccfda648e9d4313758c))
* **nanoviews:** expose `swap_`, the block `if_` and `switch_` are built on ([#203](https://github.com/TrigenSoftware/nano_kit/issues/203)) ([9fc639f](https://github.com/TrigenSoftware/nano_kit/commit/9fc639f339b97e3518ce0f8e60e12a1628eb9900))
* **nanoviews:** hand the tracking key to the row ([#217](https://github.com/TrigenSoftware/nano_kit/issues/217)) ([34948cd](https://github.com/TrigenSoftware/nano_kit/commit/34948cdc1b30a15a6400008b77522746f5fa0685))
* **nanoviews:** let an effect attribute name the element it sits on ([#206](https://github.com/TrigenSoftware/nano_kit/issues/206)) ([215f157](https://github.com/TrigenSoftware/nano_kit/commit/215f157c4070484e0aa2ab00f09add9b0e73d0e4))
* **nanoviews:** rename `$$children`, `$$slot` and `$$slots` to a trailing `$` ([#209](https://github.com/TrigenSoftware/nano_kit/issues/209)) ([47f794b](https://github.com/TrigenSoftware/nano_kit/commit/47f794b518b53090cd1645dfd1bb2eb981da9c43)), references [#188](https://github.com/TrigenSoftware/nano_kit/issues/188)
* **nanoviews:** rename effect attributes from `$$name` to `name$` ([#188](https://github.com/TrigenSoftware/nano_kit/issues/188)) ([468a293](https://github.com/TrigenSoftware/nano_kit/commit/468a293e6f39ff032618ecc302e21d0b755cbe21))
* **nanoviews:** rename the truthy and falsy narrowing types ([#211](https://github.com/TrigenSoftware/nano_kit/issues/211)) ([577c49d](https://github.com/TrigenSoftware/nano_kit/commit/577c49d059ff400ac3c8673d4bf414faa739739a))

### Bug Fixes

* **agera,kida,nanoviews,query:** run user reducers and event handlers untracked ([#193](https://github.com/TrigenSoftware/nano_kit/issues/193)) ([03c78db](https://github.com/TrigenSoftware/nano_kit/commit/03c78db4332524c25393098980731c222a938647))
* **kida:** keep a `resolved` factory unstarted until the first read ([#221](https://github.com/TrigenSoftware/nano_kit/issues/221)) ([bc13a53](https://github.com/TrigenSoftware/nano_kit/commit/bc13a53dc9652b27606a3a0acae5aa319a34d27a))
* **kida:** keep a child write in the caller's context ([#198](https://github.com/TrigenSoftware/nano_kit/issues/198)) ([0816533](https://github.com/TrigenSoftware/nano_kit/commit/0816533769ca523e64fcca760546b22716c89847))
* **kida:** type `toAccessor` by what it actually returns ([#208](https://github.com/TrigenSoftware/nano_kit/issues/208)) ([024e812](https://github.com/TrigenSoftware/nano_kit/commit/024e81231b894245199c1a8962eb709b36513b86))
* **nanoviews:** apply multi-word and custom style properties ([#195](https://github.com/TrigenSoftware/nano_kit/issues/195)) ([3270183](https://github.com/TrigenSoftware/nano_kit/commit/3270183ca2b2afe591c2ef5d8af3e8ce0a2ee873))
* **nanoviews:** fire every `on*` prop, not just the bubbling ones ([#204](https://github.com/TrigenSoftware/nano_kit/issues/204)) ([42e613b](https://github.com/TrigenSoftware/nano_kit/commit/42e613b08b72bbabe0c7766780980d452bd1546a))
* **nanoviews:** show the `for_` placeholder when there is no array at all ([#205](https://github.com/TrigenSoftware/nano_kit/issues/205)) ([6e6568b](https://github.com/TrigenSoftware/nano_kit/commit/6e6568bc0afc53838752284937f3b6d74d06e16c))

### Performance Improvements

* **agera,kida,store:** replace `morph` with the signal constructor protocol ([#197](https://github.com/TrigenSoftware/nano_kit/issues/197)) ([23b3370](https://github.com/TrigenSoftware/nano_kit/commit/23b337007b4898d5e0d2fc0e4e127a2df71d392e))
* **agera,nanoviews:** cut allocations and graph work on the binding paths ([#196](https://github.com/TrigenSoftware/nano_kit/issues/196)) ([3d1c93b](https://github.com/TrigenSoftware/nano_kit/commit/3d1c93b987f5ee8e161c42005b07b9ab11a2a63f))
* **benchmark-nanoviews:** take the row key and drop `record` ([#218](https://github.com/TrigenSoftware/nano_kit/issues/218)) ([66e9ee3](https://github.com/TrigenSoftware/nano_kit/commit/66e9ee32eac096ffc09d849414bbeb3f7e1abe02))
* **nanoviews:** clear a row range with `replaceChildren` ([#216](https://github.com/TrigenSoftware/nano_kit/issues/216)) ([5942baf](https://github.com/TrigenSoftware/nano_kit/commit/5942baf23c5f9d1b0ade019ea87c7e71cc62d2fe))
* **nanoviews:** create the effect attribute registry on first use ([#213](https://github.com/TrigenSoftware/nano_kit/issues/213)) ([4113217](https://github.com/TrigenSoftware/nano_kit/commit/4113217ab64965346616169fef84176a65a7105e))
* **nanoviews:** wake only the rows whose value changed ([#202](https://github.com/TrigenSoftware/nano_kit/issues/202)) ([c71cc9c](https://github.com/TrigenSoftware/nano_kit/commit/c71cc9cfb6e28c4620aa8706be21941ab835b9ce))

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

* **intl:** pass unique index to rich tag handlers to use as framework key ([#187](https://github.com/TrigenSoftware/nano_kit/issues/187)) ([5b4008b](https://github.com/TrigenSoftware/nano_kit/commit/5b4008b2bba8196a66aa5e30e49bde84783cc2a6))
* **intl:** support self-closing tags in rich-text formatter ([#185](https://github.com/TrigenSoftware/nano_kit/issues/185)) ([fa4fcb8](https://github.com/TrigenSoftware/nano_kit/commit/fa4fcb8e64b5afafd1f407328f72f7bf32c3d384))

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
