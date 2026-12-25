---
name: nano-kit-store
description: Signals-based state management with @nano_kit/store, the core of Nano Kit. Apply when writing, reviewing or testing stores and business logic, signals, computed values, effects, async state, dependency injection or SSR hydration on any @nano_kit package, and when inspecting stores with the DevTools.
license: MIT
compatibility:
  - Claude Code
  - Codex
  - Cursor
  - Gemini CLI
  - GitHub Copilot
  - Windsurf
  - Cline
  - Roo Code
  - Goose
  - Continue
  - OpenCode
  - Amp
  - universal
metadata:
  author: dangreen
  tags:
    - nano_kit
    - store
    - signals
    - state-management
    - dependency-injection
    - ssr
  docs:
    paths:
      - store
---

# @nano_kit/store

The signals core of Nano Kit: signals, computeds, effects, mountable stores with lifecycle hooks, dependency injection, async helpers and SSR hydration.

## Reference

`DOCS.md` next to this file is the documentation of the released package from https://nano-kit.js.org. Read its relevant sections for exact signatures, options and examples before writing code.

## Mental model

- One signal per independent piece of state, not one object for all of it. A cohesive entity (a user, a list) in one signal is fine.
- A store is a factory named `Something$`: usually a function that returns its signals and actions as an object, sometimes a class extending `Injectable$` whose fields hold them. Stores get their dependencies through `inject()`, so tests, SSR requests and platforms can swap them.
- Resources (timers, sockets, requests) live in the lifecycle of a mountable signal, not in components: `onMount` opens them when the first consumer appears and its cleanup closes them after the last one leaves.
- Components only read signals and call actions. Derived values, validation and requests are computeds and actions in a store.

## Naming

- `$name` for anything that tracks signals when called: signals, computeds, accessors and helpers such as `$get`.
- `Name$` (capitalized, `$` suffix) for DI tokens: store factories, service classes, provided values.
- Plain names for actions and non-reactive values: `loadUser`, `paths`, `navigation`.

```ts
import { signal, computed, action, inject, Injectable$ } from '@nano_kit/store'

export function Counter$() {
  const $count = signal(0)
  const $double = computed(() => $count() * 2)
  const increment = action(() => $count(n => n + 1))

  return { $count, $double, increment }
}

export class Api$ extends Injectable$ {
  fetch(url: string) {
    return globalThis.fetch(`/api/${url}`)
  }
}
```

## Which tool for which job

- React to state with `effect` and `onMountEffect` in stores and with the framework hooks in components: they track and clean up for you, callback subscriptions do not.
- Wrap every store action in `action`, including one that only writes today: an effect that calls it then never subscribes to what it reads, now or later.
- "Fetch when the parameters change while someone is looking" is `onMountEffect` on a mountable result signal: read the parameters inside the effect, do the request in an `action`, and attach it to the result signal with `task`, so SSR and tests wait for it.
- `computed` for anything derived, and keep it pure; side effects belong in `effect` or `onMount`.
- One-off async values: `resolved`. Remote data that needs caching, deduplication and invalidation: `@nano_kit/query` (skill `nano-kit-query`).
- A keyed collection read one entry at a time (records by id, a list fed by a socket): `SignalsMap`, whose readers wake only for their own entry; `IndexedSignalsMap` when something lists the keys or the first reader should start loading the whole map.
- A local value that must also follow a read-only source (a search field that starts from the URL): `latest` over both, so typing wins over the URL and navigation wins over typing.
- A group of checkboxes over one array, or of radios over one value: `toggleOf($source, value)` for each, a boolean signal that the control writes to, instead of a handler that builds the next state.
- Many consumers asking the same question about one value (which row is selected): `selector` instead of a computed per consumer.
- Rate limiting: `paced` when the signal itself should be written at a limited rate, `pace` inside a `computed` for a limited read of another signal.
- What has to happen at once as a signal comes into use or goes out of it, such as a form reset as its view goes: `onStart` and `onStop`. `onMount` delays the unmount, which suits work a quick remount should not restart.
- The low-level exports (the raw lifecycle hook `onMounted`; `subscribe`, `subscribeAny`, `listen`, `observe`; `start`, `exec`; `readonly`; `getContext`; `external` and `stored`) are for adapters, framework bindings and tests. Needing one inside an app store is a sign that the design is off. `start` and `exec` are how a test mounts a store.

## Dependency injection

- Prefer injectable factories over module-level singletons as soon as the app has SSR or tests: module state is shared by every request of a server process, a context is per request and per test.
- Inject stores into stores and components; provide services (transport, cookies, navigation) at the root, so a test replaces them with `provide(Token$, mock)` instead of module mocking.
- Swap an implementation for stories and tests with `provideAs(Api$, MockApi$)`: the mock is an injectable like any store and injects what it needs.
- A store nobody provides is shared as widely as its inputs allow: it lives in the deepest context that provides something it reads. For an instance per subtree (an editor per list item), provide the item's token in a nested context: the stores that read it get their own instance there, everything else stays shared.
- A token is one instance in its context. A second view of the same data with state of its own in the same context, such as a dialog's list with a search apart from the page's list, is a second factory, a token of its own, that builds the store through a builder both call. Their queries meet in the query cache by key, so neither copies the other's data.
- A token without a sensible default should throw `DependencyNotFound`.
- Keep `inject()` inside factories, `run(context, fn)` or framework hooks; outside a context it throws.

## SSR

- Register the signals the server must ship with `hydratable`; pass a codec only for values that do not survive JSON.
- The server waits for the tasks of the signals a page returns and of everything they depend on, and for nothing else: a request that no returned signal leads to is not started at all, and renders as before any request, with no data and nothing loading.
- `isHydrated` is cleared by the signal's own next change and knows nothing about parameters. A guard that skips a fetch after hydration must remember which input the hydrated value belongs to, otherwise the first parameter change after hydration fetches nothing.
- Hydration ids are global to the snapshot, not per store: prefix them with the store name (`user.profile`), as two signals with one id overwrite each other.

## Testing

- Test stores without components: build an `InjectionContext` with mocks, `inject` the store, mount the signal under test with `start` and wait for its async work as the Testing section of `DOCS.md` shows.
- Unmount cleanup is debounced by `STORE_UNMOUNT_DELAY`; tests that expect immediate teardown use fake timers.

## DevTools

`@nano_kit/devtools` shows the signals of a running app with their values, links and lifecycle, and a log of every transaction. Install it as a dev dependency and call `devtools()` once behind the development flag of the bundler, imported before the modules that create stores, so their signals are named from the start; the guarded call folds away in production. There is no API to name a signal: the panel names each one after the store factory, component or file it was created in.

## Pitfalls

- Effects and the callback of `resolved` track only synchronous reads: a signal read after an `await` or inside a timer callback is not a dependency. Read what you need first or pass it as an argument.
- Writing the same value does not notify, and mutating an object in place keeps the same reference: replace the value, or notify with `trigger` when mutation is deliberate.
- Create signals in factories and read them through the framework hook: one created inside a render function is new on every render.
- Without `mountable()`, `onMount` and `onMountEffect` never fire.
- Reading `window`, `document` or storage while creating a store or in `onMount` breaks SSR, because the server mounts the stores it awaits. Use `@nano_kit/platform-web` signals, they have server fallbacks.
