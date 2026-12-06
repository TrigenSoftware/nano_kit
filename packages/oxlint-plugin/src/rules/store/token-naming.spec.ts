import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './token-naming.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const UNNAMED = 'but it is not named like one, `Name$`: readers and the lint rules of the kit, like `nano_kit/store-no-token-call`, know a token by its name and miss a direct call or `new` that skips DI'

/**
 * Builds the error for a class that extends `Injectable$` without the name of a token.
 * @param name - The name of the class.
 * @param fix - The name the rule offers.
 * @returns The expected error.
 */
function classError(name: string, fix: string) {
  return {
    message: `\`${name}\` extends \`Injectable$\`, so it is a token, ${UNNAMED}. Name it \`${fix}\`.`
  }
}

/**
 * Builds the error for a token without its name that goes to DI.
 * @param name - The name of the token.
 * @param call - The function of DI it goes to.
 * @param fix - The name the rule offers.
 * @returns The expected error.
 */
function tokenError(name: string, call: string, fix: string) {
  return {
    message: `\`${name}\` goes to \`${call}()\` as a token, ${UNNAMED}. Name it \`${fix}\`.`
  }
}

/**
 * Builds the error for an alias of `provideAs` without the name of a token.
 * @param name - The name of the alias.
 * @param fix - The name the rule offers.
 * @returns The expected error.
 */
function aliasError(name: string, fix: string) {
  return {
    message: `\`${name}\` goes to \`provideAs()\` as an alias, which DI creates, so it is a token, ${UNNAMED}. Name it \`${fix}\`.`
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('token-naming', rule, {
        valid: [
          {
            name: 'should pass tokens named Name$ and a ready value for provide',
            code: `
import { Injectable$, provide, provideAs } from '@nano_kit/store'

export class PlaceService$ extends Injectable$ {
  /* ... */
}

/* An alias: DI creates it, so it is a token */
export class MockPlaceService$ extends PlaceService$ {
  /* ... */
}

/* A ready value for provide, built by hand: not a token */
export class FailingPlaceService extends PlaceService$ {
  constructor(readonly error: Error) {
    super()
  }
}

provideAs(PlaceService$, MockPlaceService$)
provide(PlaceService$, new FailingPlaceService(new Error('Offline')))
`
          },
          {
            name: 'should pass tokens with an underscore in the name',
            code: `
import { Injectable$, inject, provide } from '@nano_kit/store'

export class Api_Client$ extends Injectable$ {
  url = inject(API_URL$)
}

export function API_URL$() {
  return '/api'
}

provide(API_URL$, 'https://example.com/api')
`
          },
          {
            name: 'should pass an inline alias, a parameter of a helper and a loop variable, which have no token declaration to rename',
            code: `
import { inject, type Injectable, provide, provideAs, signal } from '@nano_kit/store'

export const stories = [provideAs(Intl$, () => ({ ...Intl$(), $loading: signal(true) }))]

export function injectOr<T>(token: Injectable<T>) {
  return inject(token)
}

export function provideMocks(tokens: Injectable<unknown>[]) {
  for (const token of tokens) {
    provide(token, mocks.get(token))
  }
}
`
          },
          {
            name: 'should pass a name declared out of sight, like in another script of a component',
            code: `
import { inject } from '@nano_kit/store'

const api = inject(Api)
`
          },
          {
            name: 'should pass a class that extends something else and an anonymous class',
            code: `
import { Injectable$ } from '@nano_kit/store'

export class Places extends Base {}
export class Gardens {}
export default class extends Injectable$ {}
`
          },
          {
            name: 'should pass inject of another library',
            code: `
import { inject } from '@angular/core'

const http = inject(HttpClient)
`
          }
        ],
        invalid: [
          {
            name: 'should report a class that extends Injectable$, and a token and an alias that go to provideAs',
            code: `
import { Injectable$, provideAs } from '@nano_kit/store'

export class PlaceService extends Injectable$ {
  /* ... */
}

/* DI creates an alias, but the name says it is a plain class */
export class MockPlaceService extends PlaceService {
  /* ... */
}

provideAs(PlaceService, MockPlaceService)
`,
            errors: [
              classError('PlaceService', 'PlaceService$'),
              tokenError('PlaceService', 'provideAs', 'PlaceService$'),
              aliasError('MockPlaceService', 'MockPlaceService$')
            ]
          },
          {
            name: 'should report tokens that go to every function of DI',
            code: `
import { inject, provide } from '@nano_kit/store'
import { injectHook, useInject } from '@nano_kit/react'
import { getInject } from '@nano_kit/svelte'
import { Api as ImportedApi } from './api'

function api() {
  return {}
}

const settings = () => ({ theme: 'dark' })

export const fromInject = () => inject(api)
export const fromHook = () => useInject(ImportedApi)
export const useSettings = injectHook(settings)
export const fromSvelte = () => getInject(api$)
export const provided = [provide(settings, { theme: 'light' })]

var api$ = api
`,
            errors: [
              tokenError('api', 'inject', 'Api$'),
              tokenError('ImportedApi', 'useInject', 'ImportedApi$'),
              tokenError('settings', 'injectHook', 'Settings$'),
              tokenError('api$', 'getInject', 'Api$'),
              tokenError('settings', 'provide', 'Settings$')
            ]
          },
          {
            name: 'should report a class expression, through a namespace import and under an alias',
            code: `
import * as kit from '@nano_kit/store'
import { Injectable$ as Injectable } from 'kida'

export const Weather = class extends kit.Injectable$ {}
export class Places extends Injectable {}
`,
            errors: [classError('Weather', 'Weather$'), classError('Places', 'Places$')]
          },
          {
            name: 'should report a token from a module of the app that re-exports the kit',
            code: `
import { Injectable$, inject } from '#app/kit'

export class Garden extends Injectable$ {}

export const garden = () => inject(Garden)
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [classError('Garden', 'Garden$'), tokenError('Garden', 'inject', 'Garden$')]
          }
        ]
      })
    })
  })
})
