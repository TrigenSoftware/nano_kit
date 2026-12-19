import type {
  UrlUpdate,
  UrlObject,
  HistoryAction,
  Location
} from './types.js'

/**
 * Removes the trailing slash from the path of a href. The search and the hash stay as they are.
 * @param path - The path or href string to process.
 * @returns The string without the trailing slash of its path.
 */
/* @__NO_SIDE_EFFECTS__ */
export function removeTrailingSlash(path: string) {
  return path.replace(/^([^?#]+)\/(?![^?#])/, '$1')
}

/**
 * Parses a href string into a URL object.
 * @param href - The href string to parse.
 * @returns URL object representing the parsed href.
 */
/* @__NO_SIDE_EFFECTS__ */
export function parseHref(href: string) {
  return new URL(removeTrailingSlash(href), 'http://a')
}

/**
 * Parses the initial href of a navigation, such as the URL of a request, into a URL object.
 * The path is read after a host of its own, so `//x` or `///` stays a path and never fails.
 * A full URL is parsed as it is, and a broken one ends up in a path that no route has.
 * @param href - The href string to parse.
 * @returns URL object representing the parsed href.
 */
/* @__NO_SIDE_EFFECTS__ */
export function parseInitialHref(href: string) {
  try {
    return new URL(href.startsWith('/') ? `http://a${href}` : href, 'http://a')
  } catch {
    return new URL(`http://a${href}`)
  }
}

/**
 * Creates a location of a URL. The path goes without its trailing slash.
 * The href is always a path of the current origin, so navigation to it never leaves the app.
 * @param url - The object with the pathname, search and hash.
 * @param action - The history action that led to the location.
 * @returns Location object.
 */
/* @__NO_SIDE_EFFECTS__ */
export function createLocation(
  {
    pathname,
    search,
    hash
  }: UrlObject,
  action: HistoryAction = null
): Location {
  const path = removeTrailingSlash(pathname)

  return {
    pathname: path,
    search,
    hash,
    // The URL parser gives a pathname like `//host` for dot segments (`/posts/..//host`)
    // and like `https://host` for a scheme of the input (`x:https://host`), and a browser
    // reads such a href, or one that starts with `/\`, as another host: one slash keeps it a path
    href: path.replace(/^[/\\]*/, '/') + search + hash,
    action
  }
}

/**
 * Creates the location that an update leads to from the given one.
 * A string is resolved as a link of the page is: `?page=2` changes the search, `#top` the hash.
 * An object changes the given parts and keeps the others.
 * @param url - The location to start from.
 * @param update - Href string or object with parts of the URL.
 * @param action - The history action that leads to the location.
 * @returns Location object.
 */
/* @__NO_SIDE_EFFECTS__ */
export function updateLocation(
  url: UrlObject,
  update: string | UrlUpdate,
  action?: HistoryAction
): Location {
  const isHref = typeof update === 'string'
  const next = new URL(isHref ? update : update.pathname ?? '', `http://a${url.pathname}${url.search}`)

  if (!isHref) {
    next.search = `${update.searchParams ?? update.search ?? url.search}`
    next.hash = update.hash ?? url.hash
  }

  return createLocation(next, action)
}

/**
 * Updates a href string with navigation changes.
 * @param href - The original href string to update.
 * @param update - Href string or object with parts of the URL.
 * @returns Updated href string.
 */
/* @__NO_SIDE_EFFECTS__ */
export function updateHref(href: string, update: string | UrlUpdate): string {
  return updateLocation(parseHref(href), update).href
}

/**
 * Decodes a part of a URL. A broken escape, like the lone `%` of `100%`, keeps it as it is instead of throwing.
 * @param value - The part to decode.
 * @returns The decoded part.
 */
/* @__NO_SIDE_EFFECTS__ */
export function decode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
