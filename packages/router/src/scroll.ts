import type { Location } from './types.js'
import { decode } from './utils.js'

/**
 * Reset scroll position to the top of the page.
 */
export function resetScroll() {
  window.scrollTo(0, 0)
}

function findAnchor(id: string) {
  return document.getElementById(id) || document.getElementsByName(id)[0]
}

/**
 * Scroll to an anchor on the page.
 * @param hash - The anchor hash (e.g., #section1)
 * @param options - `scrollIntoView` options
 */
export function scrollToAnchor(hash: string, options?: ScrollIntoViewOptions) {
  const id = hash.slice(1)

  if (id) {
    // The hash of a URL comes encoded. As in a browser, the id is looked up as it is first
    (findAnchor(id) || findAnchor(decode(id)))?.scrollIntoView(options)
  }
}

/**
 * Utility class to save and restore scroll positions using session storage.
 * Where the browser denies the storage, as with all cookies blocked, no position is saved.
 */
export class ScrollRestorator {
  readonly #storageKeyPrefix: string

  /**
   * Create a ScrollRestorator instance.
   * @param storageKeyPrefix - Prefix for session storage keys
   */
  constructor(storageKeyPrefix = 'krsp-') {
    this.#storageKeyPrefix = storageKeyPrefix
  }

  /**
   * Save the current scroll position for the given location.
   * @param location - The location object
   */
  save(location: Pick<Location, 'href'>) {
    try {
      sessionStorage.setItem(this.#storageKeyPrefix + location.href, String(window.scrollY))
    } catch {}
  }

  /**
   * Restore the scroll position for the given location.
   * @param location - The location object
   * @returns True if a saved position was restored, false otherwise
   */
  restore(location: Pick<Location, 'href'>) {
    try {
      const value = sessionStorage.getItem(this.#storageKeyPrefix + location.href)

      if (value) {
        window.scrollTo(0, Number(value))
        this.clear(location)
      }

      return Boolean(value)
    } catch {
      return false
    }
  }

  /**
   * Clear the saved scroll position for the given location.
   * @param location - The location object
   */
  clear(location: Pick<Location, 'href'>) {
    try {
      sessionStorage.removeItem(this.#storageKeyPrefix + location.href)
    } catch {}
  }
}
