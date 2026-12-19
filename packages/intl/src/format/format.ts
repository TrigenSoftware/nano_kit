import { $get } from '@nano_kit/store'
import { $read } from '../utils.js'
import type {
  AnyFormat,
  Format,
  Formatter
} from './format.type.js'

/**
 * Create a message that formats a value of the call rather than the translation.
 * @param type - Format of the value.
 * @returns Format that gives a function of the value. The function of an `Intl` format takes options that override those of the format for one call. The value and each option can be a signal or an accessor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function format<F extends AnyFormat<unknown>>(
  type: F
): Format<unknown, Formatter<F>, Formatter<F>> {
  return (_, locale) => (
    (value: unknown, options?: object) => type($get(value), locale, options && $read(options))
  ) as Formatter<F>
}
