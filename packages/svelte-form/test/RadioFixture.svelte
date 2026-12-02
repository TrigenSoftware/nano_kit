<script lang="ts">
  import type { ReadableSignal } from '@nano_kit/store'

  interface Props {
    bindings: (readonly [ReadableSignal<object>, ReadableSignal<readonly unknown[]>])[]
  }

  const { bindings }: Props = $props()
  // svelte-ignore state_referenced_locally
  const [[firstProps], [secondProps]] = bindings
</script>

<input {...$firstProps} />
<input {...$secondProps} />
