import { isFunction } from '@nano_kit/store'
import type {
  AnyFormat,
  Format,
  MessageFormat
} from './format.type.js'
import { markWrapper } from './message.js'
import { raw } from './raw.js'

/**
 * Create a format of a text.
 * @returns Format that gives the text as it is.
 */
/* @__NO_SIDE_EFFECTS__ */
export function string(): Format<string, string> {
  return raw()
}

// A changed text has no template any more, so nothing can fill it from outside
type Changed<F> = F extends MessageFormat<infer I, infer V, infer O>
  ? Format<I, (values: V) => O, (values: V) => string | undefined>
  : F

type Change = (text: string, locale: string) => string

/**
 * Create a format that changes the text of another one, or the text its message function gives.
 * @internal
 * @param format - Format of a text, or of a message function.
 * @param change - Function that changes the text in the locale.
 * @returns Format that gives the changed text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function transform(format: AnyFormat<unknown>, change: Change): AnyFormat<unknown> {
  return (input, locale, options) => {
    const message = format(input, locale, options)
    const render = (text: unknown) => text && change(text as string, locale)

    if (!isFunction(message)) {
      return render(message)
    }

    const wrapper = (...args: unknown[]) => render(message(...args))

    if (import.meta.env.DEV) {
      markWrapper(wrapper, message)
    }

    return wrapper
  }
}

// The text is filled and its tags are rendered later, so the names of placeholders and tags stay as they are
function changeCase(text: string, change: (part: string) => string) {
  return text.replace(/({[^{}\s]+}|<[^<>]+>)|[^{<]+/g, (part, name?: string) => name ?? change(part))
}

type TextOutput = string | undefined | ((...args: any[]) => string | undefined)

/**
 * Create a format that puts the text of another one in upper case.
 * @param format - Format of a text, or of a message function.
 * @returns Format that gives the changed text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function uppercase<F extends AnyFormat<TextOutput>>(format: F): Changed<F> {
  return transform(format, (text, locale) => changeCase(text, part => part.toLocaleUpperCase(locale))) as Changed<F>
}

/**
 * Create a format that puts the text of another one in lower case.
 * @param format - Format of a text, or of a message function.
 * @returns Format that gives the changed text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function lowercase<F extends AnyFormat<TextOutput>>(format: F): Changed<F> {
  return transform(format, (text, locale) => changeCase(text, part => part.toLocaleLowerCase(locale))) as Changed<F>
}

/**
 * Create a format that puts the first letter of the text of another one in upper case.
 * @param format - Format of a text, or of a message function.
 * @returns Format that gives the changed text.
 */
/* @__NO_SIDE_EFFECTS__ */
export function capitalize<F extends AnyFormat<TextOutput>>(format: F): Changed<F> {
  return transform(format, (text, locale) => text[0].toLocaleUpperCase(locale) + text.slice(1)) as Changed<F>
}
