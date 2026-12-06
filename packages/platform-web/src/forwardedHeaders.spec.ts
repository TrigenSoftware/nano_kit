import {
  describe,
  expect,
  it
} from 'vitest'
import {
  InjectionContext,
  provide
} from '@nano_kit/store'
import { ForwardedHeaders$ } from './forwardedHeaders.js'

describe('platform-web', () => {
  describe('ForwardedHeaders$', () => {
    it('should forward no headers by default, as in the browser', () => {
      const context = new InjectionContext()

      expect(context.get(ForwardedHeaders$)).toEqual({})
    })

    it('should give the headers that the server provides', () => {
      const context = new InjectionContext([
        provide(ForwardedHeaders$, {
          'x-forwarded-for': '203.0.113.7'
        })
      ])

      expect(context.get(ForwardedHeaders$)).toEqual({
        'x-forwarded-for': '203.0.113.7'
      })
    })
  })
})
