import { getCollection } from 'astro:content'
import { OGImageRoute } from 'astro-og-canvas'
import {
  getOgTitle,
  hasOgImage
} from '../../og-image.ts'

const entries = await getCollection('docs', hasOgImage)
const fonts = './node_modules/@fontsource'
/**
 * Sections with a glyph of their own, the rest share the one of the site.
 */
const sectionGlyphs: Record<string, string> = {
  store: 'star',
  'store-integrations': 'star',
  query: 'pulsar',
  router: 'ring-system',
  'router-integrations': 'ring-system'
}
const padding = 64
/**
 * Width that the glyph on the background takes on the right.
 */
const glyphWidth = 352
const titleSize = 44
/**
 * Every character of the title font is 0.6em wide.
 */
const titleColumns = Math.floor((1200 - padding * 3 - glyphWidth) / (titleSize * 0.6))

/**
 * @param text - Text to render on the card.
 * @returns Text with word joiners to prevent breaks inside package names and hyphenated words.
 */
function keepWords(text: string) {
  return text.replace(/[-/]/g, '$&⁠')
}

/**
 * @param title - Plain title from the page metadata.
 * @param columns - Characters that fit on a line.
 * @returns Lines broken at spaces for prose, or at hyphens and slashes for an Oxlint rule.
 */
function wrapTitle(title: string, columns: number) {
  const lines = ['']

  for (const word of title.split(title.includes(' ') ? /(?<= )/ : /(?<=[-/])/)) {
    if ((lines.at(-1) + word).trimEnd().length > columns) {
      lines.push('')
    }

    lines[lines.length - 1] += word
  }

  return lines.map(line => line.trimEnd())
}

/**
 * CanvasKit lacks text-wrap: balance, so narrow the title while it keeps the number of lines.
 * @param title - Plain title from the page metadata.
 * @returns A title with line breaks that make its lines as even as possible.
 */
function balanceTitle(title: string) {
  let columns = titleColumns
  let lines = wrapTitle(title, columns)
  let narrower = lines

  while (narrower.length === lines.length && narrower.every(line => line.length <= columns)) {
    lines = narrower
    columns--
    narrower = wrapTitle(title, columns)
  }

  return lines.join('\n')
}

export const {
  getStaticPaths,
  GET
} = await OGImageRoute({
  pages: Object.fromEntries(entries.map(entry => [entry.id, entry])),
  getSlug: id => id,
  getImageOptions: (id, entry) => ({
    title: balanceTitle(getOgTitle(entry)),
    description: keepWords(entry.data.description ?? '').replace(/ (\S+)$/, ' $1'),
    bgImage: {
      path: `./src/assets/og-background-${sectionGlyphs[id.replace(/\/.*/, '')] ?? 'universe'}.png`
    },
    logo: {
      path: './src/assets/og-logo.png'
    },
    padding,
    // The background covers the border, which only keeps the text off the glyph.
    border: {
      side: 'inline-end',
      width: glyphWidth
    },
    font: {
      title: {
        color: [255, 255, 255],
        size: titleSize,
        lineHeight: 1.1,
        weight: 'Bold',
        // The bold @ of Cousine is as thin as the regular one, so it comes from og-at.woff2,
        // a subset of JetBrains Mono with this character only.
        families: ['JetBrains Mono', 'Cousine']
      },
      description: {
        color: [185, 178, 191],
        size: 27,
        lineHeight: 1.35,
        // The regular weight of Space Grotesk uses this family name in CanvasKit.
        families: ['Space Grotesk Light']
      }
    },
    fonts: [
      './src/assets/og-at.woff2',
      `${fonts}/cousine/files/cousine-latin-700-normal.woff2`,
      `${fonts}/space-grotesk/files/space-grotesk-latin-400-normal.woff2`
    ],
    format: 'JPEG',
    quality: 90
  })
})
