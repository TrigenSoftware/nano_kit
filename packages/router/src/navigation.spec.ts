import {
  afterEach,
  beforeEach,
  describe,
  it,
  expect,
  vi
} from 'vitest'
import {
  browserNavigation,
  goBackTo,
  virtualNavigation
} from './navigation.js'

function stubNavigationApi(previousHref: string, sameDocument = true) {
  const back = vi.fn(() => ({}))

  vi.stubGlobal('navigation', {
    currentEntry: {
      index: 1
    },
    entries: () => [
      {
        url: `${location.origin}${previousHref}`,
        sameDocument
      }
    ],
    back
  })

  return back
}

describe('router', () => {
  describe('navigation', () => {
    describe('match', () => {
      it('should match simple routes', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about',
          contact: '/contact'
        })

        navigation.push('/home')
        expect($location()).toMatchObject({
          route: 'home',
          params: {}
        })

        navigation.push('/about')
        expect($location()).toMatchObject({
          route: 'about',
          params: {}
        })

        navigation.push('/contact')
        expect($location()).toMatchObject({
          route: 'contact',
          params: {}
        })
      })

      it('should match routes with parameters', () => {
        const [$location, navigation] = virtualNavigation('/', {
          user: '/users/:id',
          userEdit: '/users/:id/edit',
          post: '/posts/:postId'
        })

        navigation.push('/users/123')
        expect($location()).toMatchObject({
          route: 'user',
          params: {
            id: '123'
          }
        })

        navigation.push('/users/456/edit')
        expect($location()).toMatchObject({
          route: 'userEdit',
          params: {
            id: '456'
          }
        })

        navigation.push('/posts/abc-def')
        expect($location()).toMatchObject({
          route: 'post',
          params: {
            postId: 'abc-def'
          }
        })
      })

      it('should keep a parameter with a broken escape as it is', () => {
        const [$location] = virtualNavigation('/discounts/100%', {
          discount: '/discounts/:value'
        })

        expect($location()).toMatchObject({
          route: 'discount',
          params: {
            value: '100%'
          }
        })
      })

      it('should match routes with optional parameters', () => {
        const [$location, navigation] = virtualNavigation('/', {
          blog: '/blog/:page?',
          category: '/blog/category/:slug/:page?'
        })

        navigation.push('/blog')
        expect($location()).toMatchObject({
          route: 'blog',
          params: {}
        })
        expect($location().params).not.toHaveProperty('page')

        navigation.push('/blog/2')
        expect($location()).toMatchObject({
          route: 'blog',
          params: {
            page: '2'
          }
        })

        navigation.push('/blog/category/tech')
        expect($location()).toMatchObject({
          route: 'category',
          params: {
            slug: 'tech'
          }
        })
        expect($location().params).not.toHaveProperty('page')

        navigation.push('/blog/category/tech/3')
        expect($location()).toMatchObject({
          route: 'category',
          params: {
            slug: 'tech',
            page: '3'
          }
        })
      })

      it('should match routes with parameters limited to listed values', () => {
        const [$location, navigation] = virtualNavigation('/', {
          about: '/:lang(en|ja)/about'
        })

        navigation.push('/ja/about')
        expect($location()).toMatchObject({
          route: 'about',
          params: {
            lang: 'ja'
          }
        })

        navigation.push('/de/about')
        expect($location().route).toBe(null)
      })

      it('should match routes with optional parameters limited to listed values', () => {
        const [$location, navigation] = virtualNavigation('/', {
          garden: '/pub/:gardenId/:tab(posts|plants)?'
        })

        navigation.push('/pub/1')
        expect($location()).toMatchObject({
          route: 'garden',
          params: {
            gardenId: '1'
          }
        })
        expect($location().params).not.toHaveProperty('tab')

        navigation.push('/pub/1/plants')
        expect($location()).toMatchObject({
          route: 'garden',
          params: {
            gardenId: '1',
            tab: 'plants'
          }
        })

        navigation.push('/pub/1/users')
        expect($location().route).toBe(null)
      })

      it('should match listed values regardless of case', () => {
        const [$location, navigation] = virtualNavigation('/', {
          garden: '/pub/:gardenId/:tab(posts|plants)?'
        })

        navigation.push('/pub/1/POSTS')
        expect($location()).toMatchObject({
          route: 'garden',
          params: {
            gardenId: '1',
            tab: 'POSTS'
          }
        })
      })

      it('should match splat routes', () => {
        const [$location, navigation] = virtualNavigation('/', {
          files: '/files/*',
          api: '/api/*'
        })

        navigation.push('/files/documents/report.pdf')
        expect($location()).toMatchObject({
          route: 'files',
          params: {
            splat: 'documents/report.pdf'
          }
        })

        navigation.push('/api/v1/users/123')
        expect($location()).toMatchObject({
          route: 'api',
          params: {
            splat: 'v1/users/123'
          }
        })
      })

      it('should handle URL encoding in parameters', () => {
        const [$location, navigation] = virtualNavigation('/', {
          search: '/search/:query'
        })

        navigation.push('/search/hello%20world')
        expect($location()).toMatchObject({
          route: 'search',
          params: {
            query: 'hello world'
          }
        })

        navigation.push('/search/special%2Bchars%26symbols')
        expect($location()).toMatchObject({
          route: 'search',
          params: {
            query: 'special+chars&symbols'
          }
        })
      })

      it('should handle special characters in route patterns', () => {
        const [$location, navigation] = virtualNavigation('/', {
          apiV1: '/api/v1.0/:endpoint',
          brackets: '/data[test]/:id',
          special: '/path+with+plus/:param'
        })

        navigation.push('/api/v1.0/test')
        expect($location()).toMatchObject({
          route: 'apiV1',
          params: {
            endpoint: 'test'
          }
        })

        navigation.push('/data[test]/123')
        expect($location()).toMatchObject({
          route: 'brackets',
          params: {
            id: '123'
          }
        })

        navigation.push('/path+with+plus/value')
        expect($location()).toMatchObject({
          route: 'special',
          params: {
            param: 'value'
          }
        })
      })

      it('should handle trailing slashes correctly', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          users: '/users/'
        })

        navigation.push('/home/')
        expect($location()).toMatchObject({
          route: 'home',
          params: {}
        })

        navigation.push('/users')
        expect($location()).toMatchObject({
          route: 'users',
          params: {}
        })

        navigation.push('/users/')
        expect($location()).toMatchObject({
          route: 'users',
          params: {}
        })
      })

      it('should handle root path', () => {
        const [$location] = virtualNavigation('/', {
          home: '/',
          about: '/about'
        })

        expect($location()).toMatchObject({
          route: 'home',
          params: {}
        })
      })

      it('should return nomatch when no route matches', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about'
        })

        navigation.push('/unknown-path')
        expect($location()).toMatchObject({
          route: null,
          params: {}
        })
      })

      it('should be case insensitive', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about'
        })

        navigation.push('/HOME')
        expect($location()).toMatchObject({
          route: 'home',
          params: {}
        })

        navigation.push('/ABOUT')
        expect($location()).toMatchObject({
          route: 'about',
          params: {}
        })
      })

      it('should prioritize exact matches over parameterized routes', () => {
        const [$location, navigation] = virtualNavigation('/', {
          userNew: '/users/new',
          user: '/users/:id'
        })

        navigation.push('/users/new')
        expect($location()).toMatchObject({
          route: 'userNew',
          params: {}
        })
      })

      it('should handle complex nested routes', () => {
        const [$location, navigation] = virtualNavigation('/', {
          adminUserPermission: '/admin/users/:userId/permissions/:permission',
          adminUser: '/admin/users/:id',
          admin: '/admin'
        })

        navigation.push('/admin/users/123/permissions/read')
        expect($location()).toMatchObject({
          route: 'adminUserPermission',
          params: {
            userId: '123',
            permission: 'read'
          }
        })
      })

      it('should update when pathname changes', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          about: '/about'
        })

        navigation.push('/home')
        expect($location()).toMatchObject({
          route: 'home',
          params: {}
        })

        navigation.push('/about')
        expect($location()).toMatchObject({
          route: 'about',
          params: {}
        })
      })

      it('should handle trailing slash', () => {
        location.pathname = '/about/'

        const [$location] = browserNavigation({
          home: '/home',
          about: '/about',
          contact: '/contact'
        })

        expect($location()).toMatchObject({
          route: 'about',
          params: {}
        })
      })
    })

    describe('navigation', () => {
      beforeEach(() => {
        window.history.replaceState(null, '', '/')
      })

      afterEach(() => {
        vi.unstubAllGlobals()
      })

      describe('goBackTo', () => {
        it('should go back to the previous entry at the href', () => {
          const back = stubNavigationApi('/list/')

          expect(goBackTo('/list')).toBeTruthy()
          expect(back).toHaveBeenCalled()
        })

        it('should not go back to the previous entry at another href', () => {
          const back = stubNavigationApi('/list?page=2')

          expect(goBackTo('/list')).toBeFalsy()
          expect(back).not.toHaveBeenCalled()
        })

        it('should not go back to the previous entry of another document', () => {
          const back = stubNavigationApi('/list', false)

          expect(goBackTo('/list')).toBeFalsy()
          expect(back).not.toHaveBeenCalled()
        })

        it('should not go back without the Navigation API', () => {
          expect(goBackTo('/list')).toBeFalsy()
        })
      })

      describe('browserRouter', () => {
        it('should handle location state correctly', () => {
          window.history.replaceState(null, '', '/test?param=value#section')

          const [$location] = browserNavigation()
          const { $pathname, $search, $hash, $href } = $location

          expect($location()).toEqual({
            pathname: '/test',
            search: '?param=value',
            hash: '#section',
            href: '/test?param=value#section',
            action: null,
            route: null,
            params: {}
          })
          expect($pathname()).toBe('/test')
          expect($search()).toBe('?param=value')
          expect($hash()).toBe('#section')
          expect($href()).toBe('/test?param=value#section')
        })

        it('should push new state', () => {
          window.history.replaceState(null, '', '/current')

          const [$location, navigation] = browserNavigation()

          navigation.push('/new-path')

          expect($location.$href()).toBe('/new-path')
          expect(window.location.pathname).toBe('/new-path')
        })

        it('should not push new state when href is same', () => {
          window.history.replaceState(null, '', '/same')

          const lengthBefore = window.history.length
          const [, navigation] = browserNavigation()

          navigation.push('/same')

          expect(window.history.length).toBe(lengthBefore)
        })

        it('should push state with navigation update object', () => {
          window.history.replaceState(null, '', '/current?old=value#old')

          const [$location, navigation] = browserNavigation()

          navigation.push({
            pathname: '/new',
            search: '?new=value'
          })

          expect($location.$href()).toBe('/new?new=value#old')
          expect(window.location.pathname).toBe('/new')
          expect(window.location.search).toBe('?new=value')
          expect(window.location.hash).toBe('#old')
        })

        it('should replace state when href changes', () => {
          window.history.replaceState(null, '', '/current')

          const lengthBefore = window.history.length
          const [$location, navigation] = browserNavigation()

          navigation.replace('/replaced')

          expect(lengthBefore).toBe(window.history.length)
          expect($location.$href()).toBe('/replaced')
          expect(window.location.pathname).toBe('/replaced')
        })

        it('should not replace state when href is same', () => {
          window.history.replaceState(null, '', '/same')

          const [$location, navigation] = browserNavigation()
          const locationBefore = $location()

          navigation.replace('/same')

          expect($location()).toBe(locationBefore)
        })

        it('should go back instead of replacing state when the previous entry is at the href', () => {
          window.history.replaceState(null, '', '/form')

          const back = stubNavigationApi('/list')
          const [$location, navigation] = browserNavigation()
          const locationBefore = $location()

          navigation.replace('/list')

          expect(back).toHaveBeenCalled()
          // The location comes with the traversal
          expect($location()).toBe(locationBefore)
          expect(window.location.pathname).toBe('/form')
        })

        it('should replace state when the previous entry is at another href', () => {
          window.history.replaceState(null, '', '/form')

          const back = stubNavigationApi('/other')
          const [$location, navigation] = browserNavigation()

          navigation.replace('/list')

          expect(back).not.toHaveBeenCalled()
          expect($location.$href()).toBe('/list')
          expect(window.location.pathname).toBe('/list')
        })

        it('should replace state with navigation update object', () => {
          window.history.replaceState(null, '', '/current?old=value#old')

          const lengthBefore = window.history.length
          const [$location, navigation] = browserNavigation()

          navigation.replace({
            pathname: '/replaced',
            hash: '#new'
          })

          expect(lengthBefore).toBe(window.history.length)
          expect($location.$href()).toBe('/replaced?old=value#new')
          expect(window.location.pathname).toBe('/replaced')
          expect(window.location.search).toBe('?old=value')
          expect(window.location.hash).toBe('#new')
        })

        it('should remove trailing slash from pushed paths', () => {
          window.history.replaceState(null, '', '/current')

          const [$location, navigation] = browserNavigation()

          navigation.push('/new-path/')

          expect($location.$href()).toBe('/new-path')
          expect(window.location.pathname).toBe('/new-path')
        })

        it('should handle search params in navigation update', () => {
          window.history.replaceState(null, '', '/current')

          const [$location, navigation] = browserNavigation()
          const searchParams = new URLSearchParams()

          searchParams.set('param1', 'value1')
          searchParams.set('param2', 'value2')

          navigation.push({
            searchParams
          })

          expect($location.$href()).toBe('/current?param1=value1&param2=value2')
          expect(window.location.pathname).toBe('/current')
          expect(window.location.search).toBe('?param1=value1&param2=value2')
        })

        it('should update location signals when navigating', () => {
          const [$location, navigation] = browserNavigation()
          const { $pathname, $search } = $location

          expect($pathname()).toBe('/')
          expect($search()).toBe('')

          navigation.push('/new-path?param=value')

          expect($pathname()).toBe('/new-path')
          expect($search()).toBe('?param=value')
        })

        it('should navigate back and forward in browser history', () => {
          const [, navigation] = browserNavigation()
          const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
          const forward = vi.spyOn(window.history, 'forward').mockImplementation(() => {})

          navigation.back()
          navigation.forward()

          expect(back).toHaveBeenCalledTimes(1)
          expect(back.mock.contexts[0]).toBe(window.history)
          expect(forward).toHaveBeenCalledTimes(1)
          expect(forward.mock.contexts[0]).toBe(window.history)

          back.mockRestore()
          forward.mockRestore()
        })

        it('should load the page again as a whole document', () => {
          const [, navigation] = browserNavigation()
          const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {})

          navigation.reload()

          expect(reload).toHaveBeenCalledOnce()

          reload.mockRestore()
        })

        it('should not go back without the Navigation API', () => {
          const [, navigation] = browserNavigation()

          navigation.push('/a')

          expect(navigation.$canGoBack()).toBe(false)
        })

        it('should go back as the Navigation API can', () => {
          const navigationApi = {
            canGoBack: false
          }

          vi.stubGlobal('navigation', navigationApi)

          const [, navigation] = browserNavigation()

          expect(navigation.$canGoBack()).toBe(false)

          navigationApi.canGoBack = true
          navigation.push('/a')

          expect(navigation.$canGoBack()).toBe(true)
        })
      })

      describe('virtualRouter', () => {
        it('should handle initial virtual state correctly', () => {
          const [$location] = virtualNavigation()
          const { $pathname, $search, $hash, $href } = $location

          expect($location()).toEqual({
            pathname: '/',
            search: '',
            hash: '',
            href: '/',
            action: null,
            route: null,
            params: {}
          })
          expect($pathname()).toBe('/')
          expect($search()).toBe('')
          expect($hash()).toBe('')
          expect($href()).toBe('/')
        })

        it('should push new virtual state', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.push('/virt-path')

          expect($location.$href()).toBe('/virt-path')
          expect($location().action).toBe('push')
          // Window URL is not affected by virtual navigation
          expect(window.location.pathname).toBe('/')
        })

        it('should not push when href is same', () => {
          const [$location, navigation] = virtualNavigation()
          const before = $location()

          navigation.push('/')

          expect($location()).toBe(before)
        })

        it('should push with navigation update object', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.replace('/current?old=value#old')
          navigation.push({
            pathname: '/new',
            search: '?new=value'
          })

          expect($location.$href()).toBe('/new?new=value#old')
          expect($location().pathname).toBe('/new')
          expect($location().search).toBe('?new=value')
          expect($location().hash).toBe('#old')
          expect($location().action).toBe('push')
        })

        it('should replace state when href changes', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.push('/first')
          navigation.replace('/replaced')

          expect($location.$href()).toBe('/replaced')
          expect($location().action).toBe('replace')
        })

        it('should not replace when href is same', () => {
          const [$location, navigation] = virtualNavigation()
          const snapshot = $location()

          navigation.replace('/')

          expect($location()).toBe(snapshot)
        })

        it('should go back instead of replacing when the previous entry is at the href', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.push('/list')
          navigation.push('/form')
          navigation.replace('/list')

          expect($location.$href()).toBe('/list')
          expect($location().action).toBe('pop')

          navigation.back()
          expect($location.$href()).toBe('/')

          navigation.forward()
          navigation.forward()
          expect($location.$href()).toBe('/form')
        })

        it('should remove trailing slash from pushed paths', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.push('/new-path/')

          expect($location.$href()).toBe('/new-path')
          expect($location().pathname).toBe('/new-path')
          expect($location().action).toBe('push')
        })

        it('should handle search params in navigation update', () => {
          const [$location, navigation] = virtualNavigation()
          const searchParams = new URLSearchParams()

          searchParams.set('param1', 'value1')
          searchParams.set('param2', 'value2')

          navigation.push({
            searchParams
          })

          expect($location.$href()).toBe('/?param1=value1&param2=value2')
          expect($location().pathname).toBe('/')
          expect($location().search).toBe('?param1=value1&param2=value2')
          expect($location().action).toBe('push')
        })

        it('should update virtual location signals when navigating', () => {
          const [$location, navigation] = virtualNavigation()
          const { $pathname, $search } = $location

          expect($pathname()).toBe('/')
          expect($search()).toBe('')

          navigation.push('/new-path?param=value')

          expect($pathname()).toBe('/new-path')
          expect($search()).toBe('?param=value')
        })

        it('should handle virtual history navigation methods', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.push('/a')
          navigation.push('/b')
          navigation.push('/c')

          navigation.back()
          expect($location.$href()).toBe('/b')

          navigation.back()
          expect($location.$href()).toBe('/a')

          navigation.forward()
          expect($location.$href()).toBe('/b')
        })

        it('should stay where it is on reload', () => {
          const [$location, navigation] = virtualNavigation()

          navigation.push('/a')
          navigation.reload()

          expect($location.$href()).toBe('/a')
          expect(navigation.$canGoBack()).toBe(true)
        })

        it('should go back from any entry but the first', () => {
          const [, navigation] = virtualNavigation()

          expect(navigation.$canGoBack()).toBe(false)

          navigation.push('/a')
          expect(navigation.$canGoBack()).toBe(true)

          navigation.back()
          expect(navigation.$canGoBack()).toBe(false)

          navigation.forward()
          expect(navigation.$canGoBack()).toBe(true)
        })

        it('should keep a path that the URL parser reads as a host as a path', () => {
          const [$location] = virtualNavigation('///', {
            home: '/'
          })

          expect($location()).toMatchObject({
            pathname: '///',
            route: null
          })
        })

        it('should read a broken absolute url as a path that no route has', () => {
          const [$location] = virtualNavigation('http://x:99999/', {
            home: '/'
          })

          expect($location()).toMatchObject({
            pathname: '//x:99999/',
            route: null
          })
        })

        it('should not take the start of a path with two slashes for a host', () => {
          const [$location] = virtualNavigation('//evil.example/admin', {
            admin: '/admin'
          })

          expect($location()).toMatchObject({
            pathname: '//evil.example/admin',
            route: null
          })
        })

        it('should keep the trailing slash in the pathname, as the browser does', () => {
          const [$location] = virtualNavigation('/about/', {
            about: '/about'
          })

          expect($location()).toMatchObject({
            pathname: '/about/',
            href: '/about',
            route: 'about'
          })
        })
      })
    })
  })
})
