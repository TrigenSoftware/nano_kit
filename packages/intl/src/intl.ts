import {
  type Accessor,
  type AnyFn,
  type EmptyValue,
  type ReadableSignal,
  type ResolvedLike,
  computed,
  isFunction
} from '@nano_kit/store'
import type {
  AnyNamespaceTranslationData,
  AnyTranslationData,
  FullLoader,
  IntlContext,
  NamespaceIntlContext,
  NamespaceLoader,
  TranslationData
} from './intl.type.js'
import type { AnyFormat } from './format/format.type.js'
import { formatEach } from './format/message.js'

/**
 * Hold the translations shown with their locale, so both switch at once, when the translations of the next locale load.
 * @param loader - Data of the loader, its error and whether it is loading.
 * @param $locale - Active locale.
 * @returns Signal of the translations and their locale, the message of the error and whether the next ones are loading.
 */
function hold([$data, $error, $pending]: ResolvedLike<AnyNamespaceTranslationData | EmptyValue>, $locale: Accessor<string>) {
  return [
    computed<[data: AnyNamespaceTranslationData | EmptyValue, locale: string]>((shown) => {
      // Read on every run: a query loads, and SSR waits for the load, only through this dependency
      const data = $data()

      // A failed load leaves the data of the previous locale, while a query can fail to refresh the data of this one
      return !shown || data && !$pending() && (data !== shown[0] || !$error()) ? [data, $locale()] : shown
    }),
    // A query gives a message, and `resolved` whatever the promise was rejected with
    computed(() => ($error() as Error | EmptyValue)?.message ?? $error() ?? null),
    $pending
  ] as const
}

/**
 * Give the signal of messages the shortcuts: `$t.$key`, a signal of one message,
 * and `$t.key(values)`, a signal of what a message function renders.
 * @param $messages - Signal of messages.
 * @param scheme - Formats of the messages.
 * @returns The signal with the shortcuts.
 */
function withShortcuts($messages: ReadableSignal<Record<string, unknown>>, scheme: Record<string, AnyFormat>) {
  const shortcuts: Record<string, unknown> = {}

  return new Proxy($messages, {
    get(_, key: string, $t: Record<string, Accessor<AnyFn>>) {
      // oxlint-disable-next-line typescript/prefer-string-starts-ends-with -- a key can be a symbol, which has no `startsWith`
      if (key[0] === '$') {
        const name = key.slice(1)

        return shortcuts[key] ??= computed(() => $messages()[name])
      }

      // `node` is of the signal itself. Anything else the scheme names goes first, even `name` and `length` of a function
      if (key !== 'node' && Object.hasOwn(scheme, key)) {
        const $message = $t[`$${key}`]

        return shortcuts[key] ??= (...args: unknown[]) => computed<unknown>(() => $message()(...args))
      }

      return $messages[key as keyof typeof $messages]
    }
  })
}

/**
 * Create internationalization of an app from a loader of all the translations of a locale.
 * @param $locale - Active locale.
 * @param loader - Translations of the active locale, like `resolved` or a query gives.
 * @returns The locale shown, the state of loading and `messages`.
 */
export function intl<L extends string, T extends TranslationData<T> = AnyTranslationData>(
  $locale: Accessor<L>,
  loader: FullLoader<T>
): IntlContext<L, T>

/**
 * Create internationalization of an app from a loader of one namespace.
 * @param $locale - Active locale.
 * @param loader - Function that returns the translations of a namespace in the active locale, like `resolved` or a query gives.
 * @returns The active locale and `messages`.
 */
export function intl<L extends string, T extends TranslationData<T> = AnyTranslationData>(
  $locale: Accessor<L>,
  loader: NamespaceLoader<T>
): NamespaceIntlContext<L, T>

/* @__NO_SIDE_EFFECTS__ */
export function intl(
  $locale: Accessor<string>,
  loader: FullLoader<AnyTranslationData> | NamespaceLoader<AnyTranslationData>
): any {
  const [$all, $error, $loading] = isFunction(loader) ? [] : hold(loader, $locale)

  return {
    $locale: $all ? computed(() => $all()[1]) : $locale,
    $error,
    $loading,
    messages(namespace: string, scheme: Record<string, AnyFormat> = {}) {
      const [$shown, $messagesError, $pending] = $all ? [$all, $error, $loading] : hold((loader as NamespaceLoader<AnyTranslationData>)(namespace), $locale)
      const $messages = computed(() => {
        const [shown, locale] = $shown()
        const data = $all ? shown?.[namespace] as AnyNamespaceTranslationData | EmptyValue : shown
        const messages = formatEach({
          ...data
        }, scheme, locale)

        if (import.meta.env.DEV && data) {
          for (const key in scheme) {
            const message = messages[key]

            // A function without `t` formats a value of the call, so it may have no translation
            if (!(key in data) && (!isFunction(message) || 't' in message)) {
              console.warn(`[nano_kit/intl] Missing message "${namespace}.${key}" for locale "${locale}"`)
            }
          }
        }

        return messages
      })

      return [withShortcuts($messages, scheme), $messagesError, $pending]
    }
  }
}
