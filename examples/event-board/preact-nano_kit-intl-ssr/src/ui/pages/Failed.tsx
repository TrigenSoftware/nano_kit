import {
  useInject,
  useSignal
} from '@nano_kit/preact'
import {
  lang,
  meta,
  title,
  useLocation,
  useSyncHead
} from '@nano_kit/preact-router'
import { inject } from '@nano_kit/store'
import { string } from '@nano_kit/intl'
import { Intl$ } from '#src/stores/intl'

function Messages$() {
  const { messages } = inject(Intl$)

  return messages('failed', {
    pageTitle: string(),
    eyebrow: string(),
    title: string(),
    description: string(),
    tryAgain: string()
  })
}

export function Stores$() {
  const [$t] = inject(Messages$)

  return [$t]
}

// The page goes without the layout, so it sets the tags that the layout sets for the other pages
export function Head$() {
  const { $locale } = inject(Intl$)
  const [$t] = inject(Messages$)

  return [
    lang($locale),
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
  const [$t, $messagesError, $messagesPending] = useInject(Messages$)
  const t = useSignal($t)
  const messagesError = useSignal($messagesError)
  const messagesPending = useSignal($messagesPending)
  const location = useLocation()

  // And syncs the head, as the layout does for the other pages
  useSyncHead()

  if (messagesError) {
    return (
      <main className='container main'>
        <section className='page message-block' aria-busy={messagesPending}>
          <div className='notice notice_error'>
            {messagesError}
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className='container main'>
      <section
        className='page message-block'
        aria-busy={messagesPending}
      >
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

        {messagesPending && (
          <div className='message-block__overlay' role='status' aria-live='polite'>
            <div className='loading-overlay__content'>
              <span className='loading-overlay__spinner' aria-hidden='true' />
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
