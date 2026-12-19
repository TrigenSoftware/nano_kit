import {
  describe,
  it,
  expect,
  vi
} from 'vitest'
import {
  type Accessor,
  computed
} from '@nano_kit/store'
import { virtualNavigation } from './navigation.js'
import {
  type CacheFactory,
  loadable,
  page,
  layout,
  notFound,
  router
} from './router.js'
import {
  type HeadDescriptor,
  title,
  meta
} from './head.js'
import {
  precompose,
  loadPages,
  loadPage
} from './ssr.js'

describe('router', () => {
  describe('ssr', () => {
    describe('precompose', () => {
      it('should precompose pages', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about',
          login: '/login',
          register: '/register',
          dashboard: '/dashboard',
          settings: '/settings'
        })
        const pages = [
          page('home', (): string => 'Home'),
          page('about', (): string => 'About'),
          layout('AuthLayout', [
            page('login', (): string => 'Login'),
            page('register', (): string => 'Register'),
            layout('DashboardLayout', [
              page('dashboard', (): string => 'Dashboard'),
              page('settings', (): string => 'Settings')
            ])
          ])
        ]
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout}(${$outlet()?.()})`

        precompose(pages, compose)

        const $page = router($location, [
          page('home', (): string => 'Home'),
          page('about', (): string => 'About'),
          layout('AuthLayout', [
            page('login', (): string => 'Login'),
            page('register', (): string => 'Register'),
            layout('DashboardLayout', [
              page('dashboard', (): string => 'Dashboard'),
              page('settings', (): string => 'Settings')
            ])
          ])
        ], compose)

        navigation.push('/settings')
        expect($page()?.default?.()).toBe('AuthLayout(DashboardLayout(Settings))')

        navigation.push('/dashboard')
        expect($page()?.default?.()).toBe('AuthLayout(DashboardLayout(Dashboard))')

        navigation.push('/login')
        expect($page()?.default?.()).toBe('AuthLayout(Login)')

        navigation.push('/home')
        expect($page()?.default?.()).toBe('Home')

        navigation.push('/about')
        expect($page()?.default?.()).toBe('About')

        navigation.push('/home')
        expect($page()?.default?.()).toBe('Home')

        navigation.push('/login')
        expect($page()?.default?.()).toBe('AuthLayout(Login)')

        navigation.push('/dashboard')
        expect($page()?.default?.()).toBe('AuthLayout(DashboardLayout(Dashboard))')
      })

      it('should replace head tags of the layout with the same tags of the page', () => {
        const [$location, navigation] = virtualNavigation('/', {
          index: '/',
          home: '/home',
          about: '/about'
        })
        const pages = [
          page('index', (): string => 'Index'),
          layout({
            default: 'RootLayout',
            Head$: () => [
              title('Root'),
              meta({
                charSet: 'utf-8'
              }),
              meta({
                property: 'og:title',
                content: 'Root'
              }),
              meta({
                property: 'og:image',
                content: '/root.png'
              })
            ]
          }, [
            page('home', {
              default: (): string => 'Home',
              Head$: () => [
                title('Home'),
                meta({
                  property: 'og:title',
                  content: 'Home'
                }),
                meta({
                  property: 'og:image',
                  content: '/first.png'
                }),
                meta({
                  property: 'og:image',
                  content: '/second.png'
                })
              ]
            }),
            page('about', (): string => 'About')
          ])
        ]
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout}(${$outlet()?.()})`
        const head = (descriptors: HeadDescriptor[] | undefined) => descriptors?.map(
          descriptor => ('props' in descriptor
            ? [descriptor.tag, descriptor.props]
            : [descriptor.tag, descriptor.value])
        )

        precompose(pages, compose)

        const $page = router($location, pages, compose)

        navigation.push('/home')
        expect(head($page()?.Head$?.())).toEqual([
          [
            'meta',
            {
              charSet: 'utf-8'
            }
          ],
          ['title', 'Home'],
          [
            'meta',
            {
              property: 'og:title',
              content: 'Home'
            }
          ],
          [
            'meta',
            {
              property: 'og:image',
              content: '/first.png'
            }
          ],
          [
            'meta',
            {
              property: 'og:image',
              content: '/second.png'
            }
          ]
        ])

        navigation.push('/about')
        expect(head($page()?.Head$?.())).toEqual([
          ['title', 'Root'],
          [
            'meta',
            {
              charSet: 'utf-8'
            }
          ],
          [
            'meta',
            {
              property: 'og:title',
              content: 'Root'
            }
          ],
          [
            'meta',
            {
              property: 'og:image',
              content: '/root.png'
            }
          ]
        ])
      })

      it('should give a page outside of layouts no-op Stores$ and Head$', () => {
        const pages = [
          page('home', (): string => 'Home')
        ]

        precompose(pages, () => () => '')

        const pageRef = pages[0].page()

        expect(pageRef.Stores$?.()).toEqual([])
        expect(pageRef.Head$?.()).toEqual([])
      })

      it('should not subscribe a reader of a lazy page outside of layouts to its module', async () => {
        const pages = [
          page('home', loadable(() => Promise.resolve({
            default: (): string => 'Home'
          })))
        ]

        await loadPages(pages)
        precompose(pages, () => () => '')

        const $page = computed(() => pages[0].page())

        $page()

        expect($page.node.deps).toBeUndefined()
      })

      describe('StatusCode$', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about',
          gone: '/gone',
          plain: '/plain'
        })
        const pages = [
          layout({
            default: 'RootLayout',
            StatusCode$: () => 403
          }, [
            page('home', {
              default: (): string => 'Home',
              StatusCode$: () => 404
            }),
            page('about', {
              default: (): string => 'About',
              StatusCode$: () => undefined
            }),
            page('gone', {
              default: (): string => 'Gone',
              statusCode: 410
            })
          ]),
          layout('PlainLayout', [
            page('plain', {
              default: (): string => 'Plain',
              StatusCode$: () => 404
            })
          ])
        ]
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout}(${$outlet()?.()})`

        precompose(pages, compose)

        const $page = router($location, pages, compose)

        it('should take the status of the page before the status of its layout', () => {
          navigation.push('/home')
          expect($page()?.StatusCode$?.()).toBe(404)
        })

        it('should take the status of the layout when the page gives none', () => {
          navigation.push('/about')
          expect($page()?.StatusCode$?.()).toBe(403)
        })

        it('should take the status code of the page before the status of its layout', () => {
          navigation.push('/gone')
          expect($page()?.StatusCode$?.()).toBe(410)
        })

        it('should keep the status of the page in a layout without one', () => {
          navigation.push('/plain')
          expect($page()?.StatusCode$?.()).toBe(404)
        })
      })

      describe('Cache$', () => {
        function precomposeCache(layoutCache?: CacheFactory, pageCache?: CacheFactory) {
          const [$location] = virtualNavigation('/', {
            home: '/'
          })
          const pages = [
            layout({
              default: 'Layout',
              Cache$: layoutCache
            }, [
              page('home', {
                default: 'Home',
                Cache$: pageCache
              })
            ])
          ]
          const compose = ($outlet: Accessor<string | null>, layout: string) => `${layout} > ${$outlet()}`

          precompose(pages, compose)

          return router($location, pages, compose)()?.Cache$
        }

        it('should join the conditions of the layout and the page', () => {
          expect(precomposeCache(
            () => ({
              key: 'layout',
              expires: 60
            }),
            () => ({
              expires: 10
            })
          )?.()).toEqual({
            key: 'layout',
            expires: 10
          })
        })

        it('should not cache the page when the layout or the page is not to be cached', () => {
          expect(precomposeCache(() => false, () => true)?.()).toBe(false)
          expect(precomposeCache(() => true, () => false)?.()).toBe(false)
        })

        it('should take the condition of the only one that has it', () => {
          expect(precomposeCache(() => true)?.()).toBe(true)
          expect(precomposeCache(undefined, () => true)?.()).toBe(true)
          expect(precomposeCache()).toBeUndefined()
        })
      })
    })

    describe('loadPages', () => {
      it('should load all pages and layouts', async () => {
        const homePageLoader = vi.fn(() => Promise.resolve({
          default: 'Home'
        }))
        const aboutPageLoader = vi.fn(() => Promise.resolve({
          default: 'About'
        }))
        const layoutLoader = vi.fn(() => Promise.resolve({
          default: 'Layout'
        }))
        const dashboardPageLoader = vi.fn(() => Promise.resolve({
          default: 'Dashboard'
        }))
        const adminPageLoader = vi.fn(() => Promise.resolve({
          default: 'Admin'
        }))
        const pages = [
          page('home', loadable(homePageLoader)),
          page('about', loadable(aboutPageLoader)),
          layout(loadable(layoutLoader), [
            page('dashboard', loadable(dashboardPageLoader)),
            page('admin', loadable(adminPageLoader))
          ])
        ]

        await loadPages(pages)

        expect(homePageLoader).toHaveBeenCalledOnce()
        expect(aboutPageLoader).toHaveBeenCalledOnce()
        expect(layoutLoader).toHaveBeenCalledOnce()
        expect(dashboardPageLoader).toHaveBeenCalledOnce()
        expect(adminPageLoader).toHaveBeenCalledOnce()
      })

      it('should reject with the error of a page that fails to load', async () => {
        const error = new Error('Failed to load')
        const pages = [
          page('home', loadable(() => Promise.resolve({
            default: 'Home'
          }))),
          page('about', loadable(() => Promise.reject(error)))
        ]

        await expect(loadPages(pages)).rejects.toBe(error)
      })
    })

    describe('loadPage', () => {
      it('should preload matched route and its parent layouts', async () => {
        const homePageLoader = vi.fn(() => Promise.resolve({
          default: 'Home'
        }))
        const aboutPageLoader = vi.fn(() => Promise.resolve({
          default: 'About'
        }))
        const layoutLoader = vi.fn(() => Promise.resolve({
          default: 'Layout'
        }))
        const dashboardPageLoader = vi.fn(() => Promise.resolve({
          default: 'Dashboard'
        }))
        const adminPageLoader = vi.fn(() => Promise.resolve({
          default: 'Admin'
        }))
        const pages = [
          page('home', loadable(homePageLoader)),
          page('about', loadable(aboutPageLoader)),
          layout(loadable(layoutLoader), [
            page('dashboard', loadable(dashboardPageLoader)),
            page('admin', loadable(adminPageLoader))
          ])
        ]

        await loadPage(pages, 'admin')

        expect(homePageLoader).not.toHaveBeenCalled()
        expect(aboutPageLoader).not.toHaveBeenCalled()
        expect(layoutLoader).toHaveBeenCalledOnce()
        expect(dashboardPageLoader).not.toHaveBeenCalled()
        expect(adminPageLoader).toHaveBeenCalledOnce()
      })

      it('should load the not found page for a route without a page', async () => {
        const homePageLoader = vi.fn(() => Promise.resolve({
          default: 'Home'
        }))
        const layoutLoader = vi.fn(() => Promise.resolve({
          default: 'Layout'
        }))
        const notFoundPageLoader = vi.fn(() => Promise.resolve({
          default: 'Not Found'
        }))

        await loadPage([
          page('home', loadable(homePageLoader)),
          layout(loadable(layoutLoader), [notFound(loadable(notFoundPageLoader))])
        ], 'about' as 'home')

        expect(homePageLoader).not.toHaveBeenCalled()
        expect(layoutLoader).toHaveBeenCalledOnce()
        expect(notFoundPageLoader).toHaveBeenCalledOnce()
      })

      it('should wait for a page that is already loading', async () => {
        const { promise, resolve } = Promise.withResolvers<{ default: string }>()
        const pages = [page('home', loadable(() => promise))]
        const loaded = vi.fn()
        const firstLoading = loadPage(pages, 'home')
        const secondLoading = loadPage(pages, 'home').then(loaded)

        await new Promise(resolve => setTimeout(resolve))

        expect(loaded).not.toHaveBeenCalled()

        resolve({
          default: 'Home'
        })
        await Promise.all([firstLoading, secondLoading])

        expect(loaded).toHaveBeenCalledOnce()
      })
    })
  })
})
