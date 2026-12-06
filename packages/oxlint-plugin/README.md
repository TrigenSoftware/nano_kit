# @nano_kit/oxlint-plugin

[![ESM-only package][package]][package-url]
[![NPM version][npm]][npm-url]
[![Build status][build]][build-url]
[![Coverage status][coverage]][coverage-url]

[package]: https://img.shields.io/badge/package-ESM--only-ffe536.svg
[package-url]: https://nodejs.org/api/esm.html

[npm]: https://img.shields.io/npm/v/@nano_kit/oxlint-plugin.svg
[npm-url]: https://npmjs.com/package/@nano_kit/oxlint-plugin

[build]: https://img.shields.io/github/actions/workflow/status/TrigenSoftware/nano_kit/tests.yml?branch=main
[build-url]: https://github.com/TrigenSoftware/nano_kit/actions

[coverage]: https://img.shields.io/codecov/c/github/TrigenSoftware/nano_kit.svg
[coverage-url]: https://app.codecov.io/gh/TrigenSoftware/nano_kit

Lint rules for apps on Nano Kit, for [oxlint](https://oxc.rs/docs/guide/usage/linter). They catch the mistakes that types and tests let through: `inject()` with no context, a signal read where nothing tracks it, a write inside `computed`, a signal read in a fetcher past the cache key, a mutation wrapped in `try/catch` it never needs, and more. Every message names the problem and the fix.

## Installation

```bash
pnpm add -D oxlint @nano_kit/oxlint-plugin
# or
npm install -D oxlint @nano_kit/oxlint-plugin
# or
yarn add -D oxlint @nano_kit/oxlint-plugin
```

## Quick Start

Extend a preset in `oxlint.config.ts`:

```ts
import { defineConfig } from 'oxlint'
import nanokitConfig from '@nano_kit/oxlint-plugin/recommended'

export default defineConfig({
  extends: [nanokitConfig]
})
```

`ssr`, the rules for an app with server-side rendering, and `strict`, the conventions of the kit, go on top of `recommended`.

## Documentation

For the presets, every rule and the settings, visit the [documentation website](https://nano-kit.js.org/lint/).
