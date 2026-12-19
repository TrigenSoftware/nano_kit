import {
  describe,
  it,
  expect
} from 'vitest'
import {
  removeTrailingSlash,
  parseHref,
  parseInitialHref,
  createLocation,
  updateLocation,
  updateHref,
  decode
} from './utils.js'

describe('router', () => {
  describe('utils', () => {
    describe('removeTrailingSlash', () => {
      it('should remove trailing slash from path', () => {
        expect(removeTrailingSlash('/path/')).toBe('/path')
        expect(removeTrailingSlash('/nested/path/')).toBe('/nested/path')
      })

      it('should remove trailing slash of the path before the search and the hash', () => {
        expect(removeTrailingSlash('/path/?query=value')).toBe('/path?query=value')
        expect(removeTrailingSlash('/nested/path/?a=1&b=2')).toBe('/nested/path?a=1&b=2')
        expect(removeTrailingSlash('/path/#hash')).toBe('/path#hash')
      })

      it('should keep trailing slash of the search and the hash', () => {
        expect(removeTrailingSlash('/path?next=/')).toBe('/path?next=/')
        expect(removeTrailingSlash('/path?next=/#hash')).toBe('/path?next=/#hash')
        expect(removeTrailingSlash('/path#/guide/')).toBe('/path#/guide/')
      })

      it('should not modify paths without trailing slash', () => {
        expect(removeTrailingSlash('/path')).toBe('/path')
        expect(removeTrailingSlash('/nested/path')).toBe('/nested/path')
        expect(removeTrailingSlash('/path?query=value')).toBe('/path?query=value')
      })

      it('should not remove single slash (root)', () => {
        expect(removeTrailingSlash('/')).toBe('/')
        expect(removeTrailingSlash('/?query=value')).toBe('/?query=value')
      })
    })

    describe('parseHref', () => {
      it('should parse relative href', () => {
        const result = parseHref('/path/to/page?query=value#section')

        expect(result.pathname).toBe('/path/to/page')
        expect(result.search).toBe('?query=value')
        expect(result.hash).toBe('#section')
      })

      it('should parse absolute href', () => {
        const result = parseHref('https://example.com/path?query=value#section')

        expect(result.pathname).toBe('/path')
        expect(result.search).toBe('?query=value')
        expect(result.hash).toBe('#section')
      })

      it('should handle href without query or hash', () => {
        const result = parseHref('/simple/path')

        expect(result.pathname).toBe('/simple/path')
        expect(result.search).toBe('')
        expect(result.hash).toBe('')
      })
    })

    describe('parseInitialHref', () => {
      it('should parse a full url', () => {
        const result = parseInitialHref('https://example.com/path?query=value#section')

        expect(result.pathname).toBe('/path')
        expect(result.search).toBe('?query=value')
        expect(result.hash).toBe('#section')
      })

      it('should read a path that starts with two slashes as a path, not a host', () => {
        const result = parseInitialHref('//evil.example/admin')

        expect(result.host).toBe('a')
        expect(result.pathname).toBe('//evil.example/admin')
        expect(parseInitialHref('///').pathname).toBe('///')
        expect(parseInitialHref('//%').pathname).toBe('//%')
      })

      it('should read a broken absolute url into a path', () => {
        expect(parseInitialHref('http://x:99999/').pathname).toBe('//x:99999/')
      })
    })

    describe('createLocation', () => {
      it('should create a location of a url', () => {
        expect(createLocation(new URL('https://example.com/path/to/page?query=value#section'))).toEqual({
          pathname: '/path/to/page',
          search: '?query=value',
          hash: '#section',
          href: '/path/to/page?query=value#section',
          action: null
        })
      })

      it('should take the action', () => {
        expect(createLocation(new URL('https://example.com/path'), 'push').action).toBe('push')
      })

      it('should remove trailing slash of the path', () => {
        expect(createLocation(new URL('https://example.com/path/?next=/#/guide/'))).toMatchObject({
          pathname: '/path',
          search: '?next=/',
          hash: '#/guide/',
          href: '/path?next=/#/guide/'
        })
      })

      it('should keep a pathname that the browser reads as another host a path of the current origin', () => {
        expect(createLocation({
          pathname: '//evil.example/page',
          search: '?query=value',
          hash: ''
        }).href).toBe('/evil.example/page?query=value')
        expect(createLocation({
          pathname: '/\\evil.example/page',
          search: '',
          hash: ''
        }).href).toBe('/evil.example/page')
      })

      it('should keep a pathname that is a url of its own scheme a path of the current origin', () => {
        expect(createLocation({
          pathname: 'https://evil.example/page',
          search: '',
          hash: ''
        }).href).toBe('/https://evil.example/page')
        expect(createLocation({
          // The URL parser gives such a pathname for `x:javascript:alert(1)`
          pathname: ['javascript', 'alert(1)'].join(':'),
          search: '',
          hash: ''
        }).href).toBe('/javascript:alert(1)')
      })
    })

    describe('updateLocation', () => {
      const location = {
        pathname: '/original/page',
        search: '?original=value',
        hash: '#original'
      }

      describe('object', () => {
        it('should update pathname', () => {
          expect(updateLocation(location, {
            pathname: '/updated/'
          })).toEqual({
            pathname: '/updated',
            search: '?original=value',
            hash: '#original',
            href: '/updated?original=value#original',
            action: null
          })
        })

        it('should update search', () => {
          expect(updateLocation(location, {
            search: '?updated=value'
          }).href).toBe('/original/page?updated=value#original')
        })

        it('should remove search and hash', () => {
          expect(updateLocation(location, {
            search: '',
            hash: ''
          }).href).toBe('/original/page')
        })

        it('should update hash', () => {
          expect(updateLocation(location, {
            hash: '#updated'
          }).href).toBe('/original/page?original=value#updated')
        })

        it('should update with searchParams', () => {
          expect(updateLocation(location, {
            searchParams: new URLSearchParams({
              param1: 'value1',
              param2: 'value2'
            })
          }).href).toBe('/original/page?param1=value1&param2=value2#original')
        })

        it('should remove search with empty searchParams', () => {
          expect(updateLocation(location, {
            searchParams: new URLSearchParams()
          }).href).toBe('/original/page#original')
        })

        it('should update multiple properties', () => {
          expect(updateLocation(location, {
            pathname: '/new',
            search: '?new=param',
            hash: '#new'
          }, 'push')).toEqual({
            pathname: '/new',
            search: '?new=param',
            hash: '#new',
            href: '/new?new=param#new',
            action: 'push'
          })
        })

        it('should keep the href on the current origin whatever the pathname resolves to', () => {
          expect(updateLocation(location, {
            pathname: '/posts/..//evil.example'
          }).href).toBe('/evil.example?original=value#original')
          expect(updateLocation(location, {
            pathname: 'x:https://evil.example'
          }).href).toBe('/https://evil.example?original=value#original')
        })
      })

      describe('string', () => {
        it('should replace the whole address', () => {
          expect(updateLocation(location, '/new?new=param#new').href).toBe('/new?new=param#new')
          expect(updateLocation(location, '/new').href).toBe('/new')
        })

        it('should resolve a string as a link of the page', () => {
          expect(updateLocation(location, '?page=2').href).toBe('/original/page?page=2')
          expect(updateLocation(location, '#top').href).toBe('/original/page?original=value#top')
          expect(updateLocation(location, 'sibling').href).toBe('/original/sibling')
          expect(updateLocation(location, '..').href).toBe('/')
        })

        it('should keep the href on the current origin whatever the string resolves to', () => {
          expect(updateLocation(location, '/.//x//evil.example/page').href).toBe('/x//evil.example/page')
          expect(updateLocation(location, 'x:x:https://evil.example/page').href).toBe('/x:https://evil.example/page')
          expect(updateLocation(location, 'https://evil.example/page').href).toBe('/page')
        })
      })
    })

    describe('updateHref', () => {
      it('should update href string with pathname', () => {
        expect(updateHref('/original?query=value#hash', {
          pathname: '/updated'
        })).toBe('/updated?query=value#hash')
      })

      it('should update href string with search', () => {
        expect(updateHref('/path?original=value#hash', {
          search: '?updated=value'
        })).toBe('/path?updated=value#hash')
      })

      it('should update href string with hash', () => {
        expect(updateHref('/path?query=value#original', {
          hash: '#updated'
        })).toBe('/path?query=value#updated')
      })

      it('should update href string with searchParams', () => {
        expect(updateHref('/path?old=value#hash', {
          searchParams: new URLSearchParams({
            new: 'param'
          })
        })).toBe('/path?new=param#hash')
      })

      it('should keep the trailing slash of the search', () => {
        expect(updateHref('/login?next=/', {
          hash: '#form'
        })).toBe('/login?next=/#form')
      })

      it('should resolve a string as a link of the page', () => {
        expect(updateHref('/users?page=2', '/about/')).toBe('/about')
        expect(updateHref('/users?page=2', '?page=3')).toBe('/users?page=3')
      })
    })

    describe('decode', () => {
      it('should decode a part of a url', () => {
        expect(decode('hello%20world')).toBe('hello world')
      })

      it('should keep a part with a broken escape as it is', () => {
        expect(decode('100%')).toBe('100%')
      })
    })
  })
})
