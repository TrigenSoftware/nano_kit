import {
  beforeEach,
  describe,
  it,
  expect
} from 'vitest'
import { fireEvent } from '@testing-library/dom'
import {
  onMount,
  start
} from '@nano_kit/store'
import {
  browserNavigation,
  virtualNavigation
} from './navigation.js'
import {
  listenLinks,
  onLinkClick
} from './links.js'

function clickLink(attributes: Record<string, string>, event?: MouseEventInit) {
  const [$location, navigation] = virtualNavigation('/')
  const link = document.createElement('a')

  Object.entries(attributes).forEach(([name, value]) => link.setAttribute(name, value))
  link.addEventListener('click', onLinkClick.bind(navigation))
  // A link that is left to the browser has nowhere to lead in the tests
  link.addEventListener('click', event => event.preventDefault())
  fireEvent.click(link, event)

  return $location.$href()
}

describe('router', () => {
  describe('links', () => {
    beforeEach(() => {
      window.history.replaceState(null, '', '/')
    })

    describe('onLinkClick', () => {
      it('should navigate to the link', () => {
        expect(clickLink({
          href: '/page'
        })).toBe('/page')
      })

      it('should leave a link to another origin to the browser', () => {
        expect(clickLink({
          href: 'https://example.com/page'
        })).toBe('/')
      })

      it('should leave a link with an external rel to the browser', () => {
        expect(clickLink({
          href: '/page',
          rel: 'external'
        })).toBe('/')
        expect(clickLink({
          href: '/page',
          rel: 'external nofollow'
        })).toBe('/')
      })

      it.each([
        '_blank',
        '_top',
        '_self',
        'preview'
      ])('should leave a link with the %s target to the browser', (target) => {
        expect(clickLink({
          href: '/page',
          target
        })).toBe('/')
      })

      it('should leave a download link to the browser', () => {
        expect(clickLink({
          href: '/report.pdf',
          download: 'report.pdf'
        })).toBe('/')
        expect(clickLink({
          href: '/report.pdf',
          download: ''
        })).toBe('/')
      })

      it.each([
        'altKey',
        'metaKey',
        'ctrlKey',
        'shiftKey'
      ])('should leave a click with %s to the browser', (key) => {
        expect(clickLink({
          href: '/page'
        }, {
          [key]: true
        })).toBe('/')
      })
    })

    describe('listenLinks', () => {
      it('should navigate on link click', () => {
        const [$location, navigation] = browserNavigation()
        const stopMount = onMount($location, () => listenLinks(navigation))
        const link = document.createElement('a')

        link.href = '/enhanced-page'
        link.textContent = 'Enhanced Page'
        document.body.appendChild(link)

        const stop = start($location)

        expect($location.$href()).toBe('/')
        expect(window.location.pathname).toBe('/')

        fireEvent.click(link)

        expect($location.$href()).toBe('/enhanced-page')
        expect(window.location.pathname).toBe('/enhanced-page')

        document.body.removeChild(link)
        stop()
        stopMount()
      })
    })
  })
})
