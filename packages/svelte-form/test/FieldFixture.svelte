<script lang="ts">
  import type { ReadableSignal } from '@nano_kit/store'

  interface Props {
    binding: readonly [ReadableSignal<object>, ReadableSignal<readonly unknown[]>]
    tag?: 'input' | 'textarea' | 'select' | 'button'
  }

  const {
    binding,
    tag = 'input'
  }: Props = $props()
  // svelte-ignore state_referenced_locally
  const [fieldProps, errors] = binding
</script>

{#if tag === 'textarea'}
  <textarea {...$fieldProps}></textarea>
{:else if tag === 'select'}
  <select {...$fieldProps}>
    <option value="free">Free</option>
    <option value="pro">Pro</option>
  </select>
{:else if tag === 'button'}
  <button
    type="button"
    {...$fieldProps}
  ></button>
{:else}
  <input {...$fieldProps} />
{/if}
<output>{$errors.join(',')}</output>
