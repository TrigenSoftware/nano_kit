import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './require-action.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * Builds the error the rule reports for a plain function a factory returns.
 * @param name - The name of the function.
 * @param factory - The name of the factory.
 * @returns The expected error.
 */
function error(name: string, factory: string) {
  return {
    message: `\`${name}\` is returned from \`${factory}\` as a plain function: an effect that calls it subscribes to every signal it reads and reruns when any of them changes. Wrap an action in \`action()\`, or, if it gives a value derived from signals, make it a \`computed\` or an accessor named \`$${name}\`.`
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('require-action', rule, {
        valid: [
          {
            name: 'should pass a function wrapped in action',
            code: `
import { action } from '@nano_kit/store'

export function User$() {
  /* ... */
  const logout = action(async () => {
    await userService.logout()
    invalidateSession()
  })

  return { login, logout, $user }
}
`
          },
          {
            name: 'should pass an accessor named with $',
            code: `
import { signal } from '@nano_kit/store'

export function Cart$() {
  const $items = signal<Item[]>([])
  const $total = () => $items().reduce((sum, item) => sum + item.price, 0)

  return { $items, $total }
}
`
          },
          {
            name: 'should pass functions of the API, which are not function literals',
            code: `
import { inject } from '@nano_kit/store'
import { field, form } from '@nano_kit/form'

export function Profile$() {
  const { mutation } = inject(Client$)
  const [save] = mutation(ProfileService.save)
  const $name = field('')
  const [{ submit }] = form({ $name }, values => save(values))

  return { save, submit, $name }
}
`
          },
          {
            name: 'should pass a function written right in the returned object, as services do',
            code: `
export function Api$() {
  return {
    getUser: (id: number) => fetch(\`/api/users/\${id}\`)
  }
}
`
          },
          {
            name: 'should pass methods of a class, as services do',
            code: `
import { Injectable$ } from '@nano_kit/store'

export class GardenService$ extends Injectable$ {
  getGardens() {
    return fetch('/api/gardens')
  }

  remove = (id: number) => fetch(\`/api/gardens/\${id}\`, { method: 'DELETE' })
}
`
          },
          {
            name: 'should pass the factories of a page, which return no store',
            code: `
export function Stores$() {
  const load = () => [User$]

  return { load }
}

export function Head$() {
  const title = () => 'Home'

  return { title }
}

export function StatusCode$() {
  const code = () => 404

  return { code }
}
`
          },
          {
            name: 'should pass a function that is not a token factory',
            code: `
export function createUser() {
  const logout = () => session.clear()

  return { logout }
}

export function useSyncHead() {
  const update = () => document.title

  return { update }
}
`
          },
          {
            name: 'should pass a function declared outside the factory',
            code: `
const logout = () => session.clear()

export function User$() {
  return { logout }
}
`
          },
          {
            name: 'should pass an object returned from a function nested in the factory',
            code: `
import { computed } from '@nano_kit/store'

export function Range$() {
  const $range = computed(() => {
    const contains = (value: number) => value > 0

    return { contains }
  })

  return { $range }
}
`
          }
        ],
        invalid: [
          {
            name: 'should report a plain arrow function the store returns',
            code: `
export function User$() {
  /* ... */
  const logout = async () => {
    await userService.logout()
    invalidateSession()
  }

  return { login, logout, $user }
}
`,
            errors: [error('logout', 'User$')]
          },
          {
            name: 'should report a function declaration and a function expression',
            code: `
export function Counter$() {
  const $count = signal(0)
  const reset = function () {
    $count(0)
  }

  function increment() {
    $count(count => count + 1)
  }

  return { $count, reset, increment }
}
`,
            errors: [error('reset', 'Counter$'), error('increment', 'Counter$')]
          },
          {
            name: 'should report a function that only reads, as the message offers a computed or an accessor too',
            code: `
import { signal } from '@nano_kit/store'

export function Session$() {
  const $user = signal<User | null>(null)
  const getUsername = () => $user()?.name

  return { $user, getUsername }
}
`,
            errors: [error('getUsername', 'Session$')]
          },
          {
            name: 'should report a function under another key, from a factory in a constant',
            code: `
export const User$ = () => {
  const logout = () => session.clear()

  if (session.guest) {
    return { signOut: logout }
  }

  return { logout }
}
`,
            errors: [error('logout', 'User$'), error('logout', 'User$')]
          }
        ]
      })
    })
  })
})
