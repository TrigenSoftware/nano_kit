import {
  type Accessor,
  type ReadableSignal,
  type EmptyValue,
  type AnySignal,
  isFunction,
  signal,
  computed,
  untracked
} from '@nano_kit/store'
import type {
  TranslationData,
  Loader,
  MessagesScheme,
  Messages,
  AnyNamespaceTranslationData,
  AnyTranslationData,
  MessagesAccessor
} from './types.js'

type AnySignalRecord = AnySignal & Record<string, unknown>

const proxyHandler: ProxyHandler<AnySignalRecord> = {
  /* oxlint-disable */
  get($signal, key: string, receiver) {
    if (!(key in $signal)) {
      if (key[0] === '$') {
        const prop = key.slice(1)

        return $signal[key] = computed(() => $signal()[prop])
      } else if (typeof key === 'string') {
        const $prop = receiver[`$${key}`]

        return $signal[key] = (params: unknown, options?: unknown) => computed(
          () => $prop()(params, options)
        )
      }
    }

    return $signal[key]
  }
  /* oxlint-enable */
}

/**
 * Runtime context used by message formats.
 *
 * It owns the active locale, loads translation data, and exposes messages helpers
 * that bind a messages scheme to the current namespace data.
 * @template T - Translation data shape keyed by namespace name.
 */
export class IntlContext<
  L extends string,
  T extends TranslationData<T> = AnyTranslationData
> {
  readonly #loader: Loader<T>
  /**
   * Active locale accessor.
   * With a full-data loader, it keeps the previous locale until the translations of the next one load.
   */
  readonly $locale: Accessor<L>
  /**
   * Loading state for full-data loaders.
   */
  readonly $loading: ReadableSignal<boolean>
  /**
   * Loading error for full-data loaders.
   */
  readonly $error: ReadableSignal<unknown>

  /**
   * Creates an internationalization context.
   * @param $locale - Active locale accessor.
   * @param loader - Messages loader bound to the active locale.
   */
  constructor(
    $locale: Accessor<L>,
    loader: Loader<T>
  ) {
    if (isFunction(loader)) {
      this.$locale = $locale
      this.$loading = signal(false)
      this.$error = signal(undefined)
      this.#loader = loader
    } else {
      const [$data, $error, $loading] = loader
      // The locale shown last with its translations: a new locale shows once it loads
      const $shown = computed<readonly [L, T | EmptyValue]>((prev) => {
        // Read on every run: a query loads, and SSR waits for the load, only through this dependency
        const data = $data()

        return (!$loading() && data) || !prev ? [$locale(), data] : prev
      })

      this.$locale = computed(() => $shown()[0])
      this.$loading = $loading
      this.$error = $error
      this.#loader = [computed(() => $shown()[1]), $error, $loading]
    }
  }

  /**
   * Creates reactive messages for a single namespace.
   * @param namespace - Namespace key to read from loaded translation data.
   * @param scheme - Messages scheme compatible with the namespace data shape.
   * @returns A tuple with formatted messages, pending state, and loading error.
   */
  messages<K extends keyof T, S extends MessagesScheme<T[K]> = {}>(
    namespace: K,
    scheme: S = {} as S
  ) {
    const entries = Object.entries(scheme)
    const loaderResult = this.#loader
    let $data: ReadableSignal<T[K] | EmptyValue>
    let $error: ReadableSignal<unknown>
    let $pending: ReadableSignal<boolean>

    if (isFunction(loaderResult)) {
      [$data, $error, $pending] = loaderResult(namespace, entries)
    } else {
      let $translations

      [$translations, $error, $pending] = loaderResult

      $data = computed(() => $translations()?.[namespace])
    }

    const $messages = computed(() => {
      const data: AnyNamespaceTranslationData | EmptyValue = $data()
      let result: Record<string, unknown> = data ?? {}

      if (entries.length > 0) {
        result = {
          ...result
        }

        for (const [key, format] of entries) {
          // Only a format that declares a translation among its parameters is checked: those of `format()` and `choose()`
          // read none, and one around another format takes `...args`, as it does not know whether the inner one does
          if (import.meta.env.DEV && data && format.length > 1 && !(key in data)) {
            console.warn(`[nano_kit/intl] Missing message "${String(namespace)}.${key}" for locale "${untracked(this.$locale)}"`)
          }

          result[key] = format(this, data?.[key])
        }
      }

      return result as Messages<T[K], S>
    })

    return [
      new Proxy($messages as AnySignalRecord, proxyHandler) as MessagesAccessor<T[K], S>,
      $pending,
      $error
    ] as const
  }
}
