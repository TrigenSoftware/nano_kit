# @nano_kit/svelte-form

[![ESM-only package][package]][package-url]
[![NPM version][npm]][npm-url]
[![Dependencies status][deps]][deps-url]
[![Install size][size]][size-url]
[![Build status][build]][build-url]
[![Coverage status][coverage]][coverage-url]

[package]: https://img.shields.io/badge/package-ESM--only-ffe536.svg
[package-url]: https://nodejs.org/api/esm.html

[npm]: https://img.shields.io/npm/v/@nano_kit/svelte-form.svg
[npm-url]: https://npmjs.com/package/@nano_kit/svelte-form

[deps]: https://img.shields.io/librariesio/release/npm/@nano_kit/svelte-form
[deps-url]: https://libraries.io/npm/@nano_kit%2Fsvelte-form

[size]: https://deno.bundlejs.com/badge?q=@nano_kit/svelte-form
[size-url]: https://bundlejs.com/?q=@nano_kit/svelte-form

[build]: https://img.shields.io/github/actions/workflow/status/TrigenSoftware/nano_kit/tests.yml?branch=main
[build-url]: https://github.com/TrigenSoftware/nano_kit/actions

[coverage]: https://img.shields.io/codecov/c/github/TrigenSoftware/nano_kit.svg
[coverage-url]: https://app.codecov.io/gh/TrigenSoftware/nano_kit

The `@nano_kit/svelte-form` package binds forms of [@nano_kit/form](../form) to Svelte components: its functions give signals with the props for a control and for a form element.

- **A function per control**. `getTextField`, `getNumberField`, `getCheckboxField`, `getRadioField` and `getFileField` give the value, `oninput`, the check on blur and `aria-invalid`. `getFormField` binds a control of your own.
- **Your props stay yours**. Props of your own go through the function, and a handler among them is called after the one of the binding.
- **A form in one spread**. `getForm` gives the props for the form element and the signals of the form, and moves focus to the first control to fix after a failed attempt.
- **Type-safe**. A function takes only a field of its kind, and the error codes of the field come back typed.

## Installation

```bash
pnpm add @nano_kit/store @nano_kit/form @nano_kit/svelte @nano_kit/svelte-form
# or
npm install @nano_kit/store @nano_kit/form @nano_kit/svelte @nano_kit/svelte-form
# or
yarn add @nano_kit/store @nano_kit/form @nano_kit/svelte @nano_kit/svelte-form
```

The package needs Svelte 5.29 or newer.

## Quick Start

Here is a sign in form: fields, a form over them, and a component that calls a function for the form and for every field and spreads what they give.

```svelte
<script lang="ts">
  import {
    email,
    field,
    form,
    required
  } from '@nano_kit/form'
  import { getForm, getTextField } from '@nano_kit/svelte-form'

  const emailField = field('', required(), email())
  const passwordField = field('', required())
  const loginForm = form({
    $email: emailField,
    $password: passwordField
  }, values => signIn(values))
  const [formProps, error, submitting] = getForm(loginForm)
  const [emailProps, emailErrors] = getTextField(emailField)
  const [passwordProps, passwordErrors] = getTextField(passwordField)
</script>

<form {...$formProps}>
  <input
    {...$emailProps}
    type="email"
  />
  {#if $emailErrors.length > 0}
    <p>{$emailErrors[0]}</p>
  {/if}
  <input
    {...$passwordProps}
    type="password"
  />
  {#if $passwordErrors.length > 0}
    <p>{$passwordErrors[0]}</p>
  {/if}
  <button disabled={$submitting}>Sign in</button>
  {#if $error !== null}
    <p role="alert">{$error}</p>
  {/if}
</form>
```

## Documentation

For comprehensive guides, API reference, and integration patterns, visit the [documentation website](https://nano-kit.js.org/form-integrations/svelte).
