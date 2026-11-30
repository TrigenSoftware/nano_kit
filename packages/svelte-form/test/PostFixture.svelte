<script lang="ts">
  import type { Form } from '@nano_kit/form'
  import { getForm } from '../src/index.js'

  interface Props {
    postForm: Form<[published: boolean]>
  }

  const { postForm }: Props = $props()
  // svelte-ignore state_referenced_locally
  const [{ submit }] = postForm
  // Enter saves a draft
  // svelte-ignore state_referenced_locally
  const [formProps] = getForm(postForm, undefined, false)
</script>

<form {...$formProps}>
  <button>Save a draft</button>
  <button
    type="button"
    onclick={() => submit(true)}
  >
    Publish
  </button>
</form>
