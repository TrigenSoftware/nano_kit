import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import {
  getOgTitle,
  hasOgImage
} from './og-image.ts'

export const onRequest = defineRouteMiddleware(({ locals, site }) => {
  const route = locals.starlightRoute
  const title = getOgTitle(route.entry)
  const contents = new Map([['og:title', title]])

  if (hasOgImage(route.entry)) {
    const image = new URL(`/og/${route.id}.jpg`, site).href

    contents.set('og:image', image)
    contents.set('og:image:alt', title)
    contents.set('twitter:image', image)
    contents.set('twitter:image:alt', title)
  }

  if (!route.id) {
    contents.set('og:type', 'website')
    route.head.push({
      tag: 'script',
      attrs: {
        type: 'application/ld+json'
      },
      content: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: route.siteTitle,
        alternateName: 'nano_kit',
        url: new URL('/', site).href
      })
    })
  }

  // Starlight can share tags from the config between pages.
  route.head = route.head.map((tag) => {
    const name = tag.attrs?.['property'] ?? tag.attrs?.['name']
    const content = typeof name === 'string' && contents.get(name)

    return content
      ? {
        ...tag,
        attrs: {
          ...tag.attrs,
          content
        }
      }
      : tag
  })
})
