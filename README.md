# Nano Kit

A lightweight, modular, and performant state management ecosystem for building modern web applications.

[📚 Documentation](https://nano-kit.js.org)

| Package | Description | Version |
|---------|-------------|---------|
| [`@nano_kit/store`](packages/store#readme) | Signals-based state management library. | [![NPM version][store-npm]][store-npm-url] |
| [`@nano_kit/platform-web`](packages/platform-web#readme) | Web platform adapters and reactive helpers. | [![NPM version][platform-web-npm]][platform-web-npm-url] |
| [`@nano_kit/router`](packages/router#readme) | Routing library, built on @nano_kit/store. | [![NPM version][router-npm]][router-npm-url] |
| [`@nano_kit/query`](packages/query#readme) | Data fetching and caching library, built on @nano_kit/store. | [![NPM version][query-npm]][query-npm-url] |
| [`@nano_kit/form`](packages/form#readme) | Forms library with fields, validation and submit, built on @nano_kit/store. | [![NPM version][form-npm]][form-npm-url] |
| [`@nano_kit/intl`](packages/intl#readme) | Internationalization library, built on @nano_kit/store. | [![NPM version][intl-npm]][intl-npm-url] |
| [`@nano_kit/ssr`](packages/ssr#readme) | Base package for server-side rendering capabilities. | [![NPM version][ssr-npm]][ssr-npm-url] |
| [`@nano_kit/devtools`](packages/devtools#readme) | In-page DevTools panel for @nano_kit/store. | [![NPM version][devtools-npm]][devtools-npm-url] |
| [`@nano_kit/testing`](packages/testing#readme) | Testing tools for stories, tests and demos. | [![NPM version][testing-npm]][testing-npm-url] |
| [`@nano_kit/oxlint-plugin`](packages/oxlint-plugin#readme) | Lint rules and presets for apps on Nano Kit, for oxlint. | [![NPM version][oxlint-plugin-npm]][oxlint-plugin-npm-url] |
| [`@nano_kit/react`](packages/react#readme) | React integration for @nano_kit/store. | [![NPM version][react-npm]][react-npm-url] |
| [`@nano_kit/react-router`](packages/react-router#readme) | React integration for @nano_kit/router. | [![NPM version][react-router-npm]][react-router-npm-url] |
| [`@nano_kit/react-form`](packages/react-form#readme) | React integration for @nano_kit/form. | [![NPM version][react-form-npm]][react-form-npm-url] |
| [`@nano_kit/react-ssr`](packages/react-ssr#readme) | React adapter for server-side rendering capabilities. | [![NPM version][react-ssr-npm]][react-ssr-npm-url] |
| [`@nano_kit/preact`](packages/preact#readme) | Preact integration for @nano_kit/store. | [![NPM version][preact-npm]][preact-npm-url] |
| [`@nano_kit/preact-router`](packages/preact-router#readme) | Preact integration for @nano_kit/router. | [![NPM version][preact-router-npm]][preact-router-npm-url] |
| [`@nano_kit/preact-form`](packages/preact-form#readme) | Preact integration for @nano_kit/form. | [![NPM version][preact-form-npm]][preact-form-npm-url] |
| [`@nano_kit/preact-ssr`](packages/preact-ssr#readme) | Preact adapter for server-side rendering capabilities. | [![NPM version][preact-ssr-npm]][preact-ssr-npm-url] |
| [`@nano_kit/svelte`](packages/svelte#readme) | Svelte integration for @nano_kit/store. | [![NPM version][svelte-npm]][svelte-npm-url] |
| [`@nano_kit/svelte-router`](packages/svelte-router#readme) | Svelte integration for @nano_kit/router. | [![NPM version][svelte-router-npm]][svelte-router-npm-url] |
| [`@nano_kit/svelte-form`](packages/svelte-form#readme) | Svelte integration for @nano_kit/form. | [![NPM version][svelte-form-npm]][svelte-form-npm-url] |
| [`@nano_kit/svelte-ssr`](packages/svelte-ssr#readme) | Svelte adapter for server-side rendering capabilities. | [![NPM version][svelte-ssr-npm]][svelte-ssr-npm-url] |
| [`@nano_kit/svelte-kit`](packages/svelte-kit#readme) | SvelteKit integration for stores, router, and SSR. | [![NPM version][svelte-kit-npm]][svelte-kit-npm-url] |
| [`@nano_kit/next-router`](packages/next-router#readme) | Next.js integration for @nano_kit/router. | [![NPM version][next-router-npm]][next-router-npm-url] |

## Agent Skills

Universal agent skills for AI coding agents, one per package, live in the [skills](skills) directory:

- [`nano-kit-store`](skills/nano-kit-store)
- [`nano-kit-query`](skills/nano-kit-query)
- [`nano-kit-form`](skills/nano-kit-form)
- [`nano-kit-intl`](skills/nano-kit-intl)
- [`nano-kit-platform-web`](skills/nano-kit-platform-web)
- [`nano-kit-react`](skills/nano-kit-react)
- [`nano-kit-react-router`](skills/nano-kit-react-router)
- [`nano-kit-react-ssr`](skills/nano-kit-react-ssr)

Install a skill with either package runner:

```sh
# pnpm
pnpx skills add TrigenSoftware/nano_kit --skill nano-kit-store
# npm
npx skills add TrigenSoftware/nano_kit --skill nano-kit-store
```

See the [Agent Skills](https://nano-kit.js.org/getting-started/agent-skills/) page for details.

<!-- store -->

[store-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fstore.svg
[store-npm-url]: https://npmjs.com/package/@nano_kit/store

<!-- platform-web -->

[platform-web-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fplatform-web.svg
[platform-web-npm-url]: https://npmjs.com/package/@nano_kit/platform-web

<!-- router -->

[router-npm]: https://img.shields.io/npm/v/%40nano_kit%2Frouter.svg
[router-npm-url]: https://npmjs.com/package/@nano_kit/router

<!-- query -->

[query-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fquery.svg
[query-npm-url]: https://npmjs.com/package/@nano_kit/query

<!-- form -->

[form-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fform.svg
[form-npm-url]: https://npmjs.com/package/@nano_kit/form

<!-- intl -->

[intl-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fintl.svg
[intl-npm-url]: https://npmjs.com/package/@nano_kit/intl

<!-- ssr -->

[ssr-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fssr.svg
[ssr-npm-url]: https://npmjs.com/package/@nano_kit/ssr

<!-- devtools -->

[devtools-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fdevtools.svg
[devtools-npm-url]: https://npmjs.com/package/@nano_kit/devtools

<!-- testing -->

[testing-npm]: https://img.shields.io/npm/v/%40nano_kit%2Ftesting.svg
[testing-npm-url]: https://npmjs.com/package/@nano_kit/testing

<!-- oxlint-plugin -->

[oxlint-plugin-npm]: https://img.shields.io/npm/v/%40nano_kit%2Foxlint-plugin.svg
[oxlint-plugin-npm-url]: https://npmjs.com/package/@nano_kit/oxlint-plugin

<!-- react -->

[react-npm]: https://img.shields.io/npm/v/%40nano_kit%2Freact.svg
[react-npm-url]: https://npmjs.com/package/@nano_kit/react

<!-- react-router -->

[react-router-npm]: https://img.shields.io/npm/v/%40nano_kit%2Freact-router.svg
[react-router-npm-url]: https://npmjs.com/package/@nano_kit/react-router

<!-- react-form -->

[react-form-npm]: https://img.shields.io/npm/v/%40nano_kit%2Freact-form.svg
[react-form-npm-url]: https://npmjs.com/package/@nano_kit/react-form

<!-- react-ssr -->

[react-ssr-npm]: https://img.shields.io/npm/v/%40nano_kit%2Freact-ssr.svg
[react-ssr-npm-url]: https://npmjs.com/package/@nano_kit/react-ssr

<!-- preact -->

[preact-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fpreact.svg
[preact-npm-url]: https://npmjs.com/package/@nano_kit/preact

<!-- preact-router -->

[preact-router-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fpreact-router.svg
[preact-router-npm-url]: https://npmjs.com/package/@nano_kit/preact-router

<!-- preact-form -->

[preact-form-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fpreact-form.svg
[preact-form-npm-url]: https://npmjs.com/package/@nano_kit/preact-form

<!-- preact-ssr -->

[preact-ssr-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fpreact-ssr.svg
[preact-ssr-npm-url]: https://npmjs.com/package/@nano_kit/preact-ssr

<!-- svelte -->

[svelte-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fsvelte.svg
[svelte-npm-url]: https://npmjs.com/package/@nano_kit/svelte

<!-- svelte-router -->

[svelte-router-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fsvelte-router.svg
[svelte-router-npm-url]: https://npmjs.com/package/@nano_kit/svelte-router

<!-- svelte-form -->

[svelte-form-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fsvelte-form.svg
[svelte-form-npm-url]: https://npmjs.com/package/@nano_kit/svelte-form

<!-- svelte-ssr -->

[svelte-ssr-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fsvelte-ssr.svg
[svelte-ssr-npm-url]: https://npmjs.com/package/@nano_kit/svelte-ssr

<!-- svelte-kit -->

[svelte-kit-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fsvelte-kit.svg
[svelte-kit-npm-url]: https://npmjs.com/package/@nano_kit/svelte-kit

<!-- next-router -->

[next-router-npm]: https://img.shields.io/npm/v/%40nano_kit%2Fnext-router.svg
[next-router-npm-url]: https://npmjs.com/package/@nano_kit/next-router
