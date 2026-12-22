---
name: nano-kit-query
description: Loading, caching and changing remote data with @nano_kit/query. Apply when fetching server data, also in SSR, submitting changes, paginating, retrying or cancelling requests, refreshing, persisting or normalizing cached data, making optimistic updates or testing any of it in a Nano Kit app.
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
    - query
    - data-fetching
    - cache
    - signals
    - ssr
  docs:
    paths:
      - query
---

# @nano_kit/query

The data layer on top of `@nano_kit/store`: cached, deduplicated queries bound to reactive parameters, mutations, operations, infinite queries and SSR hydration of the cache. For signals, effects, stores and DI see the `nano-kit-store` skill.

## Reference

`DOCS.md` next to this file is the documentation of the released package from https://nano-kit.js.org. Read its relevant sections for exact signatures, settings and examples before writing code.

## Which primitive for which job

- `query`: data that depends on reactive parameters and should load whenever something shows it. It fetches only while its data signal is observed, refetches on parameter changes, revalidation and invalidation, and never at creation time.
- `mutation`: a write on demand with the last result, error and loading state.
- `operation`: manual work whose result deserves the cache (AI generation, reports, explicit search submits, lazy loading that must not start on mount).
- `infinite`: pages behind a cursor; a parameter change restarts from the first page, while revalidation refetches every loaded page, so it is safe on a long list.
- `preserve`: search results or a filtered list that must stay on screen while the next key loads. Take what the shown data was found by from the parameters of its key, not from the input, which runs ahead. Give it a predicate when preserved data must not cross a scope, such as another account, or should give way to an error: by default it stays after a failed request.
- Create the client once per app as an injectable `Client$()` factory with the extensions the app needs (`mutations()`, `infinites()`, `operations()`, `keys()`, `refetching()`) and `hydratable()` when the app renders on the server.
- `revalidateOn` with the visibility, network and interval signals keeps data fresh; `retryOnError` handles flaky requests, `abortSignal(ctx)` with `abortPrevious(ctx)` superseded ones.

## Keys and parameters

- A key builder names a cache shard and types its parameters and data. Shard names must be unique across the app; two builders with one name share a cache.
- Parameters must be JSON-serializable. Give the parameter tuple exactly the builder's parameter types, plain values included.
- Wrap a parameter that can have no value yet, such as an id from the route, in `required()`: while it is `undefined` or `null` the query neither fetches nor creates a cache entry, and the key and the fetcher take it as a plain value. Pass the wrapper only into the parameters: without a value it gives an internal mark, not `undefined`; read the original signal elsewhere. Do not return `null` from the fetcher for a missing parameter.
- Exclude paging or presentation parameters from the key when every page of one request should share an entry.
- Derive parameters from route and search state through the router's signals (skill `nano-kit-react-router`), not from `window.location`.

## Cache updates

- After a mutation, `revalidate` the affected keys: cached data stays visible while the refetch runs. `invalidate` blanks the entries: use it for session changes and hard resets. With `persistence()` both reach the stored entries too, whether the page has loaded them or not.
- After a create, write the new item under its own key with `$data`: the page that opens on it shows it at once while its own request confirms it.
- With entities, give the query of one item the entity id from its parameters, `entities(XEntity, ([id]) => id)`: until its own data comes, it shows the entity, so an item opened from a list shows at once. A create then needs no write to the key: write the entity, or give the create mutation `entities(XEntity)`, which writes it.
- Optimistic update: write the cache first, register the revert with the error callback of the request context, then send the request.
- A plain revert puts back the whole value and drops what was written since. When other writes can reach the entry while the request is in flight, such as a second press or a change to another field, give `$data` the function that undoes only this change.
- Where the app writes the cache, optimistically, with the result of a mutation or from a socket, add `revalidateOnRace()` to the client: an answer whose request was sent before the write does not overwrite it, also between the tabs of `synced()`, and the key is revalidated instead. Do not `revalidate` after every mutation against that. When the mutator writes after an `await`, such as `await previous(ctx)`, call `onError` with the undo right after the write: it tells that the key waits for this mutation.
- The undo of a `drop` is ready-made, `restore` for arrays and `restorePages` for infinite pages. They put items back at their previous index in the data as it is by now, and leave it alone when a refetch has already brought them back.
- `eachKeyBuilder(...)` sweeps every registered builder at once; on login, logout or locale change invalidate everything except keys that must survive, such as translations.
- With `persistence()`, `await clear()` on logout instead, after the request that signs out and before the reload. The sweep misses the keys of pages not loaded in this visit, and their data stays on the device for the next person. Handle the rejection: the storage was not emptied then.
- A builder passed to `revalidate`, `invalidate` or `$data` reaches its whole shard. To reach only the entries with some parameters, add the `keys()` extension and pick them by `key.params` in `eachKey(Key, key => ...)`.
- For one refresh indicator over everything on screen, such as a button or pull to refresh with `eachKeyBuilder(revalidate)`, add the `refetching()` extension and show `$refetching()` and `$refetchFailed()`. It only tells the state: queries refetch without it as well. Show the first load of a query and the next page of an infinite one in their own place: these signals leave them out.
- `persistence(storage, lifetime, version)`: raise the version in the same change that alters the shape of cached data, such as a renamed field of an API answer. Without it users open the new release on data in the old shape, and the page can break before the fresh answer comes.
- `synced(broadcasted(name), $pageVisible, version)` shares writes, answers, `invalidate`, `revalidate` and `clear` with the other tabs, so the sweep on login or logout clears them too. Create the signal in `Client$()`, not at the top level of a module. Pass the same version as to `persistence()`, not as a part of the name: the tabs left open after a release run the old code, and with another name a logout would not reach them.

## SSR

- `hydratable()` is the whole SSR setup of the client: it dehydrates the cache on the server and restores it in the browser. Waiting needs no setup: every query attaches its request to its data signal.
- Return the query data signals, or computeds over them, from page-level `Stores$` factories (see the `nano-kit-react-ssr` skill): the renderer waits only for what the returned signals depend on.

## Testing

- `start` the data signal like a component would and wait for the request with the helpers from the Testing section of `DOCS.md`; for mutations await the mutate promise.
- Each `client()` has its own cache, so tests do not leak into each other. Mock the transport through a DI token, not `fetch`.

## Pitfalls

- `await` on a query does nothing, and without an observer it never fetches: return its data signal to the UI or `start` it.
- `mutate` resolves to `undefined` when the call was muted (a call still loading, or the mutation disabled). Destructure with a fallback or check the loading state first.
- `mutate` never rejects: a failure comes back in the `[data, error]` pair. Where the caller expects a throw, like the handler of a form of `@nano_kit/form`, wrap the call in `unwrap`. Without it a failed request looks like a passed one there.
- To run calls one after another, `await previous(ctx)` in the fetcher and give mutations and operations `dedupe(false)`: otherwise a call made while one is in flight is dropped before it can wait.
- Reading the cache with `$data(key)` inside an effect subscribes the effect to that entry; use an untracked read for one-off reads in actions.
- Entities normalize only what the mapper captures; nested records that are not captured stay plain copies.
- Update an entity by its own key: a query that maps its data to the entity shows the entity, so a write to the key of that query is not shown.
- When an item is deleted, invalidate its entity too: a query that takes the entity id from its parameters keeps showing it, even after its own request fails.
- The mapper of `entities()` runs both ways: on a write, where `capture` stores each entity under its own key, and each time the query's data is computed, where `capture` puts the stored entity back in its place. Keep it a pure function of the data it is given: a cache read inside it subscribes the query's data to that entry, and a side effect repeats on every read.
- A write with `$data` or an entity is not an answer: it opens no dedupe window, so a query that mounts on the key still sends its request, showing what was written until the answer comes.
- What a mutation needs from the server after its write, such as the record read back, is awaited inside its fetcher. `onSuccess` is called without waiting for what it returns, after `$loading` has gone false, so work started there is covered neither by `$loading` nor by the `mutate` promise.
- `$loading` and `$error` of `infinite` cover a refetch of the loaded pages too. Drive the load-more control with `$nextLoading` and pick the retry by `$nextError`: `fetchNext` when it is set, `revalidate` otherwise.
