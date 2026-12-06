/**
 * Escapes text to match it as it is in a regular expression.
 * @param text - The text.
 * @returns The escaped text.
 */
export function escape(text: string) {
  return text.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')
}

/**
 * Matches a message by its start, written out.
 * @param text - The start of the message.
 * @returns The expected error.
 */
export function startsWith(text: string) {
  return {
    message: new RegExp(`^${escape(text)}`)
  }
}
