<script lang="ts">
  import type { ReadableSignal } from '@nano_kit/store'
  import type { Form } from '@nano_kit/form'
  import { getForm } from '../src/index.js'

  type Binding = readonly [ReadableSignal<object>, ReadableSignal<readonly unknown[]>]

  interface Props {
    loginForm: Form
    email: Binding
    password: Binding
  }

  const {
    loginForm,
    email,
    password
  }: Props = $props()
  // svelte-ignore state_referenced_locally
  const [formProps] = getForm(loginForm)
  // svelte-ignore state_referenced_locally
  const [emailProps] = email
  // svelte-ignore state_referenced_locally
  const [passwordProps] = password
</script>

<!--
  The email stands before the form element and belongs to it by the `form` attribute,
  the password is no control of a form to the browser
-->
<input
  {...$emailProps}
  name="email"
  form="login"
/>
<form
  {...$formProps}
  id="login"
>
  <div
    {...$passwordProps}
    role="textbox"
    tabindex="0"
  ></div>
</form>
