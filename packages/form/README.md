# @nano_kit/form

[![ESM-only package][package]][package-url]
[![NPM version][npm]][npm-url]
[![Install size][size]][size-url]
[![Build status][build]][build-url]
[![Coverage status][coverage]][coverage-url]

[package]: https://img.shields.io/badge/package-ESM--only-ffe536.svg
[package-url]: https://nodejs.org/api/esm.html

[npm]: https://img.shields.io/npm/v/@nano_kit/form.svg
[npm-url]: https://npmjs.com/package/@nano_kit/form

[size]: https://img.shields.io/bundlejs/size/@nano_kit/form
[size-url]: https://bundlejs.com/?q=@nano_kit/form

[build]: https://img.shields.io/github/actions/workflow/status/TrigenSoftware/nano_kit/tests.yml?branch=main
[build-url]: https://github.com/TrigenSoftware/nano_kit/actions

[coverage]: https://img.shields.io/codecov/c/github/TrigenSoftware/nano_kit.svg
[coverage-url]: https://app.codecov.io/gh/TrigenSoftware/nano_kit

A small form library for [@nano_kit/store](../store): fields are signals, validators are plain functions, and a form is a submit that checks its fields first.

- **Small**. A field and a form take under 1 kB (minified & brotlied) on top of [@nano_kit/store](../store). Every other function is paid for only when it is imported.
- **Signals all the way**. A field is a writable signal, and its errors are a signal beside it. A view subscribes to exactly what it shows.
- **Validators are functions**. A validator takes a value and tells what is wrong with it. It can read other signals, so a rule that depends on another field needs no extra API.
- **Any structure**. Objects, arrays, nested groups, conditional branches and lists of rows. Values, errors and changes come back in the same shape.
- **Type-safe**. Values are inferred from the fields, error codes from the validators, and the arguments of a submit from its handler.
- **Schemas**. A schema of Zod, Valibot, ArkType or any other [Standard Schema](https://standardschema.dev) library becomes a validator, with its problems handed to the fields.
- **Errors of a server**. A refusal on a field takes what the handler of a submit throws as the error of the field, so what only a server knows is told where it belongs.
- **Framework agnostic**. No UI inside: it works with every adapter of Nano Kit and is tested without rendering.

## Installation

```bash
pnpm add @nano_kit/store @nano_kit/form
# or
npm install @nano_kit/store @nano_kit/form
# or
yarn add @nano_kit/store @nano_kit/form
```

## Quick Start

Here is a sign in form: two fields with validators and a submit that reaches the handler only when the fields pass.

```ts
import {
  email,
  field,
  form,
  required
} from '@nano_kit/form'

/* A field is a writable signal with validators */
const fields = {
  $email: field('', required(), email()),
  $password: field('', required())
}

/* The handler gets the values once every field has passed */
const [{ submit }, $error, $submitting] = form(fields, async (values) => {
  /* values: { email: string, password: string } */
  await signIn(values)
})

fields.$email('ada')

await submit()
// false: the fields have not passed, the handler was not called

fields.$email.$errors()
// ['email']
fields.$password.$errors()
// ['required']

/* An error goes as its field is changed */
fields.$email('ada@example.com')
fields.$email.$errors()
// []

fields.$password('secret')

await submit()
// true
```

## Documentation

For comprehensive guides, recipes, and API reference, visit the [documentation website](https://nano-kit.js.org/form).
