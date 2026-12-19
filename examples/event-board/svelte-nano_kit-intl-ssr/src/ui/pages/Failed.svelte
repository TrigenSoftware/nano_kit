<script module lang="ts">
  import { inject } from '@nano_kit/store'
  import {
    lang,
    meta,
    title
  } from '@nano_kit/svelte-router'
  import { Intl$ } from '#src/stores/intl'

  function Messages$() {
    const { messages } = inject(Intl$)

    return messages('failed')
  }

  export function Stores$() {
    const [t] = inject(Messages$)

    return [t]
  }

  // The page goes without the layout, so it sets the tags that the layout sets for the other pages
  export function Head$() {
    const { $shownLocale: shownLocale } = inject(Intl$)
    const [t] = inject(Messages$)

    return [
      lang(shownLocale),
      title(t.$pageTitle),
      meta({
        charSet: 'utf-8'
      }),
      meta({
        name: 'viewport',
        content: 'width=device-width, initial-scale=1'
      })
    ]
  }
</script>

<script lang="ts">
  import { getInject } from '@nano_kit/svelte'
  import {
    getLocation,
    syncHead
  } from '@nano_kit/svelte-router'

  const [t] = getInject(Messages$)
  const location = getLocation()

  // And syncs the head, as the layout does for the other pages
  syncHead()
</script>

<main class="container main">
  <section class="page">
    <div class="page__header">
      <p class="eyebrow">{$t.eyebrow}</p>
      <h1>{$t.title}</h1>
      <p>
        {$t.description}
      </p>
    </div>

    <!-- A plain link loads the document anew: it works without the client, and a chunk that a deploy has removed comes back only with a reload. Without the hash, which would only scroll the page -->
    <a class="button" href={$location.pathname + $location.search}>
      {$t.tryAgain}
    </a>
  </section>
</main>
