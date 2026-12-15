<script lang="ts">
  import type {
    Accessor,
    InjectionProvider
  } from '@nano_kit/store'
  import type { Navigation } from '@nano_kit/router'
  import { setInjectionContext } from '@nano_kit/svelte'
  import {
    getBlocker,
    getNavigationBlocker
  } from '../src/hooks.js'

  interface Props {
    context?: InjectionProvider[]
    navigation?: Navigation
    when?: Accessor<boolean>
  }

  const props: Props = $props()
  let text = $state('')

  // svelte-ignore state_referenced_locally
  setInjectionContext(props.context ?? [])

  // svelte-ignore state_referenced_locally
  const when = props.when ?? (() => text !== '')
  // svelte-ignore state_referenced_locally
  const [blocked, proceed, cancel] = props.navigation
    ? getNavigationBlocker(props.navigation, when)
    : getBlocker(when)
</script>

<button onclick={() => text = 'text'}>Type</button>
{#if $blocked}
  <button onclick={proceed}>Leave</button>
  <button onclick={cancel}>Stay</button>
{/if}
