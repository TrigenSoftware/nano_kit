import type {
  Accessor,
  AnyFn,
  EmptyValue,
  ReadableSignal,
  ResolvedLike
} from '@nano_kit/store'
import type { AnyFormat } from './format/format.type.js'

export type AnyNamespaceTranslationData = Record<string, any>

export type AnyTranslationData = Record<string, AnyNamespaceTranslationData>

export type TranslationData<T extends AnyTranslationData> = {
  [K in keyof T]: AnyNamespaceTranslationData
}

/**
 * Loader of all the translations of a locale.
 */
export type FullLoader<T> = ResolvedLike<T | EmptyValue>

/**
 * Loader of the translations of one namespace.
 */
export type NamespaceLoader<T> = <K extends keyof T>(namespace: K) => ResolvedLike<T[K] | EmptyValue>

/**
 * Formats of the messages of a namespace by their keys. A key without a format gives its translation.
 */
export type MessagesScheme<T extends AnyNamespaceTranslationData> = Record<string, AnyFormat> & {
  [K in keyof T]?: (input: Exclude<T[K], undefined>, locale: string) => unknown
}

export type Messages<
  T extends AnyNamespaceTranslationData,
  S extends Record<string, AnyFormat> = Record<never, never>
> = Partial<Omit<T, keyof S>> & {
  [K in keyof S]: ReturnType<S[K]>
}

type MessageKeys<
  T extends AnyNamespaceTranslationData,
  S extends Record<string, AnyFormat>
> = string extends keyof T
  ? keyof S & string
  : keyof Messages<T, S> & string

export type MessageSignals<
  T extends AnyNamespaceTranslationData,
  S extends Record<string, AnyFormat>
> = {
  [K in MessageKeys<T, S> as `$${K}`]: ReadableSignal<Messages<T, S>[K]>
}

// Keeps both signatures of a message: the one of a value and the one of a value that can be missing
type MessageFunction<M> = M extends {
  (...args: infer P): infer R
  (...args: infer Q): infer S
}
  ? {
    (...args: P): ReadableSignal<R>
    (...args: Q): ReadableSignal<S>
  }
  : never

export type MessageFunctions<S extends Record<string, AnyFormat>> = {
  [K in keyof S as ReturnType<S[K]> extends AnyFn ? K : never]: MessageFunction<ReturnType<S[K]>>
}

/**
 * Signal of the messages of a namespace. `$t.$key` is a signal of one message, and `$t.key(values)`
 * a signal of what a message function renders.
 */
export type MessagesAccessor<
  T extends AnyNamespaceTranslationData,
  S extends Record<string, AnyFormat>
> = ReadableSignal<Messages<T, S>>
  & MessageSignals<T, S>
  & MessageFunctions<S>

/**
 * Create reactive messages of a namespace.
 * @param namespace - Key of the namespace in the translations.
 * @param scheme - Formats of the messages by their keys.
 * @returns Tuple of the messages, the message of the load error and whether they are loading.
 */
export type MessagesFactory<T extends TranslationData<T>> = <K extends keyof T, S extends MessagesScheme<T[K]> = {}>(
  namespace: K,
  scheme?: S
) => readonly [
  $messages: MessagesAccessor<T[K], S>,
  $error: ReadableSignal<string | null>,
  $pending: ReadableSignal<boolean>
]

/**
 * Messages loaded by namespaces. Each namespace keeps the previous locale until its translations load.
 */
export interface NamespaceIntlContext<L extends string, T extends TranslationData<T> = AnyTranslationData> {
  /**
   * Active locale.
   */
  $locale: Accessor<L>
  messages: MessagesFactory<T>
}

/**
 * Messages loaded all at once.
 */
export interface IntlContext<L extends string, T extends TranslationData<T> = AnyTranslationData> extends NamespaceIntlContext<L, T> {
  /**
   * Locale shown: the previous one until the translations of the active one load.
   */
  $locale: ReadableSignal<L>
  /**
   * Message of the error the load failed with, `null` without one.
   */
  $error: ReadableSignal<string | null>
  $loading: ReadableSignal<boolean>
}
