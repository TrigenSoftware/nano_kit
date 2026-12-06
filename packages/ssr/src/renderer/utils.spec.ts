import {
  describe,
  it,
  expect
} from 'vitest'
import {
  failed,
  link,
  meta,
  notFound,
  page,
  script
} from '@nano_kit/router'
import {
  escapeHtml,
  findFailedPage,
  forwardedFor,
  headDescriptorToHtml,
  isStylesheet
} from './utils.js'

describe('ssr', () => {
  describe('renderer', () => {
    describe('utils', () => {
      describe('escapeHtml', () => {
        it('should escape html special characters', () => {
          expect(escapeHtml('Tom & "Jerry" <3 >:)')).toBe('Tom &amp; &quot;Jerry&quot; &lt;3 &gt;:)')
        })

        it('should keep other characters as is', () => {
          expect(escapeHtml("it's fine/ok?")).toBe("it's fine/ok?")
        })
      })

      describe('headDescriptorToHtml', () => {
        it('should escape attribute values', () => {
          expect(headDescriptorToHtml(meta({
            name: 'description',
            content: 'Tom & "Jerry" <3'
          }))).toBe('<meta name="description" content="Tom &amp; &quot;Jerry&quot; &lt;3" />')
        })

        it('should escape reactive attribute values', () => {
          expect(headDescriptorToHtml(link({
            rel: 'canonical',
            href: () => '/search?q=<a>&b="c"'
          }))).toBe('<link rel="canonical" href="/search?q=&lt;a&gt;&amp;b=&quot;c&quot;" />')
        })

        it('should skip empty attribute values', () => {
          expect(headDescriptorToHtml(meta({
            name: 'description',
            content: null
          }))).toBe('<meta name="description" />')
        })

        it('should render httpEquiv as the http-equiv attribute', () => {
          expect(headDescriptorToHtml(meta({
            httpEquiv: 'refresh',
            content: '0; url=/next'
          }))).toBe('<meta http-equiv="refresh" content="0; url=/next" />')
        })

        it('should insert script code as is', () => {
          expect(headDescriptorToHtml(script({
            type: 'application/ld+json',
            code: '{"a":"<b>"}'
          }))).toBe('<script type="application/ld+json">{"a":"<b>"}</script>')
        })

        it('should escape script end tags of any case in the code', () => {
          expect(headDescriptorToHtml(script({
            type: 'application/ld+json',
            code: '{"a":"</script><img>","b":"</SCRIPT>"}'
          }))).toBe('<script type="application/ld+json">{"a":"\\u003c/script><img>","b":"\\u003c/SCRIPT>"}</script>')
        })

        it('should escape comment openings in the code', () => {
          expect(headDescriptorToHtml(script({
            type: 'application/ld+json',
            code: '{"a":"<!--<script>"}'
          }))).toBe('<script type="application/ld+json">{"a":"\\u003c!--<script>"}</script>')
        })

        it('should skip false attribute values', () => {
          expect(headDescriptorToHtml(script({
            src: '/app.js',
            async: false,
            defer: true
          }))).toBe('<script src="/app.js" defer="true"></script>')
        })
      })

      describe('findFailedPage', () => {
        it('should find the failed page', () => {
          expect(findFailedPage([
            page('home', 'Home'),
            notFound('Not Found'),
            failed('Failed')
          ])?.default).toBe('Failed')
        })

        it('should find nothing without the failed page', () => {
          expect(findFailedPage([
            page('home', 'Home'),
            notFound('Not Found')
          ])).toBeUndefined()
        })
      })

      describe('isStylesheet', () => {
        it('should tell a stylesheet link from the other head tags', () => {
          expect(isStylesheet(link({
            rel: 'stylesheet',
            href: '/app.css'
          }))).toBe(true)
          expect(isStylesheet(link({
            rel: 'modulepreload',
            href: '/app.js'
          }))).toBe(false)
          expect(isStylesheet(script({
            type: 'module',
            src: '/app.js'
          }))).toBe(false)
        })
      })

      describe('forwardedFor', () => {
        it('should append the address of the connection to the incoming header', () => {
          expect(forwardedFor('203.0.113.7, 198.51.100.2', '10.0.0.2')).toBe('203.0.113.7, 198.51.100.2, 10.0.0.2')
        })

        it('should give the address of the connection alone when the request came without the header', () => {
          expect(forwardedFor(undefined, '203.0.113.7')).toBe('203.0.113.7')
          expect(forwardedFor(null, '203.0.113.7')).toBe('203.0.113.7')
        })

        it('should join the lines of a header sent more than once in their order', () => {
          expect(forwardedFor(['203.0.113.7', '198.51.100.2'], '10.0.0.2')).toBe('203.0.113.7, 198.51.100.2, 10.0.0.2')
        })

        it('should keep the incoming header when the address of the connection is unknown', () => {
          expect(forwardedFor('203.0.113.7', undefined)).toBe('203.0.113.7')
        })
      })
    })
  })
})
