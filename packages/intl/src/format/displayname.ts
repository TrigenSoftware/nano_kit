import type { AnyFormat } from './format.type.js'
import {
  type IntlFormat,
  intlformat
} from './intlformat.js'

/**
 * Create a format of a code, like one of a currency, a language or a region: its name in the locale.
 * @param options - `Intl.DisplayNames` options with a required `type`.
 * @returns Format that gives the name. For a code without one it gives the code, or `undefined` with `fallback: 'none'`.
 */
export function displayname(
  options: Intl.DisplayNamesOptions & { fallback?: 'code' }
): IntlFormat<string, Partial<Intl.DisplayNamesOptions>>

export function displayname(
  options: Intl.DisplayNamesOptions
): IntlFormat<string, Partial<Intl.DisplayNamesOptions>, string | undefined>

/* @__NO_SIDE_EFFECTS__ */
export function displayname(options: Intl.DisplayNamesOptions): AnyFormat<unknown> {
  return intlformat(
    Intl.DisplayNames,
    options,
    (names: Intl.DisplayNames) => (code: string) => names.of(code)
  )
}
