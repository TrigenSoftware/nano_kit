import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-raw-browser-state.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const error = (state: string, place: string, instead: string) => ({
  message: `\`${state}\` ${place} runs on the server, which has no browser, and is not reactive, so it never follows changes. The stores of the kit are reactive, hold a fallback on the server and are replaced in tests: use ${instead}.`
})
const atTopLevel = (state: string, instead: string) => ({
  message: new RegExp(`^\`${state.replace(/[.$]/g, '\\$&')}\` at the top level of the module runs on the server.+: use ${instead.replace(/[.$()]/g, '\\$&')}\\.$`)
})
const titleWrite = {
  message: 'A write of `document.title` fights the router for the title: `syncHead` sets the title from `Head$` and overwrites this one, and `useTitle()`, `Title$` and the announcer of navigation never see it. Set the title with `title()` in `Head$` of the router.'
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('ssr', () => {
      ruleTester.run('no-raw-browser-state', rule, {
        valid: [
          {
            name: 'should pass a store of the kit in a factory',
            code: `
import { BooleanCodec } from '@nano_kit/store'
import { localStored } from '@nano_kit/platform-web'

export function Theme$() {
  const $dark = localStored('dark', false, BooleanCodec)

  return { $dark }
}
`
          },
          {
            name: 'should pass handlers, effects, helpers and services, which run only in the browser',
            filename: 'x.tsx',
            code: `
import { useEffect } from 'react'

export function Page() {
  const onResize = () => console.log(window.innerWidth)

  useEffect(() => {
    console.log(scrollY)
  }, [])

  return <button onClick={() => matchMedia('(pointer: coarse)').matches} onResize={onResize}/>
}

export function measure() {
  return innerWidth
}

export class PlaceService$ {
  locate() {
    return navigator.geolocation
  }
}
`
          },
          {
            name: 'should pass a read of the title outside a factory and a render',
            code: `
export function shareLink() {
  return { title: document.title, url: location.href }
}
`
          },
          {
            name: 'should pass names of globals in strings, as in an inline script of the theme',
            code: `
export const themeScript = \`
  if (localStorage.getItem('dark') === 'true') document.documentElement.classList.add('dark')
\`
`
          },
          {
            name: 'should pass a name that shadows a global',
            code: `
import { browserNavigation } from '@nano_kit/router'

const [location, navigation] = browserNavigation(routes)

export const path = location.path

export function Router$(innerWidth: number) {
  return innerWidth
}
`
          },
          {
            name: 'should pass properties and keys named as globals, types and other globals',
            code: `
const options = { location: '/', innerWidth: 0 }

export const width = options.innerWidth
export const body = document.body

window.addEventListener('resize', () => {})

export function Channels$() {
  const channels = new Map<string, BroadcastChannel>()

  return { channels }
}
`
          },
          {
            name: 'should pass a function in PascalCase outside a .jsx or .tsx file, which is not a component',
            filename: 'x.ts',
            code: `
export function Width() {
  return innerWidth
}
`
          }
        ],
        invalid: [
          {
            name: 'should report a global in a factory',
            code: `
import { signal } from '@nano_kit/store'

export function Theme$() {
  /* Throws on the server, and never follows the storage */
  const $dark = signal(localStorage.getItem('dark') === 'true')

  return { $dark }
}
`,
            errors: [error('localStorage', 'in the factory `Theme$`', '`localStored` of `@nano_kit/platform-web`')]
          },
          {
            name: 'should report the top level, a factory with what it nests, and the body of a component and of a hook',
            filename: 'x.tsx',
            code: `
import { action, onMount, signal } from '@nano_kit/store'

const touch = matchMedia('(pointer: coarse)').matches

export function Theme$() {
  const $dark = signal(window.localStorage.getItem('dark') === 'true')
  const save = action(() => localStorage.setItem('dark', String($dark())))

  onMount($dark, () => {
    $dark(document.visibilityState === 'visible')
  })

  return { $dark, save, touch }
}

export function Width() {
  return <span>{innerWidth}</span>
}

export function useOnline() {
  return navigator.onLine
}
`,
            errors: [
              atTopLevel('matchMedia', '`mediaQuery` of `@nano_kit/platform-web`'),
              error('localStorage', 'in the factory `Theme$`', '`localStored` of `@nano_kit/platform-web`'),
              error('localStorage', 'in the factory `Theme$`', '`localStored` of `@nano_kit/platform-web`'),
              error('document.visibilityState', 'in the factory `Theme$`', '`$pageVisible` of `@nano_kit/platform-web`'),
              error('innerWidth', 'in the body of `Width`', '`$innerWidth` of `@nano_kit/platform-web`'),
              error('navigator.onLine', 'in the body of `useOnline`', '`$networkOnline` of `@nano_kit/platform-web`')
            ]
          },
          {
            name: 'should report the render of a component of nanoviews and of a wrapped component',
            filename: 'x.tsx',
            code: `
import { forwardRef, memo } from 'react'
import { component$ } from 'nanoviews'

export const Lang = component$(() => navigator.language)
export default component$(() => navigator.userAgent)
export const Ratio = memo(() => <span>{devicePixelRatio}</span>)
export const Scroll = forwardRef((props, ref) => <div ref={ref}>{scrollY}</div>)
`,
            errors: [
              error('navigator.language', 'in the body of `Lang`', '`Locales$` and `browserLocale` of `@nano_kit/platform-web`'),
              error('navigator.userAgent', 'in the body of a `component$`', '`UserAgent$` of `@nano_kit/platform-web`'),
              error('devicePixelRatio', 'in the body of `Ratio`', '`$devicePixelRatio` of `@nano_kit/platform-web`'),
              error('scrollY', 'in the body of `Scroll`', '`$scrollY` of `@nano_kit/platform-web`')
            ]
          },
          {
            name: 'should report every global the kit keeps in a store, also through window',
            code: `
document.title
document.cookie
window.location.href
location.reload()
sessionStorage.clear()
navigator.languages
window.navigator.userAgent
window.matchMedia('(min-width: 600px)')
innerHeight
outerWidth
outerHeight
scrollX
screenLeft
screenTop
document.hidden
window.document.fullscreenElement
screen.orientation
navigator.geolocation
navigator.permissions
new BroadcastChannel('events')
`,
            errors: [
              atTopLevel('document.title', '`useTitle()` or `inject(Title$)` of the router to read the title, and `title()` in `Head$` to set it'),
              atTopLevel('document.cookie', '`cookieStored` of `@nano_kit/platform-web` on `inject(CookieStore$)`'),
              atTopLevel('location', '`$location` and the navigation of the router, from `inject(Location$)` and `inject(Navigation$)`'),
              atTopLevel('location', '`$location` and the navigation of the router, from `inject(Location$)` and `inject(Navigation$)`'),
              atTopLevel('sessionStorage', '`sessionStored` of `@nano_kit/platform-web`'),
              atTopLevel('navigator.languages', '`Locales$` and `browserLocale` of `@nano_kit/platform-web`'),
              atTopLevel('navigator.userAgent', '`UserAgent$` of `@nano_kit/platform-web`'),
              atTopLevel('matchMedia', '`mediaQuery` of `@nano_kit/platform-web`'),
              atTopLevel('innerHeight', '`$innerHeight` of `@nano_kit/platform-web`'),
              atTopLevel('outerWidth', '`$outerWidth` of `@nano_kit/platform-web`'),
              atTopLevel('outerHeight', '`$outerHeight` of `@nano_kit/platform-web`'),
              atTopLevel('scrollX', '`$scrollX` of `@nano_kit/platform-web`'),
              atTopLevel('screenLeft', '`$screenLeft` of `@nano_kit/platform-web`'),
              atTopLevel('screenTop', '`$screenTop` of `@nano_kit/platform-web`'),
              atTopLevel('document.hidden', '`$pageVisible` of `@nano_kit/platform-web`'),
              atTopLevel('document.fullscreenElement', '`$fullscreen` of `@nano_kit/platform-web`'),
              atTopLevel('screen.orientation', '`$screenOrientation` of `@nano_kit/platform-web`'),
              atTopLevel('navigator.geolocation', '`$geolocation` of `@nano_kit/platform-web`'),
              atTopLevel('navigator.permissions', '`permission` of `@nano_kit/platform-web`'),
              atTopLevel('BroadcastChannel', '`broadcasted` of `@nano_kit/platform-web`')
            ]
          },
          {
            name: 'should report a write of the title anywhere, and not its read in a helper',
            filename: 'x.tsx',
            code: `
export function rename(name: string) {
  console.log(document.title)
  document.title = name
}

export function Page() {
  return <button onClick={() => { window.document.title += '!' }}/>
}
`,
            errors: [titleWrite, titleWrite]
          },
          {
            name: 'should report the script of a Svelte component, which runs on the server for each instance',
            filename: 'Theme.svelte',
            code: `
let dark = localStorage.getItem('dark') === 'true'
`,
            errors: [atTopLevel('localStorage', '`localStored` of `@nano_kit/platform-web`')]
          },
          {
            name: 'should report globals that the config declares, as with the browser environment',
            languageOptions: {
              env: {
                browser: true
              }
            },
            code: `
export function Size$() {
  return { width: window.innerWidth, ratio: devicePixelRatio }
}
`,
            errors: [
              error('innerWidth', 'in the factory `Size$`', '`$innerWidth` of `@nano_kit/platform-web`'),
              error('devicePixelRatio', 'in the factory `Size$`', '`$devicePixelRatio` of `@nano_kit/platform-web`')
            ]
          }
        ]
      })
    })
  })
})
