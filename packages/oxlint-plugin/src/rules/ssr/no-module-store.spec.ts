import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-module-store.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const error = (name: string) => ({
  message: `\`${name}\` at the top level of the module creates state that every request of the server shares: the data of one user leaks into the page of another, and in tests into the next test. Create it in a function that runs for each request, such as a factory \`Name$\`.`
})

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('ssr', () => {
      ruleTester.run('no-module-store', rule, {
        valid: [
          {
            name: 'should pass state created in factories',
            code: `
import { signal } from '@nano_kit/store'
import { client, hydratable, mutations } from '@nano_kit/query'

export function Cart$() {
  const $cart = signal<Item[]>([])

  return { $cart }
}

export function Client$() {
  return client(mutations(), hydratable())
}
`
          },
          {
            name: 'should pass derived values and reads at the top level',
            code: `
import { computed, mountable } from '@nano_kit/store'
import { $innerWidth } from '@nano_kit/platform-web'

export const $wide = computed(() => $innerWidth() > 1024)
export const $mountedWidth = mountable($innerWidth)
export const width = $innerWidth()
`
          },
          {
            name: 'should pass the state of the browser that is only read',
            code: `
import { mediaQuery, permission } from '@nano_kit/platform-web'

export const $mobile = mediaQuery('(max-width: 600px)')
export const $camera = permission('camera')
`
          },
          {
            name: 'should pass hydratable of the query, which creates no state',
            code: `
import { hydratable } from '@nano_kit/query'

export const settings = [hydratable()]
`
          },
          {
            name: 'should pass functions of the same names from other libraries',
            code: `
import { atom, computed } from 'nanostores'
import { signal } from '@preact/signals'
import { form } from './form'

export const $count = atom(0)
export const $double = computed($count, count => count * 2)
export const count = signal(0)
export const login = form()
`
          },
          {
            name: 'should pass state in the fields of a class, which each instance creates anew',
            code: `
import { signal } from '@nano_kit/store'

export class Cart$ {
  $items = signal<Item[]>([])
}
`
          },
          {
            name: 'should pass a .svelte file, whose module script cannot be told from the script of an instance',
            filename: 'Counter.svelte',
            code: `
import { signal } from '@nano_kit/store'

const $count = signal(0)
`
          },
          {
            name: 'should pass a .vue file, whose module script cannot be told from the script of an instance',
            filename: 'Counter.vue',
            code: `
import { signal } from '@nano_kit/store'

const $count = signal(0)
`
          }
        ],
        invalid: [
          {
            name: 'should report a signal and a client at the top level',
            code: `
import { signal } from '@nano_kit/store'
import { client, mutations } from '@nano_kit/query'

/* One cart and one cache for every request of the server */
export const $cart = signal<Item[]>([])
export const { query, mutation } = client(mutations())
`,
            errors: [error('signal'), error('client')]
          },
          {
            name: 'should report each function that creates state, once for the outermost call',
            code: `
import { hydratable, signal } from '@nano_kit/store'
import { cookieStored, syncedCookieStored } from '@nano_kit/platform-web'
import { intl } from '@nano_kit/intl'
import { field, fieldset, form } from '@nano_kit/form'
import { virtualNavigation } from '@nano_kit/router'
import { browserNavigation } from '@nano_kit/react-router'

export const $user = hydratable('user.profile', signal(null))
export const $token = cookieStored('token', '')
export const $consent = syncedCookieStored('consent', '')
export const i18n = intl(messages)
export const login = form({
  email: field(''),
  phones: fieldset([field('')])
})
export const $search = field('')
export const tags = fieldset([])
export const [$location, navigation] = browserNavigation(routes)
export const [$testLocation] = virtualNavigation('/', routes)
`,
            errors: [
              error('hydratable'),
              error('cookieStored'),
              error('syncedCookieStored'),
              error('intl'),
              error('form'),
              error('field'),
              error('fieldset'),
              error('browserNavigation'),
              error('virtualNavigation')
            ]
          },
          {
            name: 'should report state kept in a storage or shared between tabs',
            code: `
import { BooleanCodec } from '@nano_kit/store'
import {
  broadcasted,
  localStored,
  sessionStored,
  syncedLocalStored,
  syncedSessionStored
} from '@nano_kit/platform-web'

export const $dark = localStored('dark', false, BooleanCodec)
export const $theme = syncedLocalStored('theme', 'light')
export const $draft = sessionStored('draft', '')
export const $tab = syncedSessionStored('tab', 'home')
export const $events = broadcasted('events')
`,
            errors: [
              error('localStored'),
              error('syncedLocalStored'),
              error('sessionStored'),
              error('syncedSessionStored'),
              error('broadcasted')
            ]
          },
          {
            name: 'should report state that a class creates once: in a static field and in a static block',
            code: `
import { signal } from '@nano_kit/store'

export class Cart {
  static $items = signal<Item[]>([])

  static {
    Cart.$total = signal(0)
  }
}
`,
            errors: [error('signal'), error('signal')]
          },
          {
            name: 'should report state in blocks and in a default export of the module',
            code: `
import { signal } from '@nano_kit/store'

if (import.meta.env.DEV) {
  globalThis.$debug = signal(false)
}

export default signal(0)
`,
            errors: [error('signal'), error('signal')]
          },
          {
            name: 'should report a signal under an alias and through a namespace',
            code: `
import { signal as createSignal } from 'agera'
import * as kit from 'nanoviews/store'

export const $count = createSignal(0)
export const $name = kit.signal('')
`,
            errors: [error('signal'), error('signal')]
          },
          {
            name: 'should report a signal from a module of the app that re-exports the kit',
            code: `
import { signal } from '#app/kit'

export const $count = signal(0)
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [error('signal')]
          }
        ]
      })
    })
  })
})
