# @nano_kit/preact-form

[![ESM-only package][package]][package-url]
[![NPM version][npm]][npm-url]
[![Dependencies status][deps]][deps-url]
[![Install size][size]][size-url]
[![Build status][build]][build-url]
[![Coverage status][coverage]][coverage-url]

[package]: https://img.shields.io/badge/package-ESM--only-ffe536.svg
[package-url]: https://nodejs.org/api/esm.html

[npm]: https://img.shields.io/npm/v/@nano_kit/preact-form.svg
[npm-url]: https://npmjs.com/package/@nano_kit/preact-form

[deps]: https://img.shields.io/librariesio/release/npm/@nano_kit/preact-form
[deps-url]: https://libraries.io/npm/@nano_kit%2Fpreact-form

[size]: https://deno.bundlejs.com/badge?q=@nano_kit/preact-form
[size-url]: https://bundlejs.com/?q=@nano_kit/preact-form

[build]: https://img.shields.io/github/actions/workflow/status/TrigenSoftware/nano_kit/tests.yml?branch=main
[build-url]: https://github.com/TrigenSoftware/nano_kit/actions

[coverage]: https://img.shields.io/codecov/c/github/TrigenSoftware/nano_kit.svg
[coverage-url]: https://app.codecov.io/gh/TrigenSoftware/nano_kit

The `@nano_kit/preact-form` package binds forms of [@nano_kit/form](../form) to Preact components: its hooks give the props for a control and for a form element.

- **A hook per control**. `useTextField`, `useNumberField`, `useCheckboxField`, `useRadioField` and `useFileField` give the value, `onInput`, the check on blur and `aria-invalid`. `useFormField` binds a control of your own.
- **Your props stay yours**. Props of your own go through the hook, and a handler among them is called after the one of the hook.
- **A form in one spread**. `useForm` gives the props for the form element and the state of the form, and moves focus to the first control to fix after a failed attempt.
- **Type-safe**. A hook takes only a field of its kind, and the error codes of the field come back typed.

## Installation

```bash
pnpm add @nano_kit/store @nano_kit/form @nano_kit/preact @nano_kit/preact-form
# or
npm install @nano_kit/store @nano_kit/form @nano_kit/preact @nano_kit/preact-form
# or
yarn add @nano_kit/store @nano_kit/form @nano_kit/preact @nano_kit/preact-form
```

## Quick Start

Here is a sign in form: fields, a form over them, and a component that calls a hook for the form and for every field and spreads what they give.

```tsx
import {
  email,
  field,
  form,
  required
} from '@nano_kit/form'
import { useForm, useTextField } from '@nano_kit/preact-form'

const $email = field('', required(), email())
const $password = field('', required())
const loginForm = form({
  $email,
  $password
}, values => signIn(values))

export function LoginForm() {
  const [formProps, error, submitting] = useForm(loginForm)
  const [emailProps, emailErrors] = useTextField($email)
  const [passwordProps, passwordErrors] = useTextField($password)

  return (
    <form {...formProps}>
      <input
        {...emailProps}
        type='email'
      />
      {emailErrors.length > 0 && (
        <p>
          {emailErrors[0]}
        </p>
      )}
      <input
        {...passwordProps}
        type='password'
      />
      {passwordErrors.length > 0 && (
        <p>
          {passwordErrors[0]}
        </p>
      )}
      <button disabled={submitting}>
        Sign in
      </button>
      {error !== null && (
        <p role='alert'>
          {error}
        </p>
      )}
    </form>
  )
}
```

## Documentation

For comprehensive guides, API reference, and integration patterns, visit the [documentation website](https://nano-kit.js.org/form-integrations/preact).
