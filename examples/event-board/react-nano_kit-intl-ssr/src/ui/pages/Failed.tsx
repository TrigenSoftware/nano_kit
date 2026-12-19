import {
  useInject,
  useSignal
} from '@nano_kit/react'
import {
  lang,
  meta,
  title,
  useLocation,
  useSyncHead
} from '@nano_kit/react-router'
import { inject } from '@nano_kit/store'
import { Intl$ } from '#src/stores/intl'

function Messages$() {
  const { messages } = inject(Intl$)

  return messages('failed')
}

export function Stores$() {
  const [$t] = inject(Messages$)

  return [$t]
}

// The page goes without the layout, so it sets the tags that the layout sets for the other pages
export function Head$() {
  const { $shownLocale } = inject(Intl$)
  const [$t] = inject(Messages$)

  return [
    lang($shownLocale),
    title($t.$pageTitle),
    meta({
      charSet: 'utf-8'
    }),
    meta({
      name: 'viewport',
      content: 'width=device-width, initial-scale=1'
    })
  ]
}

export default function FailedPage() {
  const [$t] = useInject(Messages$)
  const t = useSignal($t)
  const location = useLocation()

  // And syncs the head, as the layout does for the other pages
  useSyncHead()

  return (
    <main className='container main'>
      <section className='page'>
        <div className='page__header'>
          <p className='eyebrow'>{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p>
            {t.description}
          </p>
        </div>

        {/* A plain link loads the document anew: it works without the client, and a chunk that a deploy has removed comes back only with a reload. Without the hash, which would only scroll the page */}
        <a className='button' href={location.pathname + location.search}>
          {t.tryAgain}
        </a>
      </section>
    </main>
  )
}
