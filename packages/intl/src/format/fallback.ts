import type {
  AnyFormat,
  Format,
  MessageFormat
} from './format.type.js'

/**
 * Create a format that takes a value in place of a missing one.
 * @param format - Format of a text, a value or a message.
 * @param value - What to format when there is no translation or the value is `null` or `undefined`.
 * @returns Format that always has what to format.
 */
export function fallback<I, V, O extends string | undefined>(
  format: MessageFormat<I, V, O>,
  value: NoInfer<I>
): MessageFormat<I, V, O, O>

export function fallback<I, O, M, P = never>(
  format: Format<I, O, M, P>,
  value: NoInfer<I>
): Format<I, O, O, P>

/* @__NO_SIDE_EFFECTS__ */
export function fallback(format: AnyFormat<unknown>, value: unknown): AnyFormat<unknown> {
  return (input, locale, options) => format(input ?? value, locale, options)
}
