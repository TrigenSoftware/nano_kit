import type { CollectionEntry } from 'astro:content'

type DocsEntry = CollectionEntry<'docs'>

/**
 * The home page and 404 share the site cover.
 * @param entry - Docs entry.
 * @returns Whether to generate a separate image for this page.
 */
export function hasOgImage(entry: DocsEntry) {
  return entry.data.template !== 'splash'
}

/**
 * @param entry - Docs entry.
 * @returns The search title without the site name, which is already in the card header.
 */
export function getOgTitle(entry: DocsEntry) {
  const title = entry.data.head.find(tag => tag.tag === 'title')?.content ?? entry.data.title

  return title.replace(/ ✧ Nano Kit$/, '')
}
