<script lang="ts">
  import type { ReadableSignal } from '@nano_kit/store'
  import type { Form } from '@nano_kit/form'
  import {
    type FormHandlers,
    getForm
  } from '../src/index.js'

  type Binding = readonly [ReadableSignal<object>, ReadableSignal<readonly unknown[]>]

  interface Props {
    loginForm: Form
    email: Binding
    password: Binding
    given?: FormHandlers
  }

  const {
    loginForm,
    email,
    password,
    given
  }: Props = $props()
  // svelte-ignore state_referenced_locally
  const [formProps, error, submitting, attempt] = getForm(loginForm, given)
  // svelte-ignore state_referenced_locally
  const [emailProps] = email
  // svelte-ignore state_referenced_locally
  const [passwordProps] = password
</script>

<form {...$formProps}>
  <input
    {...$emailProps}
    name="email"
  />
  <input
    {...$passwordProps}
    name="password"
  />
  <button disabled={$submitting}>Sign in</button>
  <output>{$attempt}:{$error}</output>
</form>
