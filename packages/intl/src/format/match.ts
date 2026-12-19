import {
  type Signalish,
  $get,
  identity,
  isFunction
} from '@nano_kit/store'
import type {
  Nullish,
  UnionToIntersection
} from '../utils.type.js'
import type {
  AnyFormat,
  FormatsInput,
  MessageFormat,
  TextFormat,
  TextValues
} from './format.type.js'
import {
  createMessage,
  getTemplate
} from './message.js'

export type CasesFormats = Partial<Record<string, TextFormat>>

/**
 * Values that pick a case and fill the placeholders of the cases.
 */
export type MatchValues<K extends string, C extends CasesFormats, T = string | number> = {
  [P in K]: Signalish<T>
} & UnionToIntersection<TextValues<C[keyof C]>>

/**
 * Formats of cases, made by `cases` or `forms`.
 */
export interface Cases<C extends CasesFormats> {
  f: C
}

/**
 * Function that picks a case.
 */
export type GetKey = (value: any, locale: string, cases: Record<string, unknown>) => string | number

/**
 * Give formats to the cases of `match`.
 * @param formats - Formats of texts by the values of the parameter.
 * @returns Formats for `match`.
 */
/* @__NO_SIDE_EFFECTS__ */
export function cases<const C extends CasesFormats>(formats: C): Cases<C> {
  return {
    f: formats
  }
}

/**
 * Pick a case by the value, or a default one for a value without a case.
 * @param key - Key of the default case.
 * @returns Function for `match` that picks a case.
 */
/* @__NO_SIDE_EFFECTS__ */
export function other(key: string): GetKey {
  return (value: string, _, cases) => (value in cases ? value : key)
}

/**
 * Create a format that picks one of the texts by a value.
 * @internal
 * @param param - Name of the parameter.
 * @param casesOrGetKey - Formats of the texts, or the function that picks the case.
 * @param getKey - Function that picks the case.
 * @param format - Format of the `{param}` placeholder.
 * @returns The format.
 */
/* @__NO_SIDE_EFFECTS__ */
export function pick(
  param: string,
  casesOrGetKey?: Partial<Cases<CasesFormats>> | GetKey,
  getKey: GetKey = identity,
  format?: AnyFormat
): AnyFormat {
  const pickKey = isFunction(casesOrGetKey) ? casesOrGetKey : getKey
  // A function has no `f`, so it gives no cases
  const formats = (casesOrGetKey as Partial<Cases<CasesFormats>> | undefined)?.f

  return (input: string | Record<string, unknown> | Nullish, locale) => {
    // One text serves every case
    const plain = typeof input === 'string' ? input : undefined
    const texts: Record<string, unknown> = {
      // No prototype: a value like `constructor` would pick an inherited property
      // oxlint-disable-next-line trigen/naming-convention
      __proto__: null,
      ...plain === undefined && input as object
    }

    for (const key in formats) {
      const message = formats[key]!(plain ?? texts[key], locale)

      // A case without a translation is no case, so that another one is picked
      if (getTemplate(message)[0] !== undefined) {
        texts[key] = message
      }
    }

    return createMessage((values) => {
      if (!values) {
        return [input as string]
      }

      const message = formats || plain === undefined
        ? texts[pickKey($get(values[param]), locale, texts)] ?? plain
        : plain
      const [text, inner] = getTemplate(message, values)

      return [
        text,
        {
          [param]: format,
          ...inner
        }
      ]
    }, locale)
  }
}

interface Match {
  /**
   * Create a format that picks one of the texts by a value.
   * @param param - Name of the parameter that picks the case and fills the `{param}` placeholder.
   * @param getKey - Function that picks the case, like `other`. By default the value is the key of the case.
   * @returns Format that gives a function of the values. A translation can be one text for all the cases.
   */
  <const K extends string>(
    param: K,
    getKey?: GetKey
  ): MessageFormat<Partial<Record<string, string>> | string, MatchValues<K, {}>>

  /**
   * Create a format that picks one of the texts by a value.
   * @param param - Name of the parameter that picks the case and fills the `{param}` placeholder.
   * @param cases - Formats of the texts, made by `cases`.
   * @param getKey - Function that picks the case, like `other`. By default the value is the key of the case.
   * @returns Format that gives a function of the values. A translation can be one text for all the cases.
   */
  <const K extends string, const C extends CasesFormats>(
    param: K,
    cases: Cases<C>,
    getKey?: GetKey
  ): MessageFormat<FormatsInput<C> | string, MatchValues<K, C>>
}

export const match = pick as Match
