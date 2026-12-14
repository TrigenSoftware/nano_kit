import type { FormatContext } from '../types.js'
import type { Format } from './types.js'
import { intlformat } from './intlformat.js'

type NameOptions = Partial<Intl.DisplayNamesOptions>
type CodeOptions = Intl.DisplayNamesOptions & { fallback?: 'code' }

// A call can disable the code fallback. The scheme still uses its original return type.
type DisplayNameFormat<O, R = string | undefined> = false extends O
  ? Format<string | undefined, R>
  : {
    <P extends NameOptions | undefined>(
      ctx: FormatContext,
      input: string | undefined,
      options: P
    ): P extends Partial<CodeOptions> | undefined ? R : string | undefined
  } & Format<string | undefined, R, NameOptions>

/**
 * Looks up the localized name of a code.
 * @param options - `Intl.DisplayNames` options with a required `type`, or `false` to keep the code.
 * @returns Formatter that returns the name, the code, or `undefined` for a missing value or an unavailable name with `fallback: 'none'`.
 */
export function displayname<O extends Intl.DisplayNamesOptions | false>(
  options: O
): DisplayNameFormat<O>

/**
 * Looks up a name and keeps the code when the locale has no name for it.
 * @param fallback - Code to look up when the input is `undefined` or `null`.
 * @param options - `Intl.DisplayNames` options with the default code fallback, or `false` to keep the code.
 * @returns Formatter that returns the localized name or the code.
 */
export function displayname<O extends false | CodeOptions>(
  fallback: string,
  options: O
): DisplayNameFormat<O, string>

/**
 * Looks up a name with a fallback code for missing input.
 * @param fallback - Code to look up when the input is `undefined` or `null`.
 * @param options - `Intl.DisplayNames` options, or `false` to keep the code.
 * @returns Formatter that can return `undefined` when the locale has no name for the code and `fallback` is `'none'`.
 */
export function displayname<O extends Intl.DisplayNamesOptions | false>(
  fallback: string,
  options: O
): DisplayNameFormat<O>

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
