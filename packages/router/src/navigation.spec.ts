import {
  afterEach,
  beforeEach,
  describe,
  it,
  expect,
  vi
} from 'vitest'
import { start } from '@nano_kit/store'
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

    describe('browserNavigation', () => {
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

      it('should take the pathname without its trailing slash', () => {
        window.history.replaceState(null, '', '/about/')

        const [$location] = browserNavigation({
          about: '/about'
        })

        expect($location()).toMatchObject({
          pathname: '/about',
          href: '/about',
          route: 'about'
        })
      })

      it('should keep the trailing slash of the search', () => {
        const [$location, navigation] = browserNavigation()

        navigation.push({
          pathname: '/login',
          search: '?next=/garden/'
        })

        expect($location.$search()).toBe('?next=/garden/')
        expect(window.location.search).toBe('?next=/garden/')
      })

      it('should resolve a string as a link of the page', () => {
        window.history.replaceState(null, '', '/users?page=2')

        const [$location, navigation] = browserNavigation()

        navigation.push('#top')
        expect($location.$href()).toBe('/users?page=2#top')

        navigation.push('?page=3')
        expect($location.$href()).toBe('/users?page=3')
      })

      it('should push the anchor the page is at without a new entry', () => {
        const [$location, navigation] = browserNavigation()

        navigation.push('/docs#install')

        const { length } = window.history
        const locationBefore = $location()

        navigation.push('/docs#install')

        expect(window.history.length).toBe(length)
        // The location still updates, for the page to scroll to the anchor again
        expect($location()).not.toBe(locationBefore)
        expect($location()).toEqual(locationBefore)
      })

      it('should follow the history of the browser without a transition', () => {
        const [$location, navigation] = browserNavigation({
          list: '/list'
        })
        const transition = vi.spyOn(navigation, 'transition')
        const stop = start($location)

        window.history.replaceState(null, '', '/list')
        window.dispatchEvent(new PopStateEvent('popstate'))

        expect($location()).toMatchObject({
          href: '/list',
          route: 'list',
          action: 'pop'
        })
        expect(transition).not.toHaveBeenCalled()

        stop()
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

    describe('virtualNavigation', () => {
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

      it('should keep the trailing slash of the search and the hash', () => {
        const [$location, navigation] = virtualNavigation('/login?next=/')

        expect($location.$href()).toBe('/login?next=/')

        navigation.push('/docs/?from=/#/guide/')

        expect($location()).toMatchObject({
          pathname: '/docs',
          search: '?from=/',
          hash: '#/guide/',
          href: '/docs?from=/#/guide/'
        })
      })

      it('should resolve a string as a link of the page', () => {
        const [$location, navigation] = virtualNavigation('/users/1')

        navigation.push('?tab=posts')
        expect($location.$href()).toBe('/users/1?tab=posts')

        navigation.push('#top')
        expect($location.$href()).toBe('/users/1?tab=posts#top')

        navigation.push('2')
        expect($location.$href()).toBe('/users/2')
      })

      it('should push the anchor the page is at without a new entry', () => {
        const [$location, navigation] = virtualNavigation('/docs')

        navigation.push('/docs#install')

        const locationBefore = $location()

        navigation.push('/docs#install')

        // The location still updates, for the page to scroll to the anchor again
        expect($location()).not.toBe(locationBefore)
        expect($location()).toEqual(locationBefore)

        navigation.back()

        expect($location.$href()).toBe('/docs')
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

      it('should stay as it is when there is nowhere to go', () => {
        const [$location, navigation] = virtualNavigation('/docs')
        const locationBefore = $location()

        navigation.back()
        navigation.forward()

        expect($location()).toBe(locationBefore)
      })

      it('should drop the entries after the current one on push', () => {
        const [$location, navigation] = virtualNavigation('/')

        navigation.push('/a')
        navigation.push('/b')
        navigation.back()
        navigation.back()
        navigation.push('/c')
        navigation.forward()

        expect($location.$href()).toBe('/c')

        navigation.back()

        expect($location.$href()).toBe('/')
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
          pathname: '//',
          route: null
        })
      })

      it('should read a broken absolute url as a path that no route has', () => {
        const [$location] = virtualNavigation('http://x:99999/', {
          home: '/'
        })

        expect($location()).toMatchObject({
          pathname: '//x:99999',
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

      it('should take the pathname without its trailing slash', () => {
        const [$location] = virtualNavigation('/about/', {
          about: '/about'
        })

        expect($location()).toMatchObject({
          pathname: '/about',
          href: '/about',
          route: 'about'
        })
      })
    })
  })
})
