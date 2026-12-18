import {
  describe,
  it,
  expect
} from 'vitest'
import type { Routes } from './types.js'
import {
  createLocation,
  parseHref
} from './utils.js'
import { createRouteMatcher } from './matcher.js'

function createMatch<const R extends Routes>(routes: R) {
  const match = createRouteMatcher(routes)

  return (href: string) => match(createLocation(parseHref(href)))
}

describe('router', () => {
  describe('matcher', () => {
    describe('createRouteMatcher', () => {
      it('should match simple routes', () => {
        const match = createMatch({
          home: '/home',
          about: '/about',
          contact: '/contact'
        })

        expect(match('/home')).toMatchObject({
          route: 'home',
          params: {}
        })

        expect(match('/about')).toMatchObject({
          route: 'about',
          params: {}
        })

        expect(match('/contact')).toMatchObject({
          route: 'contact',
          params: {}
        })
      })

      it('should match routes with parameters', () => {
        const match = createMatch({
          user: '/users/:id',
          userEdit: '/users/:id/edit',
          post: '/posts/:postId'
        })

        expect(match('/users/123')).toMatchObject({
          route: 'user',
          params: {
            id: '123'
          }
        })

        expect(match('/users/456/edit')).toMatchObject({
          route: 'userEdit',
          params: {
            id: '456'
          }
        })

        expect(match('/posts/abc-def')).toMatchObject({
          route: 'post',
          params: {
            postId: 'abc-def'
          }
        })
      })

      it('should keep a parameter with a broken escape as it is', () => {
        const match = createMatch({
          discount: '/discounts/:value'
        })

        expect(match('/discounts/100%')).toMatchObject({
          route: 'discount',
          params: {
            value: '100%'
          }
        })
      })

      it('should match routes with optional parameters', () => {
        const match = createMatch({
          blog: '/blog/:page?',
          category: '/blog/category/:slug/:page?'
        })

        expect(match('/blog')).toMatchObject({
          route: 'blog',
          params: {}
        })
        expect(match('/blog').params).not.toHaveProperty('page')

        expect(match('/blog/2')).toMatchObject({
          route: 'blog',
          params: {
            page: '2'
          }
        })

        expect(match('/blog/category/tech')).toMatchObject({
          route: 'category',
          params: {
            slug: 'tech'
          }
        })
        expect(match('/blog/category/tech').params).not.toHaveProperty('page')

        expect(match('/blog/category/tech/3')).toMatchObject({
          route: 'category',
          params: {
            slug: 'tech',
            page: '3'
          }
        })
      })

      it('should match routes with parameters limited to listed values', () => {
        const match = createMatch({
          about: '/:lang(en|ja)/about'
        })

        expect(match('/ja/about')).toMatchObject({
          route: 'about',
          params: {
            lang: 'ja'
          }
        })

        expect(match('/de/about').route).toBe(null)
      })

      it('should match routes with optional parameters limited to listed values', () => {
        const match = createMatch({
          garden: '/pub/:gardenId/:tab(posts|plants)?'
        })

        expect(match('/pub/1')).toMatchObject({
          route: 'garden',
          params: {
            gardenId: '1'
          }
        })
        expect(match('/pub/1').params).not.toHaveProperty('tab')

        expect(match('/pub/1/plants')).toMatchObject({
          route: 'garden',
          params: {
            gardenId: '1',
            tab: 'plants'
          }
        })

        expect(match('/pub/1/users').route).toBe(null)
      })

      it('should match listed values regardless of case', () => {
        const match = createMatch({
          garden: '/pub/:gardenId/:tab(posts|plants)?'
        })

        expect(match('/pub/1/POSTS')).toMatchObject({
          route: 'garden',
          params: {
            gardenId: '1',
            tab: 'POSTS'
          }
        })
      })

      it('should match splat routes', () => {
        const match = createMatch({
          files: '/files/*',
          api: '/api/*'
        })

        expect(match('/files/documents/report.pdf')).toMatchObject({
          route: 'files',
          params: {
            splat: 'documents/report.pdf'
          }
        })

        expect(match('/api/v1/users/123')).toMatchObject({
          route: 'api',
          params: {
            splat: 'v1/users/123'
          }
        })
      })

      it('should handle URL encoding in parameters', () => {
        const match = createMatch({
          search: '/search/:query'
        })

        expect(match('/search/hello%20world')).toMatchObject({
          route: 'search',
          params: {
            query: 'hello world'
          }
        })

        expect(match('/search/special%2Bchars%26symbols')).toMatchObject({
          route: 'search',
          params: {
            query: 'special+chars&symbols'
          }
        })
      })

      it('should handle special characters in route patterns', () => {
        const match = createMatch({
          apiV1: '/api/v1.0/:endpoint',
          brackets: '/data[test]/:id',
          special: '/path+with+plus/:param'
        })

        expect(match('/api/v1.0/test')).toMatchObject({
          route: 'apiV1',
          params: {
            endpoint: 'test'
          }
        })

        expect(match('/data[test]/123')).toMatchObject({
          route: 'brackets',
          params: {
            id: '123'
          }
        })

        expect(match('/path+with+plus/value')).toMatchObject({
          route: 'special',
          params: {
            param: 'value'
          }
        })
      })

      it('should handle trailing slashes correctly', () => {
        const match = createMatch({
          home: '/home',
          users: '/users/'
        })

        expect(match('/home/')).toMatchObject({
          route: 'home',
          params: {}
        })

        expect(match('/users')).toMatchObject({
          route: 'users',
          params: {}
        })

        expect(match('/users/')).toMatchObject({
          route: 'users',
          params: {}
        })
      })

      it('should ignore the trailing slash of a pattern with an optional parameter', () => {
        const match = createMatch({
          about: '/:lang(en|ja)?/about/',
          blog: '/blog/:page?/',
          files: '/files/*/'
        })

        expect(match('/about').route).toBe('about')
        expect(match('/ja/about').route).toBe('about')
        expect(match('/blog').route).toBe('blog')
        expect(match('/blog/2').route).toBe('blog')
        expect(match('/files/a').route).toBe('files')
      })

      it('should handle root path', () => {
        const match = createMatch({
          home: '/',
          about: '/about'
        })

        expect(match('/')).toMatchObject({
          route: 'home',
          params: {}
        })
      })

      it('should return nomatch when no route matches', () => {
        const match = createMatch({
          home: '/home',
          about: '/about'
        })

        expect(match('/unknown-path')).toMatchObject({
          route: null,
          params: {}
        })
      })

      it('should be case insensitive', () => {
        const match = createMatch({
          home: '/home',
          about: '/about'
        })

        expect(match('/HOME')).toMatchObject({
          route: 'home',
          params: {}
        })

        expect(match('/ABOUT')).toMatchObject({
          route: 'about',
          params: {}
        })
      })

      it('should prioritize exact matches over parameterized routes', () => {
        const match = createMatch({
          userNew: '/users/new',
          user: '/users/:id'
        })

        expect(match('/users/new')).toMatchObject({
          route: 'userNew',
          params: {}
        })
      })

      it('should handle complex nested routes', () => {
        const match = createMatch({
          adminUserPermission: '/admin/users/:userId/permissions/:permission',
          adminUser: '/admin/users/:id',
          admin: '/admin'
        })

        expect(match('/admin/users/123/permissions/read')).toMatchObject({
          route: 'adminUserPermission',
          params: {
            userId: '123',
            permission: 'read'
          }
        })
      })

      it('should match the root path with a route of a single optional parameter', () => {
        const match = createMatch({
          home: '/:lang(en|ja)?'
        })

        expect(match('/').route).toBe('home')
        expect(match('/').params).toEqual({})
        expect(match('/ja')).toMatchObject({
          route: 'home',
          params: {
            lang: 'ja'
          }
        })
        expect(match('/about').route).toBe(null)
      })

      it('should match a splat route without the rest of the path', () => {
        const match = createMatch({
          files: '/files/*',
          all: '/*'
        })

        expect(match('/files').route).toBe('files')
        expect(match('/').route).toBe('all')
        expect(match('/').params).toEqual({})
      })

      it('should match non-ASCII characters and spaces in route patterns', () => {
        const match = createMatch({
          about: '/über-uns',
          page: '/my page/:id',
          section: '/:section(news|ニュース)/last'
        })

        expect(match('/über-uns').route).toBe('about')
        expect(match('/%C3%BCber-uns').route).toBe('about')
        expect(match('/my page/1')).toMatchObject({
          route: 'page',
          params: {
            id: '1'
          }
        })
        expect(match('/ニュース/last')).toMatchObject({
          route: 'section',
          params: {
            section: 'ニュース'
          }
        })
      })

      it('should give parameters of the matched route only', () => {
        const match = createMatch({
          userEdit: '/users/:userId/edit',
          user: '/users/:id'
        })

        expect(match('/users/1').params).toEqual({
          id: '1'
        })
      })

      it('should create one matcher for the same routes', () => {
        const routes = {
          home: '/'
        }

        expect(createRouteMatcher(routes)).toBe(createRouteMatcher(routes))
      })
    })
  })
})
