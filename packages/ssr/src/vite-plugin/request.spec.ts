import type { IncomingMessage } from 'node:http'
import {
  describe,
  it,
  expect
} from 'vitest'
import { isPageRequest } from './request.js'

function request(method: string, accept?: string) {
  return {
    method,
    headers: {
      accept
    }
  } as IncomingMessage
}

describe('ssr', () => {
  describe('vite-plugin', () => {
    describe('isPageRequest', () => {
      it('should accept a page opened in a browser', () => {
        expect(isPageRequest(request('GET', 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8'))).toBe(true)
      })

      it.each([
        ['curl', 'GET', '*/*'],
        ['wait-on', 'HEAD', 'application/json, text/plain, */*'],
        ['a client with no Accept', 'GET', undefined]
      ])('should accept a request of %s, which takes any type', (_, method, accept) => {
        expect(isPageRequest(request(method, accept))).toBe(true)
      })

      it.each([
        ['an image in Chrome', 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'],
        ['an image in Firefox', 'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5'],
        ['a stylesheet', 'text/css,*/*;q=0.1'],
        ['data', 'application/json']
      ])('should reject a request for %s', (_, accept) => {
        expect(isPageRequest(request('GET', accept))).toBe(false)
      })

      it('should reject a request that sends data', () => {
        expect(isPageRequest(request('POST', '*/*'))).toBe(false)
      })
    })
  })
})
