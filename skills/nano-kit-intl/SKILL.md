---
name: nano-kit-intl
description: Internationalization with @nano_kit/intl. Apply when adding translations, plural forms or messages with markup, formatting dates, numbers, currencies or lists, detecting or switching the language, or loading translations, also in SSR and tests, even if the request only says "translate".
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
    - intl
    - i18n
    - internationalization
    - signals
    - ssr
  docs:
    paths:
      - intl
---

# @nano_kit/intl

Translation objects become reactive, typed messages: a message is a plain string, an object of plural forms or cases, or a format applied to a translation value. For signals, stores and DI see the `nano-kit-store` skill.

## Reference

`DOCS.md` next to this file is the documentation of the released package from https://nano-kit.js.org. Read its relevant sections for the formats, their options and examples before writing code.

## Structure

- Group translation data by namespace (a page, a layout, a feature) and bind each namespace with `messages(namespace, scheme)` in a small injectable factory next to the page that uses it. Components read `$t` through the framework hook.
- Choose the loader by bundle shape: a full-data loader (`resolved` or a query) for small translations shipped together, a namespace loader when translations should split by route or feature. Both keep the previous locale on screen until the next one loads, so show a small indicator next to the language switch rather than cover the page: from `$loading` of `intl()` with a full-data loader, from `$pending` of `messages()` with a namespace loader, where `intl()` has no `$loading`.
- `messages()` returns `[$t, $error, $pending]`, the order of `resolved` and of queries. `$error` is a message, a string or `null`, with `resolved` too: render it as it is.
- A scheme entry is needed only where a key needs a format: values, plural forms, cases, tags. Keys without a format give their translations, typed from the translation data, so `string()` in a scheme is only for anonymous data.

## Formats

- A format formats what stands in its place: the translation in a scheme, the value of the placeholder in `params`, the value of the call in `format(...)`. `format(...)` is for a value of the app shown on its own: `$t().eventDate(date)`. Pass it state as the signal itself, `$t.eventDate($startsAt)`: the message follows it, and `null` gives `undefined` while the data loads.
- Formats of a text nest in one order: `rich` or `markup` around `params` around `plural` or `match`, as in `rich(tags, params({ name: string() }, plural('count')))`. The types reject tags inside `params(...)`, `forms(...)` and `cases(...)`. `wrap` of a message with values goes outside them too: `wrap(params(...), fn)`.
- Every message with values takes one object, `$t().attendees({ count })`, also `plural` and `match` alone.
- `plural` formats its number itself. Rounding, fraction digits and `type: 'ordinal'` go into its options, `plural('rating', { minimumFractionDigits: 1 })`, so the form agrees with the number shown. Do not round in `params` around it. A year takes no thousands separator: `plural('year', { useGrouping: false })`, which keeps the digits of the locale. `match` puts its value in as it is.
- A default for a missing translation or value is `fallback(format, value)` around any format: `params({ name: fallback(string(), 'Guest') })`. The other formats take only their own options.
- A range takes a ready format: `range(datetime({ dateStyle: 'medium' }))`.
- A tag handler takes `(chunks, values, index)`, and one of `markup` `(text, values, index)`. `index` makes a `key`. A tag that needs a value the text does not show, like `dateTime` of a `<time>`, takes it from `values`, not from a `wrap` that rebuilds the chunks.
- Logic deciding how a message renders, like a template that applies only when every part is present, belongs in the scheme through `wrap(format, fn)`, not in helpers at the call sites. Variants that translators word differently stay `match` or `plural` cases.
- A value shown in one of several formats depending on the value itself, like a recent time as relative and an older one as a date, is `wrap` of an object: `wrap({ ago: format(relativetime()), date: format(datetime()) }, (t, date: Date) => ...)`. The formats work as in a scheme, so each takes the translation under its key, and one for a value of the call needs `format(...)`.
- When currency, precision or time zone comes with a value, pass it in the second argument of the call: `$t().amount(value, options)`, or `$t.amount($value, options)`, where each option accepts a value, a signal or an accessor. Keep shared defaults in the scheme. When they come together as one object, like a price with its currency, declare its type in the function of `wrap`: `wrap(format(number()), (message, price: Price) => message(price.amount, { ... }))`.

## Locale

- Negotiate the initial locale from `Locales$` (`navigator` in the browser, the `Accept-Language` header on the server) and let a cookie-backed `$locale` override it, so the choice survives reloads and reaches the server.
- Load translations through `@nano_kit/query` when the app has SSR: they are cached, deduplicated and dehydrated like any other data, and keep their key out of session-wide invalidation sweeps.
- Feed `direction()` of the `$locale` returned by `intl()`, the locale shown, to the router's `dir()` head descriptor and that `$locale` to `lang()`, so the page language switches with the text.

## SSR

- Return `$t` from the page `Stores$` factory, so the server waits for the translations and renders in the resolved locale.
- The SSR renderers provide `Locales$` and the cookie store per request through their `inject` options (see the `nano-kit-react-ssr` skill).

## Testing

- Provide fixed data: `intl(signal('en'), resolved(en))` needs no DI. With DI, provide the cookie store and `Locales$` tokens in an `InjectionContext` and inject the intl store.
- Start mount-triggered loaders before waiting on messages; waiting does not mount them for you.

## Pitfalls

- A scheme key missing from the loaded data gives `undefined`, or the default of `fallback(...)`, and a warning in development.
- Names of placeholders are case-sensitive: `{Name}` does not take the value of `name`.
- Use `displayname({ type: 'currency' })` for a localized currency name. Set its `fallback` option to `'none'` to get `undefined` for a valid code with no name.
- Read `$t` reactively (effects, hooks, `$t.$key`); a value cached in module scope misses locale and data changes.
- `Intl.DurationFormat` and `Intl.ListFormat` depend on the runtime; check Node and browser support before relying on `duration` and `list`.
