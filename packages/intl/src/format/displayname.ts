import type { Format } from './types.js'
import { intlformat } from './intlformat.js'

/**
 * Looks up the localized name of a code.
 * @param options - `Intl.DisplayNames` options with a required `type`, or `false` to keep the code.
 * @returns Formatter that returns the name, the code, or `undefined` for a missing value or an unavailable name with `fallback: 'none'`.
 */
export function displayname(
  options: Intl.DisplayNamesOptions | false
): Format<string | undefined>

/**
 * Looks up a name and keeps the code when the locale has no name for it.
 * @param fallback - Code to look up when the input is `undefined` or `null`.
 * @param options - `Intl.DisplayNames` options with the default code fallback, or `false` to keep the code.
 * @returns Formatter that returns the localized name or the code.
 */
export function displayname(
  fallback: string,
  options: false | Intl.DisplayNamesOptions & {
    fallback?: 'code'
  }
): Format<string | undefined, string>

/**
 * Looks up a name with a fallback code for missing input.
 * @param fallback - Code to look up when the input is `undefined` or `null`.
 * @param options - `Intl.DisplayNames` options, or `false` to keep the code.
 * @returns Formatter that can return `undefined` when the locale has no name for the code and `fallback` is `'none'`.
 */
export function displayname(
  fallback: string,
  options: Intl.DisplayNamesOptions | false
): Format<string | undefined>

/* @__NO_SIDE_EFFECTS__ */
export function displayname(
  optionsOrFallback: Intl.DisplayNamesOptions | false | string,
  maybeOptions?: Intl.DisplayNamesOptions | false
) {
  return intlformat<Intl.DisplayNames, string, Intl.DisplayNamesOptions>(
    Intl.DisplayNames,
    (fmt, code) => fmt.of(code),
    optionsOrFallback,
    maybeOptions
  )
}
