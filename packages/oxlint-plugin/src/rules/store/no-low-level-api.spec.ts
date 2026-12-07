import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-low-level-api.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * Builds the error for a low-level export of the kit.
 * @param name - The name of the export.
 * @returns The expected error.
 */
function error(name: string) {
  return {
    message: new RegExp(`^\`${name}\` is a low-level export of the kit, made for adapters, framework bindings and tests: in the code of an app it does by hand what the kit does for you\\. `)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('no-low-level-api', rule, {
        valid: [
          {
            name: 'should pass the high-level API of the store',
            code: `
import { mountable, onMount, signal } from '@nano_kit/store'

export function Clock$() {
  const $now = mountable(signal(Date.now()))

  onMount($now, () => {
    const timer = setInterval(() => $now(Date.now()), 1000)

    return () => clearInterval(timer)
  })

  return { $now }
}
`
          },
          {
            name: 'should pass the high-level API through a namespace import',
            code: `
import * as store from '@nano_kit/store'

const $count = store.signal(0)

store.effect(() => console.log($count()))
`
          },
          {
            name: 'should pass the hooks of a signal coming into use and going out of it at once',
            code: `
import { mountable, onStart, onStop, signal } from '@nano_kit/store'
import { field, form } from '@nano_kit/form'

export function LoginForm$() {
  const $password = field('')
  const $shownAt = signal(0)
  const loginForm = form({ $password }, values => api.signIn(values))
  const [{ reset }, $error] = loginForm

  onStart(mountable($error), () => $shownAt(Date.now()))
  onStop(mountable($error), reset)

  return { $password, $shownAt, loginForm }
}
`
          },
          {
            name: 'should pass the same names from other libraries',
            code: `
import { readonly } from 'vue'
import { observe } from 'mobx'
import { subscribe } from 'valtio'

const state = readonly(source)
`
          }
        ],
        invalid: [
          {
            name: 'should report a raw lifecycle hook, naming what to use instead',
            code: `
import { mountable, onMounted, signal } from '@nano_kit/store'

export function Clock$() {
  const $now = mountable(signal(Date.now()))
  let timer: ReturnType<typeof setInterval>

  onMounted($now, (mounted) => {
    if (mounted) {
      timer = setInterval(() => $now(Date.now()), 1000)
    } else {
      clearInterval(timer)
    }
  })

  return { $now }
}
`,
            errors: [
              {
                message: '`onMounted` is a low-level export of the kit, made for adapters, framework bindings and tests: in the code of an app it does by hand what the kit does for you. Use `onMount` and return the cleanup from its callback, or `onMountEffect`: they clean up by themselves, and `onMount` delays the unmount, so a quick remount does not restart the work. What has to happen at once as the signal comes into use or goes out of it takes `onStart` or `onStop`. If this module is an adapter of the app, turn the rule off for it.'
              }
            ]
          },
          {
            name: 'should report every low-level export of the store',
            code: `
import {
  onMounted,
  subscribe,
  subscribeAny,
  listen,
  observe,
  start,
  exec,
  readonly,
  getContext,
  external,
  stored
} from '@nano_kit/store'
`,
            errors: [
              error('onMounted'),
              error('subscribe'),
              error('subscribeAny'),
              error('listen'),
              error('observe'),
              error('start'),
              error('exec'),
              error('readonly'),
              error('getContext'),
              error('external'),
              error('stored')
            ]
          },
          {
            name: 'should report getContext used in the factory of a token too',
            code: `
import { getContext, inject, run } from '@nano_kit/store'

export function Poller$() {
  const context = getContext()

  setInterval(() => run(context, () => inject(Api$).poll()), 1000)

  return {}
}
`,
            errors: [error('getContext')]
          },
          {
            name: 'should report the cores and the store of nanoviews',
            code: `
import { observe } from 'agera'
import { getContext } from 'kida'
import { exec } from 'nanoviews/store'
`,
            errors: [error('observe'), error('getContext'), error('exec')]
          },
          {
            name: 'should report an alias where it is imported and a namespace import where its member is used',
            code: `
import { subscribe as on } from '@nano_kit/store'
import * as store from '@nano_kit/store'

const stop = on($count, value => console.log(value))
const unlisten = store.listen($count, value => console.log(value))
`,
            errors: [error('subscribe'), error('listen')]
          },
          {
            name: 'should report a module of the app that re-exports the kit',
            code: `
import { external } from '#app/kit'
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [error('external')]
          },
          {
            name: 'should report in a spec file too, where the presets turn the rule off',
            filename: 'clock.spec.ts',
            code: `
import { start } from '@nano_kit/store'

const stop = start($now)
`,
            errors: [error('start')]
          }
        ]
      })
    })
  })
})
