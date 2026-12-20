<script lang="ts">
  import { computed } from '@nano_kit/store'
  import { getInject } from '@nano_kit/svelte'
  import { Page$ } from '@nano_kit/router'

  const pageAccessor = getInject(Page$)
  const page = computed(() => pageAccessor())
  const Page = $derived($page?.default)
  const fail = $derived($page?.fail)
</script>

{#if Page && !fail}
  <Page />
{:else if Page}
  <svelte:boundary onerror={fail}>
    <Page />
  </svelte:boundary>
{/if}
