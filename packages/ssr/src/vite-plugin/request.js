// A browser names HTML when it opens a page. Tools, such as curl or wait-on, take any type, and so does
// a browser for an image or a stylesheet, but with a weight after it: `image/*,*/*;q=0.8`
const PAGE_TYPE_RE = /text\/html|\*\/\*(?!;)/

/**
 * Checks whether the request is for a page.
 * @param {import('node:http').IncomingMessage} request
 * @returns {boolean}
 */
export function isPageRequest({ method, headers: { accept } }) {
  return (method === 'GET' || method === 'HEAD') && (!accept || PAGE_TYPE_RE.test(accept))
}
