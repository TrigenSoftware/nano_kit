/**
 * Token for the headers to send with the requests that a store makes on behalf of the reader, such as `X-Forwarded-For`.
 * In the browser the requests are the reader's own, so there is nothing to forward.
 * During server rendering it holds what the server chose to forward from the incoming request.
 * @returns The headers to forward, none in the browser.
 */
export function ForwardedHeaders$(): Record<string, string> {
  return {}
}
