import {
  type Accessor,
  type Destroy,
  effect,
  signal
} from '@nano_kit/store'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest'
import { blocker } from './blocker.js'
import {
  type Navigation,
  browserNavigation,
  virtualNavigation
} from './navigation.js'

const destroys: Destroy[] = []

function startBlocker(navigation: Navigation<any>, $when: Accessor<boolean>) {
  const [$blocked, proceed, cancel, listen] = blocker(navigation, $when)
  const stop = listen()

  destroys.push(stop)

  return {
    $blocked,
    proceed,
    cancel,
    stop
  }
}

// The Navigation API of a browser with the `/list` entry before the current one, and nothing that traverses for real
function stubNavigationApi() {
  const native = Object.assign(new EventTarget(), {
    currentEntry: {
      index: 1
    },
    entries: () => [
      {
        url: `${location.origin}/list`,
        sameDocument: true
      }
    ],
    traverseTo: vi.fn((key: string, options?: { info: unknown }) => traverse('/list', {
      key,
      ...options
    })),
    back: vi.fn((options?: { info: unknown }) => traverse('/list', options))
  })

  function traverse(
    href: string,
    {
      key = 'list-key',
      info,
      cancelable = true
    }: {
      key?: string
      info?: unknown
      cancelable?: boolean
    } = {}
  ) {
    const event = Object.assign(new Event('navigate', {
      cancelable
    }), {
      navigationType: 'traverse',
      destination: {
        url: `${location.origin}${href}`,
        key
      },
      info
    })

    native.dispatchEvent(event)

    return event
  }

  vi.stubGlobal('navigation', native)

  return {
    native,
    traverse
  }
}

describe('router', () => {
  describe('blocker', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      window.history.replaceState(null, '', '/edit')
    })

    afterEach(() => {
      destroys.splice(0).forEach(destroy => destroy())
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    describe('transition', () => {
      it('should hold a transition to another page while the condition is met', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked } = startBlocker(navigation, signal(true))

        expect($blocked()).toBe(false)

        navigation.push('/list')

        expect($blocked()).toBe(true)
        expect($location.$href()).toBe('/edit')
      })

      it('should not hold a transition when the condition is not met', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked } = startBlocker(navigation, signal(false))

        navigation.push('/list')

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/list')
      })

      it('should read an accessor that is not a signal on every transition', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        let dirty = false
        const { $blocked } = startBlocker(navigation, () => dirty)

        dirty = true
        navigation.push('/list')

        expect($blocked()).toBe(true)
        expect($location.$href()).toBe('/edit')
      })

      it('should not hold a transition within the same path', () => {
        const [$location, navigation] = virtualNavigation('/edit/')
        const { $blocked } = startBlocker(navigation, signal(true))

        navigation.push({
          search: '?tab=2'
        })
        navigation.push({
          hash: '#title'
        })

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/edit?tab=2#title')
      })

      it('should hold going back without the Navigation API', () => {
        const [$location, navigation] = virtualNavigation('/list')

        navigation.push('/edit')

        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        navigation.back()

        expect($blocked()).toBe(true)
        expect($location.$href()).toBe('/edit')

        proceed()

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/list')
      })

      it('should keep the transition the navigation had', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const transition = vi.fn((fn, nextLocation) => fn(nextLocation))

        navigation.transition = transition

        const { proceed } = startBlocker(navigation, signal(true))

        navigation.push('/list')
        expect(transition).not.toHaveBeenCalled()

        proceed()
        expect(transition).toHaveBeenCalledOnce()
        expect($location.$href()).toBe('/list')
      })
    })

    describe('proceed', () => {
      it('should go on with the held transition', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        navigation.push('/list')
        proceed()

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/list')
      })

      it('should go on once when called twice', () => {
        const [$location, navigation] = virtualNavigation('/list')

        navigation.push('/post')
        navigation.push('/edit')

        const { proceed } = startBlocker(navigation, signal(true))

        navigation.back()
        proceed()
        proceed()

        expect($location.$href()).toBe('/post')
      })

      it('should not hold a redirect from the page it goes on to', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        destroys.push(effect(() => {
          if ($location.$href() === '/list') {
            navigation.replace('/login')
          }
        }))
        navigation.push('/list')
        proceed()

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/login')
      })

      it('should hold the next transition again', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        navigation.push('/list')
        proceed()
        navigation.push('/post')

        expect($blocked()).toBe(true)
        expect($location.$href()).toBe('/list')
      })

      it('should hold the next transition after one that has failed', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const transition = vi.spyOn(navigation, 'transition').mockImplementationOnce(() => {
          throw new Error('Failed to leave')
        })
        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        navigation.push('/list')

        expect(proceed).toThrow('Failed to leave')
        expect(transition).toHaveBeenCalledOnce()

        navigation.push('/post')

        expect($blocked()).toBe(true)
        expect($location.$href()).toBe('/edit')
      })
    })

    describe('cancel', () => {
      it('should stay on the page', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked, proceed, cancel } = startBlocker(navigation, signal(true))

        navigation.push('/list')
        cancel()

        expect($blocked()).toBe(false)

        proceed()

        expect($location.$href()).toBe('/edit')
      })
    })

    describe('condition', () => {
      it('should go on with the held transition once the condition is not met anymore', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const $dirty = signal(true)
        const { $blocked } = startBlocker(navigation, $dirty)

        navigation.push('/list')
        $dirty(false)

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/list')
      })

      it('should not go on with a canceled transition once the condition is not met anymore', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const $dirty = signal(true)
        const { cancel } = startBlocker(navigation, $dirty)

        navigation.push('/list')
        cancel()
        $dirty(false)

        expect($location.$href()).toBe('/edit')
      })
    })

    describe('listen', () => {
      it('should not hold transitions before and after listening', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const [$blocked, , , listen] = blocker(navigation, signal(true))

        navigation.push('/list')
        expect($location.$href()).toBe('/list')

        listen()()
        navigation.push('/edit')

        expect($blocked()).toBe(false)
        expect($location.$href()).toBe('/edit')
      })

      it('should drop the held transition when it stops', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const { $blocked, proceed, stop } = startBlocker(navigation, signal(true))

        navigation.push('/list')
        stop()

        expect($blocked()).toBe(false)

        proceed()

        expect($location.$href()).toBe('/edit')
      })

      it('should wrap the transition once for all blockers of a navigation', () => {
        const [, navigation] = virtualNavigation('/edit')
        const first = startBlocker(navigation, signal(true))
        const { transition } = navigation
        const second = startBlocker(navigation, signal(true))

        first.stop()
        second.stop()
        startBlocker(navigation, signal(true))

        expect(navigation.transition).toBe(transition)
      })
    })

    describe('several blockers', () => {
      it('should ask once about a transition', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const first = startBlocker(navigation, signal(true))
        const second = startBlocker(navigation, signal(true))

        navigation.push('/list')

        expect(first.$blocked()).toBe(true)
        expect(second.$blocked()).toBe(false)

        first.proceed()

        expect(second.$blocked()).toBe(false)
        expect($location.$href()).toBe('/list')
      })

      it('should ask the one whose condition is met', () => {
        const [$location, navigation] = virtualNavigation('/edit')
        const first = startBlocker(navigation, signal(false))
        const second = startBlocker(navigation, signal(true))

        navigation.push('/list')

        expect(first.$blocked()).toBe(false)
        expect(second.$blocked()).toBe(true)
        expect($location.$href()).toBe('/edit')
      })

      it('should ask once about a traversal of the browser', () => {
        const { traverse } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const first = startBlocker(navigation, signal(true))
        const second = startBlocker(navigation, signal(true))

        traverse('/list')

        expect(first.$blocked()).toBe(true)
        expect(second.$blocked()).toBe(false)

        first.proceed()
        vi.runAllTimers()

        expect(second.$blocked()).toBe(false)
      })
    })

    describe('browser history', () => {
      it('should hold a traversal to another page and go on with it', () => {
        const { native, traverse } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        expect(traverse('/list').defaultPrevented).toBe(true)
        expect($blocked()).toBe(true)

        proceed()

        expect($blocked()).toBe(false)
        // Chrome rejects a traversal that starts in the task of the canceled one
        expect(native.traverseTo).not.toHaveBeenCalled()

        vi.runAllTimers()

        expect(native.traverseTo).toHaveBeenCalledExactlyOnceWith('list-key', expect.anything())
        expect(native.traverseTo.mock.results[0].value.defaultPrevented).toBe(false)
      })

      it('should not hold a traversal when the condition is not met', () => {
        const { traverse } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const { $blocked } = startBlocker(navigation, signal(false))

        expect(traverse('/list').defaultPrevented).toBe(false)
        expect($blocked()).toBe(false)
      })

      it('should not hold a traversal within the same path', () => {
        const { traverse } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const { $blocked } = startBlocker(navigation, signal(true))

        expect(traverse('/edit?tab=2').defaultPrevented).toBe(false)
        expect($blocked()).toBe(false)
      })

      it('should not ask about a traversal the browser does not let cancel', () => {
        const { traverse } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const { $blocked } = startBlocker(navigation, signal(true))

        traverse('/list', {
          cancelable: false
        })

        expect($blocked()).toBe(false)
      })

      it('should leave going back to the traversal it comes with', () => {
        stubNavigationApi()

        const back = vi.spyOn(window.history, 'back').mockReturnValue()
        const [, navigation] = browserNavigation()
        const { $blocked } = startBlocker(navigation, signal(true))

        navigation.back()

        expect(back).toHaveBeenCalledOnce()
        expect($blocked()).toBe(false)

        back.mockRestore()
      })

      it('should ask once about a replace that goes back to the previous entry', () => {
        const { native } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const { $blocked, proceed } = startBlocker(navigation, signal(true))

        navigation.replace('/list')

        expect($blocked()).toBe(true)
        expect(native.back).not.toHaveBeenCalled()

        proceed()

        expect($blocked()).toBe(false)
        expect(native.back).toHaveBeenCalledOnce()
        expect(native.back.mock.results[0].value.defaultPrevented).toBe(false)
      })

      it('should stop holding traversals with listening', () => {
        const { traverse } = stubNavigationApi()
        const [, navigation] = browserNavigation()
        const { stop } = startBlocker(navigation, signal(true))

        stop()

        expect(traverse('/list').defaultPrevented).toBe(false)
      })
    })

    describe('closing the tab', () => {
      function unload() {
        const event = new Event('beforeunload', {
          cancelable: true
        })

        window.dispatchEvent(event)

        return event.defaultPrevented
      }

      it('should ask while the condition is met', () => {
        const [, navigation] = virtualNavigation('/edit')
        const $dirty = signal(true)

        startBlocker(navigation, $dirty)
        expect(unload()).toBe(true)

        $dirty(false)
        expect(unload()).toBe(false)
      })

      it('should not ask after listening', () => {
        const [, navigation] = virtualNavigation('/edit')
        const { stop } = startBlocker(navigation, signal(true))

        stop()

        expect(unload()).toBe(false)
      })
    })
  })
})
