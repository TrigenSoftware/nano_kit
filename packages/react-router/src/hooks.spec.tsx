import {
  afterEach,
  describe,
  it,
  expect,
  vi
} from 'vitest'
import {
  type ReactNode,
  useLayoutEffect,
  useState
} from 'react'
import {
  render,
  act,
  cleanup
} from '@testing-library/react'
import { InjectionContextProvider } from '@nano_kit/react'
import {
  provide,
  signal
} from '@nano_kit/store'
import {
  LocationNavigation$,
  Page$,
  virtualNavigation,
  page,
  title
} from '@nano_kit/router'
import { router } from './core.jsx'
import {
  useBlocker,
  useCanGoBack,
  useLocation,
  useNavigation,
  useNavigationBlocker,
  useTitle
} from './hooks.js'

describe('react-router', () => {
  describe('hooks', () => {
    describe('useTitle', () => {
      it('should subscribe to the title of the current page', () => {
        const [$location, navigation] = virtualNavigation('/', {
          home: '/home',
          inbox: '/inbox'
        })
        const $count = signal(1)

        function Page() {
          return null
        }

        const $page = router($location, [
          page('home', {
            default: Page,
            Head$: () => [title('Home')]
          }),
          page('inbox', {
            default: Page,
            Head$: () => [title(() => `Inbox (${$count()})`)]
          })
        ])

        function TestApp() {
          const pageTitle = useTitle()

          return (
            <div>
              {pageTitle}
            </div>
          )
        }

        const { container } = render(
          <InjectionContextProvider
            context={[
              provide(Page$, $page)
            ]}
          >
            <TestApp/>
          </InjectionContextProvider>
        )

        act(() => {
          navigation.push('/home')
        })
        expect(container.innerHTML).toBe('<div>Home</div>')

        act(() => {
          navigation.push('/inbox')
        })
        expect(container.innerHTML).toBe('<div>Inbox (1)</div>')

        act(() => {
          $count(2)
        })
        expect(container.innerHTML).toBe('<div>Inbox (2)</div>')
      })
    })

    describe('useCanGoBack', () => {
      function BackButton() {
        const canGoBack = useCanGoBack()

        return (
          <button disabled={!canGoBack}>
            Back
          </button>
        )
      }

      afterEach(() => {
        cleanup()
        vi.restoreAllMocks()
      })

      it('should subscribe to whether back navigation is possible', () => {
        const locationNavigation = virtualNavigation('/')
        const { container } = render(
          <InjectionContextProvider
            context={[
              provide(LocationNavigation$, locationNavigation)
            ]}
          >
            <BackButton/>
          </InjectionContextProvider>
        )

        expect(container.querySelector('button')!.disabled).toBe(true)

        act(() => {
          locationNavigation[1].push('/about')
        })
        expect(container.querySelector('button')!.disabled).toBe(false)
      })

      it('should hydrate the server markup and update right after', () => {
        const locationNavigation = virtualNavigation('/')
        const container = document.body.appendChild(document.createElement('div'))
        const error = vi.spyOn(console, 'error')

        locationNavigation[1].push('/about')
        // The server knows no history
        container.innerHTML = '<button disabled="">Back</button>'

        render(
          <InjectionContextProvider
            context={[
              provide(LocationNavigation$, locationNavigation)
            ]}
          >
            <BackButton/>
          </InjectionContextProvider>,
          {
            container,
            hydrate: true
          }
        )

        expect(container.querySelector('button')!.disabled).toBe(false)
        expect(error).not.toHaveBeenCalled()
      })
    })

    describe('useNavigationBlocker', () => {
      afterEach(cleanup)

      it('should hold transitions of the given navigation', () => {
        const [$location, navigation] = virtualNavigation('/edit')

        function Page() {
          const [blocked, proceed] = useNavigationBlocker(navigation, true)

          return blocked && <button onClick={proceed}/>
        }

        const { container } = render(
          <Page/>
        )

        act(() => navigation.push('/list'))
        expect($location.$href()).toBe('/edit')

        act(() => container.querySelector('button')!.click())
        expect($location.$href()).toBe('/list')
      })
    })

    describe('useBlocker', () => {
      afterEach(cleanup)

      function renderPage(Page: () => ReactNode) {
        const locationNavigation = virtualNavigation('/edit')
        const { container } = render(
          <InjectionContextProvider
            context={[
              provide(LocationNavigation$, locationNavigation)
            ]}
          >
            <Page/>
          </InjectionContextProvider>,
          {
            reactStrictMode: true
          }
        )

        return {
          $location: locationNavigation[0],
          navigation: locationNavigation[1],
          dialog: () => container.querySelector('p'),
          click: (title: string) => act(
            () => container.querySelector<HTMLButtonElement>(`[title="${title}"]`)!.click()
          )
        }
      }

      function Dialog({
        blocked,
        proceed,
        cancel
      }: {
        blocked: boolean
        proceed: () => void
        cancel: () => void
      }) {
        return blocked && (
          <p>
            <button
              title='leave'
              onClick={proceed}
            />
            <button
              title='stay'
              onClick={cancel}
            />
          </p>
        )
      }

      function createSignalPage() {
        const $dirty = signal(true)

        function Page() {
          const [blocked, proceed, cancel] = useBlocker($dirty)

          return (
            <Dialog
              blocked={blocked}
              proceed={proceed}
              cancel={cancel}
            />
          )
        }

        return {
          $dirty,
          Page
        }
      }

      it('should hold a transition and go on with it', () => {
        const { $location, navigation, dialog, click } = renderPage(createSignalPage().Page)

        expect(dialog()).toBeNull()

        act(() => navigation.push('/list'))

        expect(dialog()).not.toBeNull()
        expect($location.$href()).toBe('/edit')

        click('leave')

        expect(dialog()).toBeNull()
        expect($location.$href()).toBe('/list')
      })

      it('should hold a transition and stay on the page', () => {
        const { $location, navigation, dialog, click } = renderPage(createSignalPage().Page)

        act(() => navigation.push('/list'))
        click('stay')

        expect(dialog()).toBeNull()
        expect($location.$href()).toBe('/edit')
      })

      it('should go on with the held transition once the signal turns false', () => {
        const { $dirty, Page } = createSignalPage()
        const { $location, navigation, dialog } = renderPage(Page)

        act(() => navigation.push('/list'))
        act(() => $dirty(false))

        expect(dialog()).toBeNull()
        expect($location.$href()).toBe('/list')
      })

      it('should follow a value of the component', () => {
        function Page() {
          const [text, setText] = useState('')
          const [blocked, proceed, cancel] = useBlocker(text !== '')

          return (
            <>
              <button
                title='type'
                onClick={() => setText('text')}
              />
              <Dialog
                blocked={blocked}
                proceed={proceed}
                cancel={cancel}
              />
            </>
          )
        }

        const { $location, navigation, dialog, click } = renderPage(Page)

        act(() => navigation.push('/post'))
        expect($location.$href()).toBe('/post')

        click('type')
        act(() => navigation.push('/list'))

        expect(dialog()).not.toBeNull()
        expect($location.$href()).toBe('/post')
      })

      it('should not ask when the value turns false right before the transition', () => {
        const blockedRenders = vi.fn()

        function Page() {
          const navigation = useNavigation()
          const [dirty, setDirty] = useState(true)
          const [blocked] = useBlocker(dirty)

          if (blocked) {
            blockedRenders()
          }

          return (
            <button
              title='save'
              onClick={() => {
                setDirty(false)
                navigation.push('/list')
              }}
            />
          )
        }

        const { $location, click } = renderPage(Page)

        click('save')

        expect($location.$href()).toBe('/list')
        expect(blockedRenders).not.toHaveBeenCalled()
      })

      it('should not hold a redirect of the next page', () => {
        const EditPage = createSignalPage().Page

        function ListPage() {
          const navigation = useNavigation()

          useLayoutEffect(() => navigation.replace('/post'), [])

          return null
        }

        function App() {
          const { pathname } = useLocation()

          return pathname === '/edit'
            ? <EditPage/>
            : pathname === '/list' && <ListPage/>
        }

        const { $location, navigation, click } = renderPage(App)

        act(() => navigation.push('/list'))
        click('leave')

        expect($location.$href()).toBe('/post')
      })

      it('should not hold transitions after unmount', () => {
        const { $location, navigation } = renderPage(createSignalPage().Page)

        cleanup()
        navigation.push('/list')

        expect($location.$href()).toBe('/list')
      })
    })
  })
})
