import type {
  AnyFormat,
  FormatsInput,
  MessageFormat,
  TextFormat
} from './format.type.js'
import { intlformat } from './intlformat.js'
import {
  type Cases,
  type MatchValues,
  cases,
  pick
} from './match.js'
import { number } from './number.js'

/**
 * Key of a plural form: a category of the language, or an exact number, which goes first.
 */
export type PluralKey = Intl.LDMLPluralRule | `${number}`

export type FormsFormats = Partial<Record<PluralKey, TextFormat>>

/**
 * Options of `number`, for the form to follow the number as it is shown, and the `type` of the form.
 */
export type PluralOptions = Intl.PluralRulesOptions & Intl.NumberFormatOptions

/**
 * Give formats to the forms of `plural`.
 * @param formats - Formats of texts by the plural categories of the language or by exact numbers.
 * @returns Formats for `plural`.
 */
export const forms: <const C extends FormsFormats>(formats: C) => Cases<C> = cases

/**
 * Create a format that picks one of the plural forms by a number and formats the number in it.
 * @param param - Name of the parameter that picks the form and fills the `{param}` placeholder.
 * @param options - Options of the number and of the form, like `type: 'ordinal'` or `minimumFractionDigits`.
 * @returns Format that gives a function of the values. A translation can be one text for all the forms.
 */
export function plural<const K extends string>(
  param: K,
  options?: PluralOptions
): MessageFormat<Partial<Record<PluralKey, string>> | string, MatchValues<K, {}, number>>

/**
 * Create a format that picks one of the plural forms by a number and formats the number in it.
 * @param param - Name of the parameter that picks the form and fills the `{param}` placeholder.
 * @param forms - Formats of the forms, made by `forms`.
 * @returns Format that gives a function of the values. A translation can be one text for all the forms.
 */
export function plural<const K extends string, const C extends FormsFormats>(
  param: K,
  forms: Cases<C>
): MessageFormat<FormatsInput<C> | string, MatchValues<K, C, number>>

/**
 * Create a format that picks one of the plural forms by a number and formats the number in it.
 * @param param - Name of the parameter that picks the form and fills the `{param}` placeholder.
 * @param options - Options of the number and of the form, like `type: 'ordinal'` or `minimumFractionDigits`.
 * @param forms - Formats of the forms, made by `forms`.
 * @returns Format that gives a function of the values. A translation can be one text for all the forms.
 */
export function plural<const K extends string, const C extends FormsFormats>(
  param: K,
  options: PluralOptions,
  forms: Cases<C>
): MessageFormat<FormatsInput<C> | string, MatchValues<K, C, number>>

/* @__NO_SIDE_EFFECTS__ */
export function plural(
  param: string,
  options?: PluralOptions | Cases<FormsFormats>,
  forms?: Cases<FormsFormats>
): AnyFormat<unknown> {
  const select = intlformat(Intl.PluralRules, options, rules => (count: number) => rules.select(count))

  // `options` can be the forms: `Intl` ignores their `f`, and `pick` finds none in the options
  return pick(param, forms ?? options as Cases<FormsFormats>, (count: number, locale, known) => (
    [count, select(count, locale), 'other', 'many'].find(key => key in known)!
  ), number(options as PluralOptions))
}
