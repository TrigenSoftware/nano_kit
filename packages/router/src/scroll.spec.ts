import {
  afterEach,
  beforeEach,
  describe,
  it,
  expect,
  vi
} from 'vitest'
import { virtualNavigation } from './navigation.js'
import {
  ScrollRestorator,
  scrollToAnchor
} from './scroll.js'

describe('router', () => {
  describe('scroll', () => {
    describe('scrollToAnchor', () => {
      function addAnchor(attribute: string, value: string) {
        const anchor = document.createElement('a')

        anchor.setAttribute(attribute, value)
        anchor.scrollIntoView = vi.fn()
        document.body.append(anchor)

        return anchor.scrollIntoView
      }

      afterEach(() => {
        document.body.innerHTML = ''
      })

      it('should scroll to an element with the id', () => {
        const scrollIntoView = addAnchor('id', 'install')

        scrollToAnchor('#install', {
          behavior: 'smooth'
        })

        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
          behavior: 'smooth'
        })
      })

      it('should scroll to an element with the name', () => {
        const scrollIntoView = addAnchor('name', 'install')

        scrollToAnchor('#install')

        expect(scrollIntoView).toHaveBeenCalledOnce()
      })

      it('should scroll to an element with an id that is encoded itself', () => {
        const scrollIntoView = addAnchor('id', '%C3%BCber')

        scrollToAnchor('#%C3%BCber')

        expect(scrollIntoView).toHaveBeenCalledOnce()
      })

      it.each([
        'über-uns',
        'get started',
        '100%'
      ])('should scroll to the encoded anchor of %s', (id) => {
        const scrollIntoView = addAnchor('id', id)
        const [$location] = virtualNavigation(`/docs#${id}`)

        scrollToAnchor($location.$hash())

        expect(scrollIntoView).toHaveBeenCalledOnce()
      })

      it('should not scroll without an anchor', () => {
        const scrollIntoView = addAnchor('name', '')

        scrollToAnchor('')
        scrollToAnchor('#')
        scrollToAnchor('#missing')

        expect(scrollIntoView).not.toHaveBeenCalled()
      })
    })

    describe('ScrollRestorator', () => {
      beforeEach(() => {
        sessionStorage.clear()
        vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
      })

      afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
      })

      it('should restore the position of a location once', () => {
        const restorator = new ScrollRestorator()
        const [$location] = virtualNavigation('/list')

        vi.stubGlobal('scrollY', 250)
        restorator.save($location())

        expect(restorator.restore($location())).toBe(true)
        expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 250)
        expect(restorator.restore($location())).toBe(false)
      })

      it('should restore the position at the top', () => {
        const restorator = new ScrollRestorator()
        const [$location] = virtualNavigation('/list')

        vi.stubGlobal('scrollY', 0)
        restorator.save($location())

        expect(restorator.restore($location())).toBe(true)
        expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0)
      })

      it('should not restore the position of a location that is not saved', () => {
        const restorator = new ScrollRestorator()
        const [$location] = virtualNavigation('/list')

        expect(restorator.restore($location())).toBe(false)
        expect(window.scrollTo).not.toHaveBeenCalled()
      })

      it('should restore nothing when the browser denies the storage', () => {
        vi.spyOn(globalThis, 'sessionStorage', 'get').mockImplementation(() => {
          throw new DOMException('The operation is insecure.', 'SecurityError')
        })

        const restorator = new ScrollRestorator()
        const [$location] = virtualNavigation('/list')

        restorator.save($location())

        expect(restorator.restore($location())).toBe(false)
        expect(() => restorator.clear($location())).not.toThrow()
      })
    })
  })
})
