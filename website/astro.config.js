import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import starlight from '@astrojs/starlight'
import starlightSidebarTopics from 'starlight-sidebar-topics'
import llmsTxt from 'starlight-llms-txt'
import { viewTransitions } from 'astro-vtbot/starlight-view-transitions'
import { llmsTxtOptions } from './llms-txt.js'
import { redirects } from './redirects.js'
import { rehypeNormalizeContent } from './rehype.js'

const isProduction = process.env.NODE_ENV === 'production'

export default defineConfig({
  site: 'https://nano-kit.js.org',
  redirects,
  markdown: {
    processor: unified({
      rehypePlugins: [rehypeNormalizeContent]
    })
  },
  integrations: [
    starlight({
      title: 'Nano Kit',
      titleDelimiter: '✧',
      description: 'Signal-based state management ecosystem for React, Preact and Svelte.',
      logo: {
        dark: './src/assets/universe_white.svg',
        light: './src/assets/universe_black.svg'
      },
      favicon: '/favicon.svg',
      head: [
        {
          // GitHub Pages can't set COOP/COEP headers, which StackBlitz
          // WebContainers embeds require; this service worker injects them
          tag: 'script',
          attrs: {
            src: '/coi-serviceworker.js'
          }
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: 'https://nano-kit.js.org/og-image-v3.jpg'
          }
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:width',
            content: '1200'
          }
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:height',
            content: '630'
          }
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:type',
            content: 'image/jpeg'
          }
        },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:alt',
            content: 'Nano Kit: signal-based state management ecosystem for React, Preact and Svelte'
          }
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:card',
            content: 'summary_large_image'
          }
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image',
            content: 'https://nano-kit.js.org/og-image-v3.jpg'
          }
        },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image:alt',
            content: 'Nano Kit: signal-based state management ecosystem for React, Preact and Svelte'
          }
        },
        {
          tag: 'meta',
          attrs: {
            name: 'format-detection',
            content: 'telephone=no'
          }
        },
        isProduction && {
          tag: 'script',
          attrs: {
            src: 'https://cloud.umami.is/script.js',
            'data-website-id': '6b792c30-fae6-48d2-95fa-c1d39706f328',
            defer: true,
            // Required to pass the COEP require-corp check
            crossorigin: 'anonymous'
          }
        },
        {
          tag: 'meta',
          attrs: {
            name: 'google-site-verification',
            content: 'JbpBLn9A_qAr4OqSunPoFWeahyME9dMplBMUsaOK_I4'
          }
        }
      ].filter(Boolean),
      // Social cards of the pages: full titles and their own images in place of the site-wide one above
      routeMiddleware: './src/route-data.ts',
      social: [
        {
          label: 'GitHub',
          icon: 'github',
          href: 'https://github.com/TrigenSoftware/nano_kit'
        }
      ],
      editLink: {
        baseUrl: 'https://github.com/TrigenSoftware/nano_kit/edit/main/website/'
      },
      plugins: [
        llmsTxt(llmsTxtOptions),
        viewTransitions(),
        starlightSidebarTopics(
          [
            {
              id: 'documentation',
              label: 'Documentation',
              link: '/getting-started/',
              icon: 'open-book',
              items: [
                {
                  label: 'Getting Started',
                  items: [
                    {
                      autogenerate: {
                        directory: 'getting-started'
                      }
                    }
                  ]
                },
                {
                  label: 'Store',
                  items: [
                    {
                      autogenerate: {
                        directory: 'store'
                      }
                    },
                    {
                      label: 'Integrations',
                      collapsed: true,
                      items: [
                        {
                          autogenerate: {
                            directory: 'store-integrations'
                          }
                        }
                      ]
                    }
                  ]
                },
                {
                  label: 'Query',
                  items: [
                    {
                      autogenerate: {
                        directory: 'query'
                      }
                    }
                  ]
                },
                {
                  label: 'Forms',
                  items: [
                    {
                      autogenerate: {
                        directory: 'form'
                      }
                    },
                    {
                      label: 'Integrations',
                      collapsed: true,
                      items: [
                        {
                          autogenerate: {
                            directory: 'form-integrations'
                          }
                        }
                      ]
                    }
                  ]
                },
                {
                  label: 'Router',
                  items: [
                    {
                      autogenerate: {
                        directory: 'router'
                      }
                    },
                    {
                      label: 'Integrations',
                      collapsed: true,
                      items: [
                        {
                          autogenerate: {
                            directory: 'router-integrations'
                          }
                        }
                      ]
                    }
                  ]
                },
                {
                  label: 'Internationalization',
                  items: [
                    {
                      autogenerate: {
                        directory: 'intl'
                      }
                    }
                  ]
                },
                {
                  label: 'SSR',
                  items: [
                    {
                      autogenerate: {
                        directory: 'ssr'
                      }
                    },
                    {
                      label: 'Integrations',
                      collapsed: true,
                      items: [
                        {
                          autogenerate: {
                            directory: 'ssr-integrations'
                          }
                        }
                      ]
                    }
                  ]
                },
                {
                  label: 'Platforms',
                  items: [
                    {
                      autogenerate: {
                        directory: 'platform'
                      }
                    }
                  ]
                },
                {
                  label: 'Frameworks',
                  items: [
                    {
                      autogenerate: {
                        directory: 'frameworks'
                      }
                    }
                  ]
                },
                {
                  label: 'Testing',
                  items: [
                    {
                      autogenerate: {
                        directory: 'testing'
                      }
                    }
                  ]
                },
                {
                  label: 'Linting',
                  items: [
                    {
                      autogenerate: {
                        directory: 'lint',
                        collapsed: true
                      }
                    }
                  ]
                }
              ]
            },
            {
              label: 'Tutorial',
              link: '/tutorial/',
              icon: 'rocket',
              items: [
                {
                  autogenerate: {
                    directory: 'tutorial'
                  }
                }
              ]
            },
            {
              label: 'Examples',
              link: '/examples/',
              icon: 'seti:svg',
              items: [
                {
                  autogenerate: {
                    directory: 'examples'
                  }
                }
              ]
            }
          ],
          {
            topics: {
              documentation: ['/articles/**/*']
            }
          }
        )
      ],
      customCss: ['./src/styles/global.css'],
      expressiveCode: {
        themes: ['github-dark-high-contrast', 'github-light-default']
      }
    })
  ]
})
