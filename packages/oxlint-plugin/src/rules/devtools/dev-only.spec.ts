import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './dev-only.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const error = {
  message: /^`devtools\(\)` without the development flag of the bundler puts the whole panel into the production bundle, where it only warns and never opens\. Call it inside `if \(import\.meta\.env\.DEV\)`\.$/
}
const errorInFunction = {
  message: /^`devtools\(\)` without the development flag of the bundler .+ Call it inside `if \(import\.meta\.env\.DEV\)`, or after `if \(!import\.meta\.env\.DEV\) return`, in this function: a flag around a call of the function does not count\.$/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('devtools', () => {
      ruleTester.run('dev-only', rule, {
        valid: [
          {
            name: 'should pass a call under import.meta.env.DEV',
            code: `
import { devtools } from '@nano_kit/devtools'

if (import.meta.env.DEV) {
  devtools()
}
`
          },
          {
            name: 'should pass every form of the development flag',
            code: `
import { devtools } from '@nano_kit/devtools'

import.meta.env.DEV && devtools()

if (!import.meta.env.PROD) devtools()

if (process.env.NODE_ENV !== 'production') devtools()

if ('development' === process.env.NODE_ENV) devtools()

if (import.meta.env.MODE === 'development') devtools()

if (import.meta.env.PROD) {
  console.log('production')
} else {
  devtools()
}

const started = import.meta.env.DEV ? devtools() : undefined
`
          },
          {
            name: 'should pass an extra condition joined to the flag with &&',
            code: `
import { devtools } from '@nano_kit/devtools'

if (import.meta.env.DEV && location.hash === '#devtools') {
  devtools()
}
`
          },
          {
            name: 'should pass a helper with the flag inside, and a function declared under the flag',
            code: `
import { devtools } from '@nano_kit/devtools'

export function enableDevtools() {
  if (import.meta.env.DEV) {
    devtools()
  }
}

if (import.meta.env.DEV) {
  setTimeout(() => devtools(), 1000)
}
`
          },
          {
            name: 'should pass a call after an early return of the helper in production, with every form of the flag',
            code: `
import { devtools } from '@nano_kit/devtools'

export function enableDevtools() {
  if (!import.meta.env.DEV) return

  devtools()
}

export function enableDevtoolsUnlessProduction() {
  if (import.meta.env.PROD) {
    return
  }

  devtools()
}

export function enableDevtoolsOnRequest(requested: boolean) {
  if (process.env.NODE_ENV !== 'development' || !requested) {
    console.info('The panel is off')
    return
  }

  devtools()
}

export function startDevtools() {
  if (import.meta.env.MODE === 'production') throw new Error('The panel is for development only')

  devtools()
}
`
          },
          {
            name: 'should pass a call in an inner block after an early return in an outer block of the function',
            code: `
import { devtools } from '@nano_kit/devtools'

export function setup(options: { devtools: boolean, inspect: boolean }) {
  if (!import.meta.env.DEV) {
    return
  }

  if (options.devtools) {
    devtools()
  }
}

export function inspect(options: { devtools: boolean, inspect: boolean }) {
  if (options.inspect) {
    if (!import.meta.env.DEV) return

    devtools()
  }
}
`
          },
          {
            name: 'should pass a call in a callback made after an early return of the function around it',
            code: `
import { devtools } from '@nano_kit/devtools'

export function listenForDevtools() {
  if (!import.meta.env.DEV) return

  window.addEventListener('keydown', (event) => {
    if (event.key === 'F12') {
      devtools()
    }
  })
}
`
          },
          {
            name: 'should pass a function of the same name from outside the kit',
            code: `
import { devtools } from 'zustand/middleware'

export const useStore = create(devtools(() => ({ count: 0 })))
`
          }
        ],
        invalid: [
          {
            name: 'should report a call without the flag',
            code: `
import { devtools } from '@nano_kit/devtools'

devtools()
`,
            errors: [error]
          },
          {
            name: 'should report a call under a flag joined to another condition with ||',
            code: `
import { devtools } from '@nano_kit/devtools'

if (import.meta.env.DEV || location.hash === '#devtools') {
  devtools()
}
`,
            errors: [error]
          },
          {
            name: 'should report a call in the branch of production',
            code: `
import { devtools } from '@nano_kit/devtools'

if (import.meta.env.PROD) {
  devtools()
}

if (process.env.NODE_ENV === 'production') {
  devtools()
} else {
  console.log('development')
}

const started = import.meta.env.MODE !== 'development' ? devtools() : undefined
`,
            errors: [
              error,
              error,
              error
            ]
          },
          {
            name: 'should report a call in an effect and in a helper that is called under the flag',
            code: `
import { devtools } from '@nano_kit/devtools'

useEffect(() => devtools(), [])

function enableDevtools() {
  devtools()
}

if (import.meta.env.DEV) {
  enableDevtools()
}
`,
            errors: [errorInFunction, errorInFunction]
          },
          {
            name: 'should report a call after an early return that lets production through: on the flag not negated, or with an extra condition joined with &&',
            code: `
import { devtools } from '@nano_kit/devtools'

export function enableDevtools() {
  if (import.meta.env.DEV) return

  devtools()
}

export function enableDevtoolsInProduction() {
  if (process.env.NODE_ENV === 'development') {
    return
  }

  devtools()
}

export function enableDevtoolsUnlessQuiet(quiet: boolean) {
  if (!import.meta.env.DEV && quiet) return

  devtools()
}
`,
            errors: [
              errorInFunction,
              errorInFunction,
              errorInFunction
            ]
          },
          {
            name: 'should report a call before the early return, after one in a block around something else, after one that does not return, and in a helper whose caller returns early',
            code: `
import { devtools } from '@nano_kit/devtools'

export function enableDevtools() {
  devtools()

  if (!import.meta.env.DEV) return
}

export function enableDevtoolsQuietly(quiet: boolean) {
  if (quiet) {
    if (!import.meta.env.DEV) return
  }

  devtools()
}

export function enableDevtoolsWithWarning() {
  if (!import.meta.env.DEV) {
    console.warn('The panel is for development only')
  }

  devtools()
}

function startDevtools() {
  devtools()
}

export function setup() {
  if (!import.meta.env.DEV) return

  startDevtools()
}
`,
            errors: [
              {
                ...errorInFunction,
                line: 5
              },
              {
                ...errorInFunction,
                line: 15
              },
              {
                ...errorInFunction,
                line: 23
              },
              {
                ...errorInFunction,
                line: 27
              }
            ]
          },
          {
            name: 'should report a call in the script of a Svelte component',
            filename: 'App.svelte',
            code: `
import { devtools } from '@nano_kit/devtools'

devtools()
`,
            errors: [error]
          },
          {
            name: 'should report devtools under an alias and through a namespace',
            code: `
import { devtools as startDevtools } from '@nano_kit/devtools'
import * as panel from '@nano_kit/devtools'

startDevtools()
panel.devtools({
  library: file => file.includes('/packages/')
})
`,
            errors: [
              {
                message: /^`startDevtools\(\)` without the development flag of the bundler/
              },
              {
                message: /^`panel\.devtools\(\)` without the development flag of the bundler/
              }
            ]
          },
          {
            name: 'should report devtools from a module of the app that re-exports the kit',
            code: `
import { devtools } from '#app/kit'

devtools()
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [error]
          }
        ]
      })
    })
  })
})
