---
name: nano-kit-platform-web
description: Browser APIs as signals with @nano_kit/platform-web. Apply when a store needs persisted settings, localStorage, sessionStorage, cookies, media queries, window or document state, permissions, geolocation, installing the app, messages between tabs, the user agent, the locale or forwarded headers, also in SSR and tests.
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
    - platform-web
    - browser
    - cookies
    - storage
    - locale
    - ssr
  docs:
    paths:
      - platform
---

# @nano_kit/platform-web

Browser APIs as `@nano_kit/store` signals: storage-backed settings, media queries, window and document state, permissions, geolocation, cookies, cross-tab messages, locale and user agent. For signals, stored signals, codecs and DI see the `nano-kit-store` skill.

## Reference

`DOCS.md` next to this file is the documentation of the released package from https://nano-kit.js.org. Read it for the helpers, their overloads and examples before writing code.

## Which helper for which job

- User settings that must survive a reload: `localStored`; per-tab drafts: `sessionStored`. The `synced` variants follow changes made in other documents; use them when two tabs must agree.
- Responsive and environment decisions: `mediaQuery` and the window and document singletons, derived with `computed`, instead of ad-hoc `window` reads in components.
- A preview of a chosen file: `fileUrl`, never `URL.createObjectURL` by hand, whose address somebody has to revoke. `or(fileUrl($photo), savedUrl)` shows the saved photo until another one is chosen.
- Session and preferences shared with the server: `cookieStored` on the `CookieStore$` token, never `document.cookie`.
- Transient cross-tab events (logout, refresh): `broadcasted`, which carries structured clones, so plain objects need no codec.
- Offering to install the app: `$installState` and `promptInstall`, called on a press. The signal listens to the browser from its import on, so nothing has to start it. Import one of them in code that loads with the page, not only in the chunk of a lazy page, which misses the offer of the browser. `unsupported` is where to show the steps by hand, `unavailable` is not.
- Locale negotiation: `browserLocale` on the `Locales$` token; `UserAgent$` for the user agent. Both resolve to `navigator` in the browser.
- A locale kept in a cookie or a storage: `cookieStored(cookieStore, 'locale', browserLocale(...), localeCodec(supportedLocales))`. The cookie comes with the request and can hold anything; `localeCodec` turns an unsupported value into the default, so the locale never reaches a loader or a path unchecked. For a locale read another way (a cookie read straight from the store) use `selectLocale(locale, supportedLocales, fallback)`.
- Storage and cookie values are strings unless a codec is given; use `JsonCodec` or `BooleanCodec` for anything else, and the rate limiter overloads for chatty writers.

## Universal code

- Stores inject the tokens (`CookieStore$`, `Locales$`, `UserAgent$`) instead of reading globals, so the same store runs in the browser, on the server and in tests.
- A service that calls an API on behalf of the reader sends `ForwardedHeaders$` with every request, without checking where it runs: it holds none in the browser and, during SSR, what the server chose to forward, such as `X-Forwarded-For` built with `forwardedFor` of the SSR renderer. Keep `Cookie` and `Authorization` out of it: the token reaches every store.
- On the server the SSR layers provide the tokens per request (the `inject` options of the Vite plugins, the SvelteKit adapter); provide `VirtualCookieStore` and `parseLocales(header)` yourself in custom setups and tests. Without a provider `CookieStore$` resolves to the missing global and the first read throws.
- Storage helpers, media queries and the singletons have server fallbacks (inert storage, the `fallback` argument, `NaN`, `true`, `false` or `undefined`), so reading them during SSR is safe, but the values are not the browser's.
- Create the signals of the storage helpers and `broadcasted` in a store factory. At the top level of a module one signal serves every request of the server, and what one request writes to it the next one reads.

## Testing

- Provide the tokens with `new VirtualCookieStore('cookie=header', '/')` and `parseLocales('ru,en;q=0.8')` in an `InjectionContext` and assert on the store's signals.
- Storage helpers use the global storage; clear it between tests and create fresh store instances, because created signals keep their values.

## Pitfalls

- `browserLocale` matches by language (`ro-RO` resolves to `ro`, `pt-PT` to `pt-BR`), so pass the browser's tags as they are; a region without its own locale gets the first locale of the language in the same script, so list the preferred region first.
- Singleton signals are shared across the app; derive from them with `computed`, do not write to them.
- `syncedSessionStored` follows other documents that share the tab's session storage, not other tabs.
