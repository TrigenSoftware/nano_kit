import process from 'node:process'
import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest'
import type { Accessor } from '@nano_kit/store'
import { virtualNavigation } from './navigation.js'
import {
  type ComposedPageRef,
  type PageModule,
  page,
  layout,
  notFound,
  failed,
  router,
  loadable
} from './router.js'
import { loadPage } from './ssr.js'

describe('router', () => {
  describe('router', () => {
    it('should match correct page based on route', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        page('about', 'About Page')
      ])

      navigation.push('/home')
      expect($page()?.default).toBe('Home Page')

      navigation.push('/about')
      expect($page()?.default).toBe('About Page')
    })

    it('should return null for unmatched routes', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        page('about', 'About Page')
      ])

      navigation.push('/unknown')
      expect($page()).toBeNull()

      navigation.push('/')
      expect($page()).toBeNull()
    })

    it('should handle empty pages array', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home'
      })
      const $page = router($location, [])

      navigation.push('/home')
      expect($page()).toBeNull()
    })

    it('should update when route changes', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        page('about', 'About Page')
      ])

      navigation.push('/')
      expect($page()).toBeNull()

      navigation.push('/home')
      expect($page()?.default).toBe('Home Page')

      navigation.push('/about')
      expect($page()?.default).toBe('About Page')

      navigation.push('/')
      expect($page()).toBeNull()
    })

    it('should render not found page', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        page('about', 'About Page'),
        notFound('Not Found Page')
      ])

      navigation.push('/')
      expect($page()?.default).toBe('Not Found Page')

      navigation.push('/home')
      expect($page()?.default).toBe('Home Page')

      navigation.push('/about')
      expect($page()?.default).toBe('About Page')

      navigation.push('/')
      expect($page()?.default).toBe('Not Found Page')
    })

    it('should render not found page for a route without a page', () => {
      const [$location] = virtualNavigation('/feed', {
        home: '/',
        feed: '/feed'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        notFound('Not Found Page')
      ])

      expect($page()?.default).toBe('Not Found Page')
      expect($page()?.statusCode).toBe(404)
    })

    it('should keep status code for loadable not found page', async () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home'
      })
      const notFoundPagePromise = Promise.resolve({
        default: 'Not Found Page'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        notFound(loadable(() => notFoundPagePromise))
      ])

      navigation.push('/unknown')

      expect($page()?.statusCode).toBe(404)

      await notFoundPagePromise

      expect($page()?.default).toBe('Not Found Page')
      expect($page()?.statusCode).toBe(404)
    })

    it('should expose page stores when provided', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about'
      })
      const $homeData = () => 'home-store'
      const $aboutData = () => 'about-store'
      const $page = router($location, [
        page('home', {
          default: 'Home Page',
          Stores$: () => [$homeData]
        }),
        page('about', {
          default: 'About Page',
          Stores$: () => [$aboutData]
        })
      ])
      const stores = () => $page()?.Stores$?.() ?? []

      expect(stores()).toEqual([])

      navigation.push('/home')

      expect(stores()).toEqual([$homeData])

      navigation.push('/about')

      expect(stores()).toEqual([$aboutData])

      navigation.push('/unknown')

      expect(stores()).toEqual([])
    })

    it('should render loadable page', async () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about',
        contact: '/contact'
      })
      const $homeData = () => 'home-store'
      const homePagePromise = Promise.resolve({
        default: 'Home Page',
        Stores$: () => [$homeData]
      })
      const $aboutData = () => 'about-store'
      const aboutPagePromise = Promise.resolve({
        default: 'About Page',
        Stores$: () => [$aboutData]
      })
      const contactPagePromise = Promise.resolve({
        default: 'Contact Page'
      })
      const $page = router($location, [
        page('home', loadable(() => homePagePromise, 'Home Fallback')),
        page('about', loadable(() => aboutPagePromise, 'About Fallback')),
        page('contact', loadable(() => contactPagePromise))
      ])
      const stores = () => $page()?.Stores$?.() ?? []

      expect($page()).toBeNull()
      expect(stores()).toEqual([])

      navigation.push('/home')

      expect($page()?.default).toBe('Home Fallback')
      expect(stores()).toEqual([])

      await homePagePromise

      expect($page()?.default).toBe('Home Page')
      expect(stores()).toEqual([$homeData])

      navigation.push('/about')

      expect($page()?.default).toBe('About Fallback')
      expect(stores()).toEqual([])

      await aboutPagePromise

      expect($page()?.default).toBe('About Page')
      expect(stores()).toEqual([$aboutData])

      navigation.push('/contact')

      expect($page()).toEqual({
        loading: true
      })
      expect(stores()).toEqual([])

      await contactPagePromise

      expect($page()?.default).toBe('Contact Page')
      expect(stores()).toEqual([])

      navigation.push('/unknown')

      expect($page()).toBeNull()
      expect(stores()).toEqual([])
    })

    it('should render the failed page in place of a page that fails to load', async () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home',
        about: '/about'
      })
      const error = new Error('Failed to fetch dynamically imported module')
      const {
        promise: aboutPagePromise,
        reject: rejectAboutPage
      } = Promise.withResolvers<PageModule<string>>()
      const pages = [
        page('home', 'Home Page'),
        page('about', loadable(() => aboutPagePromise, 'About Fallback')),
        failed('Failed Page')
      ]
      const $page = router($location, pages)
      // The load starts as it does on the client start, which awaits it
      const aboutPageLoading = loadPage(pages, 'about')

      navigation.push('/about')

      expect($page()?.default).toBe('About Fallback')

      rejectAboutPage(error)

      await expect(aboutPageLoading).rejects.toBe(error)

      expect($page()).toEqual({
        default: 'Failed Page',
        statusCode: 500
      })

      navigation.push('/home')

      expect($page()?.default).toBe('Home Page')
    })

    it('should render no page for a page that fails to load without the failed page', async () => {
      const [$location, navigation] = virtualNavigation('/', {
        about: '/about'
      })
      const error = new Error('Failed to fetch dynamically imported module')
      const {
        promise: aboutPagePromise,
        reject: rejectAboutPage
      } = Promise.withResolvers<PageModule<string>>()
      const pages = [
        page('about', loadable(() => aboutPagePromise, 'About Fallback'))
      ]
      const $page = router($location, pages)
      const aboutPageLoading = loadPage(pages, 'about')

      navigation.push('/about')
      rejectAboutPage(error)

      await expect(aboutPageLoading).rejects.toBe(error)

      expect($page()).toEqual({
        error
      })
    })

    it('should never match the failed page by a route', () => {
      const [$location, navigation] = virtualNavigation('/', {
        home: '/home'
      })
      const $page = router($location, [
        page('home', 'Home Page'),
        failed('Failed Page')
      ])

      navigation.push('/home')

      expect($page()?.default).toBe('Home Page')

      navigation.push('/unknown')

      expect($page()).toBeNull()
    })

    describe('fail', () => {
      const error = new Error('The view threw')
      const onUnhandledRejection = vi.fn()
      let listeners: NodeJS.UnhandledRejectionListener[]

      beforeEach(() => {
        // Vitest fails the run on an unhandled rejection, and here it is expected
        listeners = process.listeners('unhandledRejection')
        process.removeAllListeners('unhandledRejection')
        process.on('unhandledRejection', onUnhandledRejection)
      })

      afterEach(async () => {
        // A rejection is told unhandled only after the test that makes it
        await new Promise((resolve) => {
          setTimeout(resolve)
        })
        process.removeAllListeners('unhandledRejection')
        listeners.forEach(listener => process.on('unhandledRejection', listener))
        onUnhandledRejection.mockClear()
      })

      it('should render the failed page in place of the page until the next navigation', () => {
        const [$location, navigation] = virtualNavigation('/', {
          user: '/users/:id'
        })
        const $page = router($location, [
          page('user', 'User Page'),
          failed('Failed Page')
        ])

        navigation.push('/users/1')

        expect($page()?.default).toBe('User Page')

        $page()!.fail!(error)

        expect($page()).toEqual({
          default: 'Failed Page',
          statusCode: 500
        })

        navigation.push('/users/2')

        expect($page()?.default).toBe('User Page')

        navigation.push('/users/1')

        expect($page()?.default).toBe('User Page')
      })

      it('should render the failed page outside of the layout of the page', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const $page = router($location, [
          layout('SiteLayout', [
            page('home', (): string => 'Home Page')
          ]),
          failed((): string => 'Failed Page')
        ], compose)

        navigation.push('/home')

        expect($page()?.default?.()).toBe('SiteLayout > Home Page')

        $page()!.fail!(error)

        expect($page()?.default?.()).toBe('Failed Page')
      })

      it('should leave the error unhandled for error monitoring', async () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home'
        })
        const $page = router($location, [
          page('home', 'Home Page'),
          failed('Failed Page')
        ])

        navigation.push('/home')
        $page()!.fail!(error)

        await vi.waitFor(() => expect(onUnhandledRejection).toHaveBeenCalledOnce())

        expect(onUnhandledRejection.mock.calls[0][0]).toBe(error)
      })

      it('should not be there without the failed page', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home'
        })
        const $page = router($location, [page('home', 'Home Page')])

        navigation.push('/home')

        expect($page()?.fail).toBeUndefined()
      })
    })

    describe('layout', () => {
      it('should compose layout with nested content', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          login: '/login',
          register: '/register'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const $page = router($location, [
          page('home', (): string => 'Home Page'),
          layout('AuthLayout', [
            page('login', (): string => 'Login Page'),
            page('register', (): string => 'Register Page')
          ])
        ], compose)

        navigation.push('/login')
        expect($page()?.default?.()).toBe('AuthLayout > Login Page')

        navigation.push('/register')
        expect($page()?.default?.()).toBe('AuthLayout > Register Page')

        navigation.push('/home')
        expect($page()?.default?.()).toBe('Home Page')
      })

      it('should handle complex nested structure', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about',
          login: '/login',
          register: '/register',
          dashboard: '/dashboard',
          settings: '/settings'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout}(${$outlet()?.()})`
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
      })

      it('should match not found page within layout', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const $page = router($location, [
          page('home', (): string => 'Home Page'),
          layout('SiteLayout', [
            page('about', (): string => 'About Page'),
            notFound((): string => 'Not Found Page')
          ])
        ], compose)

        navigation.push('/about')
        expect($page()?.default?.()).toBe('SiteLayout > About Page')

        navigation.push('/unknown')
        expect($page()?.default?.()).toBe('SiteLayout > Not Found Page')

        navigation.push('/home')
        expect($page()?.default?.()).toBe('Home Page')
      })

      it('should match not found page in a layout of its own', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          login: '/login'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const $page = router($location, [
          page('home', (): string => 'Home Page'),
          layout('RootLayout', [
            layout('AuthLayout', [
              page('login', (): string => 'Login Page')
            ]),
            layout('SiteLayout', [
              notFound((): string => 'Not Found Page')
            ])
          ])
        ], compose)

        navigation.push('/login')
        expect($page()?.default?.()).toBe('RootLayout > AuthLayout > Login Page')

        navigation.push('/unknown')
        expect($page()?.default?.()).toBe('RootLayout > SiteLayout > Not Found Page')

        navigation.push('/home')
        expect($page()?.default?.()).toBe('Home Page')
      })

      it('should type a tree with not found page in a layout by the routes of its pages', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const $page = router($location, [
          page('home', (): string => 'Home Page'),
          // @ts-expect-error `about` is not listed in the routes
          layout('RootLayout', [
            page('about', (): string => 'About Page'),
            layout('SiteLayout', [
              notFound((): string => 'Not Found Page')
            ])
          ])
        ], compose)

        navigation.push('/unknown')
        expect($page()?.default?.()).toBe('RootLayout > SiteLayout > Not Found Page')
      })

      it('should build linked list from layouts and pages', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about',
          dashboard: '/dashboard',
          admin: '/dashboard/admin'
        })
        const $homeData = () => 'home-store'
        const $aboutData = () => 'about-store'
        const $layoutData = () => 'layout-store'
        const $dashboardData = () => 'dashboard-store'
        const $adminData = () => 'admin-store'
        const compose = ($outlet: Accessor<(() => string) | null>, layout: () => string) => () => `${layout()} > ${$outlet()?.()}`
        const $page = router($location, [
          page('home', {
            default: (): string => 'Home',
            Stores$: () => [$homeData]
          }),
          page('about', {
            default: (): string => 'About',
            Stores$: () => [$aboutData]
          }),
          layout(
            {
              default: (): string => 'MainLayout',
              Stores$: () => [$layoutData]
            },
            [
              page('dashboard', {
                default: (): string => 'Dashboard',
                Stores$: () => [$dashboardData]
              }),
              page('admin', {
                default: (): string => 'Admin',
                Stores$: () => [$adminData]
              })
            ]
          )
        ], compose)
        const stores = () => {
          const stores = []
          let current = $page() as ComposedPageRef<unknown> | null | undefined

          while (current) {
            if (current.Stores$) {
              stores.push(...current.Stores$())
            }

            current = current.r
          }

          return stores
        }

        expect(stores()).toEqual([])

        navigation.push('/home')

        expect(stores()).toEqual([$homeData])

        navigation.push('/about')

        expect(stores()).toEqual([$aboutData])

        navigation.push('/dashboard')

        expect(stores()).toEqual([$layoutData, $dashboardData])

        navigation.push('/dashboard/admin')

        expect(stores()).toEqual([$layoutData, $adminData])

        navigation.push('/unknown')

        expect(stores()).toEqual([])
      })

      it('should render loadable page within layout', async () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about',
          dashboard: '/dashboard',
          admin: '/dashboard/admin'
        })
        const $homeData = () => 'home-store'
        const homePagePromise = Promise.resolve({
          default: (): string => 'Home',
          Stores$: () => [$homeData]
        })
        const $aboutData = () => 'about-store'
        const aboutPagePromise = Promise.resolve({
          default: (): string => 'About',
          Stores$: () => [$aboutData]
        })
        const $layoutData = () => 'layout-store'
        const layoutPromise = Promise.resolve({
          default: () => 'Layout',
          Stores$: () => [$layoutData]
        })
        const $dashboardData = () => 'dashboard-store'
        const dashboardPagePromise = Promise.resolve({
          default: (): string => 'Dashboard',
          Stores$: () => [$dashboardData]
        })
        const $adminData = () => 'admin-store'
        const adminPagePromise = Promise.resolve({
          default: (): string => 'Admin',
          Stores$: () => [$adminData]
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: () => string) => () => `${layout()}:${$outlet()?.()}`
        const $page = router($location, [
          page('home', loadable(() => homePagePromise, () => 'Home Fallback')),
          page('about', loadable(() => aboutPagePromise, () => 'About Fallback')),
          layout(loadable(() => layoutPromise, (): string => 'Layout Fallback'), [
            page('dashboard', loadable(() => dashboardPagePromise, () => 'Dashboard Fallback')),
            page('admin', loadable(() => adminPagePromise, () => 'Admin Fallback'))
          ])
        ], compose)
        const stores = () => {
          const stores = []
          let current = $page() as ComposedPageRef<unknown> | null | undefined

          while (current) {
            if (current.Stores$) {
              stores.push(...current.Stores$())
            }

            current = current.r
          }

          return stores
        }

        expect($page()).toBeNull()
        expect(stores()).toEqual([])

        navigation.push('/home')

        expect($page()?.default?.()).toBe('Home Fallback')
        expect(stores()).toEqual([])

        await homePagePromise

        expect($page()?.default?.()).toBe('Home')
        expect(stores()).toEqual([$homeData])

        navigation.push('/about')

        expect($page()?.default?.()).toBe('About Fallback')
        expect(stores()).toEqual([])

        await aboutPagePromise

        expect($page()?.default?.()).toBe('About')
        expect(stores()).toEqual([$aboutData])

        navigation.push('/dashboard')

        expect($page()?.default?.()).toBe('Layout Fallback')
        expect(stores()).toEqual([])

        await layoutPromise

        expect($page()?.default?.()).toBe('Layout:Dashboard')
        expect(stores()).toEqual([$layoutData, $dashboardData])

        navigation.push('/dashboard/admin')

        expect($page()?.default?.()).toBe('Layout:Admin Fallback')
        expect(stores()).toEqual([$layoutData])

        await adminPagePromise

        expect($page()?.default?.()).toBe('Layout:Admin')
        expect(stores()).toEqual([$layoutData, $adminData])

        navigation.push('/unknown')

        expect($page()).toBeNull()
        expect(stores()).toEqual([])
      })

      it('should render one loadable page within each of its layouts', async () => {
        const [$location, navigation] = virtualNavigation('/post', {
          post: '/post',
          adminPost: '/admin/post'
        })
        const Post = loadable(() => Promise.resolve({
          default: (): string => 'Post Page'
        }))
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const pages = [
          layout('SiteLayout', [page('post', Post)]),
          layout('AdminLayout', [page('adminPost', Post)])
        ]
        const $page = router($location, pages, compose)

        await loadPage(pages, 'post')

        expect($page()?.default?.()).toBe('SiteLayout > Post Page')

        navigation.push('/admin/post')

        expect($page()?.default?.()).toBe('AdminLayout > Post Page')
      })

      it('should keep the layouts of routers over the same pages apart', () => {
        const routes = {
          home: '/',
          about: '/about'
        }
        const [$homeLocation] = virtualNavigation('/', routes)
        const [$aboutLocation] = virtualNavigation('/about', routes)
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const pages = [
          layout('SiteLayout', [
            page('home', (): string => 'Home Page'),
            page('about', (): string => 'About Page')
          ])
        ]
        const home = router($homeLocation, pages, compose)()
        const about = router($aboutLocation, pages, compose)()

        expect(home?.default?.()).toBe('SiteLayout > Home Page')
        expect(about?.default?.()).toBe('SiteLayout > About Page')
      })

      it('should be loading while the page within layout loads', async () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about'
        })
        const aboutPagePromise = Promise.resolve({
          default: (): string => 'About'
        })
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout}:${$outlet()?.()}`
        const $page = router($location, [
          page('home', (): string => 'Home'),
          layout('Layout', [
            page('about', loadable(() => aboutPagePromise, (): string => 'About Fallback'))
          ])
        ], compose)

        navigation.push('/home')

        expect($page()?.loading).toBeFalsy()

        navigation.push('/about')

        expect($page()?.default?.()).toBe('Layout:About Fallback')
        expect($page()?.loading).toBe(true)

        await aboutPagePromise

        expect($page()?.default?.()).toBe('Layout:About')
        expect($page()?.loading).toBe(false)
      })

      it('should render the failed page outside of the layout of a page that fails to load', async () => {
        const [$location, navigation] = virtualNavigation('/', {
          about: '/about'
        })
        const error = new Error('Failed to fetch dynamically imported module')
        const {
          promise: aboutPagePromise,
          reject: rejectAboutPage
        } = Promise.withResolvers<PageModule<() => string>>()
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const pages = [
          layout('SiteLayout', [
            page('about', loadable(() => aboutPagePromise, (): string => 'About Fallback'))
          ]),
          failed((): string => 'Failed Page')
        ]
        const $page = router($location, pages, compose)
        const aboutPageLoading = loadPage(pages, 'about')

        navigation.push('/about')

        expect($page()?.default?.()).toBe('SiteLayout > About Fallback')

        rejectAboutPage(error)

        await expect(aboutPageLoading).rejects.toBe(error)

        expect($page()?.default?.()).toBe('Failed Page')
      })

      it('should render the failed page in place of a layout that fails to load', async () => {
        const [$location, navigation] = virtualNavigation('/', {
          about: '/about'
        })
        const error = new Error('Failed to fetch dynamically imported module')
        const {
          promise: siteLayoutPromise,
          reject: rejectSiteLayout
        } = Promise.withResolvers<PageModule<string>>()
        const compose = ($outlet: Accessor<(() => string) | null>, layout: string) => () => `${layout} > ${$outlet()?.()}`
        const pages = [
          layout(loadable(() => siteLayoutPromise), [
            page('about', (): string => 'About Page')
          ]),
          failed((): string => 'Failed Page')
        ]
        const $page = router($location, pages, compose)
        const siteLayoutLoading = loadPage(pages, 'about')

        navigation.push('/about')
        rejectSiteLayout(error)

        await expect(siteLayoutLoading).rejects.toBe(error)

        expect($page()?.default?.()).toBe('Failed Page')
      })

      it('should not take the failed page in a layout', () => {
        const siteLayout = layout('SiteLayout', [
          page('home', 'Home Page'),
          // @ts-expect-error the failed page goes at the top level only
          failed('Failed Page')
        ])

        expect(siteLayout.pages).toHaveLength(2)
      })
    })
  })
})
