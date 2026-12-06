import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import { escape } from '../../../test/messages.ts'
import rule from './hydration-id.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * The error of an id without the prefix of its store.
 * @param id - The id.
 * @param example - The id the message gives as an example.
 * @returns The expected error.
 */
function noPrefix(id: string, example: string) {
  return {
    message: new RegExp(`^${escape(`The hydration id \`'${id}'\` has no prefix of its store: `)}.+${escape(`such as \`'${example}'\`.`)}$`)
  }
}

/**
 * The error of an id used twice.
 * @param id - The id.
 * @returns The expected error.
 */
function twice(id: string) {
  return {
    message: new RegExp(`^${escape(`The hydration id \`'${id}'\` is used twice in this file: `)}`)
  }
}

/**
 * The error of an id that is not a string literal.
 * @param example - The id the message gives as an example.
 * @returns The expected error.
 */
function notLiteral(example: string) {
  return {
    message: new RegExp(`^The hydration id is not a string literal: .+${escape(`such as \`'${example}'\`.`)}$`)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('hydration-id', rule, {
        valid: [
          {
            name: 'should pass ids with the prefix of their store, each used once',
            code: `
import { hydratable, signal } from '@nano_kit/store'

export function User$() {
  const $id = hydratable('user.id', signal<number | null>(null))
  const $profile = hydratable('user.profile', signal<Profile | null>(null))
  const $settings = hydratable('user.settings', signal(defaultSettings))

  return { $id, $profile, $settings }
}
`
          },
          {
            name: 'should pass a prefix that is not the name of the factory',
            code: `
import { hydratable, signal } from '@nano_kit/store'

export function RenderTime$() {
  const $renderTime = hydratable('time.render', signal(Date.now()))

  return { $renderTime }
}
`
          },
          {
            name: 'should pass a template literal without expressions',
            code: `
import { hydratable, signal } from '@nano_kit/store'

const $id = hydratable(\`user.id\`, signal(null))
`
          },
          {
            name: 'should pass hydratable of query, which takes no id',
            code: `
import { client, hydratable } from '@nano_kit/query'

export function Client$() {
  return client(hydratable())
}
`
          },
          {
            name: 'should pass hydratable() without arguments from a module of the app, which is the one of query',
            code: `
import { client, hydratable } from '#app/kit'

export function Client$() {
  return client(hydratable())
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            }
          },
          {
            name: 'should pass hydratable that is not of the kit',
            code: `
import { hydratable } from 'some-lib'

const $id = hydratable('id', signal(null))
const $copy = hydratable('id', signal(null))
`
          },
          {
            name: 'should pass hydratable from a module of the app that re-exports the kit, as it may be the setting of query',
            code: `
import { hydratable, signal } from '#app/kit'

export function Cart$() {
  const $items = hydratable('items', signal([]))

  return { $items }
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            }
          }
        ],
        invalid: [
          {
            name: 'should report ids without a prefix and an id used twice',
            code: `
import { hydratable, signal } from '@nano_kit/store'

export function User$() {
  const $id = hydratable('id', signal<number | null>(null))
  const $profile = hydratable('profile', signal<Profile | null>(null))
  /* The same id: one value overwrites the other */
  const $settings = hydratable('profile', signal(defaultSettings))

  return { $id, $profile, $settings }
}
`,
            errors: [
              {
                ...noPrefix('id', 'user.id'),
                line: 5
              },
              {
                ...noPrefix('profile', 'user.profile'),
                line: 6
              },
              {
                ...twice('profile'),
                line: 8
              }
            ]
          },
          {
            name: 'should report an id used twice in two stores of a file',
            code: `
import { hydratable, signal } from '@nano_kit/store'

export function User$() {
  const $id = hydratable('user.id', signal(null))

  return { $id }
}

export function Author$() {
  const $id = hydratable('user.id', signal(null))

  return { $id }
}
`,
            errors: [twice('user.id')]
          },
          {
            name: 'should report ids that are not string literals',
            code: `
import { hydratable, signal } from '@nano_kit/store'

export function Session$() {
  const $token = hydratable(TOKEN_ID, signal(''))
  const $expires = hydratable(\`\${prefix}.expires\`, signal(0))

  return { $token, $expires }
}
`,
            errors: [notLiteral('session.name'), notLiteral('session.name')]
          },
          {
            name: 'should report ids with an empty prefix or name, or with spaces',
            code: `
import { hydratable, signal } from '@nano_kit/store'

export const Settings$ = () => ({
  $theme: hydratable('.theme', signal('light')),
  $locale: hydratable('settings.', signal('en')),
  $layout: hydratable('settings layout', signal('grid'))
})
`,
            errors: [
              noPrefix('.theme', 'settings.name'),
              noPrefix('settings.', 'settings.name'),
              noPrefix('settings layout', 'settings.name')
            ]
          },
          {
            name: 'should report an id in a class token and outside of a store',
            code: `
import { Injectable$, hydratable, signal } from '@nano_kit/store'

export class Session$ extends Injectable$ {
  $token = hydratable('token', signal(''))
}

const $theme = hydratable('theme', signal('light'))
`,
            errors: [noPrefix('token', 'session.token'), noPrefix('theme', 'store.theme')]
          },
          {
            name: 'should report hydratable under an alias and through a namespace',
            code: `
import { hydratable as persist, signal } from '@nano_kit/store'
import * as kit from '@nano_kit/store'

export function Cart$() {
  const $items = persist('items', signal([]))
  const $total = kit.hydratable('total', signal(0))

  return { $items, $total }
}
`,
            errors: [noPrefix('items', 'cart.items'), noPrefix('total', 'cart.total')]
          }
        ]
      })
    })
  })
})
