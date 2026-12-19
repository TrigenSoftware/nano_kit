import {
  $get,
  isFunction
} from '@nano_kit/store'
import type { Nullish } from '../utils.type.js'
import type { AnyFormat } from './format.type.js'

type Formats = Partial<Record<string, AnyFormat>>

/**
 * A text with the formats of its placeholders, before the values go in.
 * @internal
 */
export type Template = [text: string | Nullish, formats?: Formats]

/**
 * Values of a call as they came, signals among them.
 * @internal
 */
export type Values = Record<string, unknown>

// Without values it tells whether there is a text at all
type GetTemplate = (values?: Values) => Template

interface Message {
  t?: GetTemplate
}

// Parts of the texts by the texts. They come from translations, so there are as many as the translations hold
const splits: Record<string, string[]> = {
  // No prototype: a text can be named as an inherited property
  // oxlint-disable-next-line trigen/naming-convention
  __proto__: null as never
}

/**
 * Fill the placeholders of a text. The text is split before the values go in, so a value is never read as a placeholder.
 * @internal
 * @param text - Text to fill.
 * @param formats - Formats by the names of placeholders. A placeholder without one takes its value as it is.
 * @param locale - Locale to format in.
 * @param values - Values of the call.
 * @returns The filled text.
 */
export function fill(text: string, formats: Formats, locale: string, values: Values) {
  const parts = splits[text] ??= text.split(/{([^{}\s]+)}/)
  let filled = parts[0]

  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i]
    const value = $get(values[key])
    const format = formats[key]
    let formatted: unknown = format ? format(value, locale) : value

    if (isFunction(formatted)) {
      formatted = formatted(value)
    }

    if (import.meta.env.DEV && (formatted === undefined || formatted === null)) {
      console.warn(`[nano_kit/intl] Parameter "${key}" has no value, so its placeholder renders as an empty string`)
    }

    filled += (formatted as string ?? '') + parts[i + 1]
  }

  return filled
}

/**
 * Get the template of what a text format gives.
 * @internal
 * @param message - Text, or a message function.
 * @param values - Values of the call. Without them the text only tells that there is one.
 * @returns The template.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getTemplate(message: unknown, values?: Values): Template {
  return (message as Message | Nullish)?.t?.(values) ?? [message as string]
}

/**
 * Function that renders a message in its own way and hands no template over.
 * @internal
 */
export interface MessageWrapper {
  t?: undefined
  (values: Values): unknown
}

/**
 * Mark a function around a message, so that in development a missing translation of the message is reported.
 * @internal
 * @param wrapper - The function.
 * @param message - What it renders.
 */
export function markWrapper(wrapper: MessageWrapper, message: unknown) {
  if (isFunction(message) && 't' in message) {
    wrapper.t = undefined
  }
}

/**
 * Create a message function. It hands its template over to a format around it, which adds its own part,
 * so whatever the nesting the outermost message fills the text, once.
 * @internal
 * @param t - Function that returns the template for the values of the call.
 * @param locale - Locale to format in.
 * @returns The message function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function createMessage(t: GetTemplate, locale: string) {
  const message = (values: Values) => {
    const [text, formats] = t(values)

    return text && fill(text, formats!, locale, values)
  }

  message.t = t

  return message
}

/**
 * Format the translations under the keys of the formats. The others stay as they are.
 * @internal
 * @param messages - Copy of the translations by keys, the messages go into it.
 * @param formats - Formats by keys.
 * @param locale - Locale to format in.
 * @returns Messages by keys.
 */
export function formatEach(messages: Record<string, unknown>, formats: Formats | undefined, locale: string) {
  for (const key in formats) {
    messages[key] = formats[key]!(messages[key], locale)
  }

  return messages
}
