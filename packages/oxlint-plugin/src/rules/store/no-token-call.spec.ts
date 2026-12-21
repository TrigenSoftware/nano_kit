import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-token-call.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const called = (token: string) => ({
  message: new RegExp(`^\`${token.replace('$', '\\$')}\\(\\)\` makes a separate instance of the token, outside dependency injection: .* Get it with \`inject\\(${token.replace('$', '\\$')}\\)\``)
})
const constructed = (token: string) => ({
  message: new RegExp(`^\`new ${token.replace('$', '\\$')}\\(\\)\` makes a separate instance of the token, outside dependency injection`)
})

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('no-token-call', rule, {
        valid: [
          {
            name: 'should pass tokens taken from dependency injection',
            code: `
export function Profile$() {
  const { $user } = inject(User$)

  return { $user }
}

export class Session$ extends Injectable$ {
  api = inject(Api$)
}
`
          },
          {
            name: 'should pass tokens passed to inject, provide and provideAs',
            filename: 'x.tsx',
            code: `
const providers = [
  provide(User$, user),
  provideAs(Api$, MockApi$)
]

export function Profile() {
  const { $user } = useInject(User$)

  return <InjectionContextProvider context={providers}>{$user().name}</InjectionContextProvider>
}
`
          },
          {
            name: 'should pass names that are no tokens',
            code: `
effect$(() => console.log('Mounted'))

const Page = component$(() => null)
const profile = Profile()
const date = new Date()
`
          },
          {
            name: 'should pass the base class Injectable$, which is no token',
            code: `
const base = new Injectable$()
`
          }
        ],
        invalid: [
          {
            name: 'should report a token called or constructed directly',
            code: `
export function Profile$() {
  /* A second User$ store: not shared, not replaced by provide() */
  const { $user } = User$()

  return { $user }
}

export class Session$ extends Injectable$ {
  api = new Api$()
}
`,
            errors: [called('User$'), constructed('Api$')]
          },
          {
            name: 'should report a token with an underscore in its name',
            code: `
export function Client$() {
  const url = API_URL$()

  return { client: new Api_Client$(url) }
}
`,
            errors: [called('API_URL$'), constructed('Api_Client$')]
          },
          {
            name: 'should report a token called in a story, which only the presets let through',
            filename: 'Toaster.stories.tsx',
            code: `
export const Default = {
  decorators: [
    context$(provide(Toaster$, Toaster$()))
  ]
}
`,
            errors: [called('Toaster$')]
          }
        ]
      })
    })
  })
})
