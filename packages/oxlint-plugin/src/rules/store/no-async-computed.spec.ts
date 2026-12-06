import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-async-computed.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const isAsync = {
  message: /^The callback of `[\w.]+\(\)` is `async`: .* Use `resolved\(\)` for an async value/
}
const returnsPromise = {
  message: /^The callback of `[\w.]+\(\)` returns a promise: .* Use `resolved\(\)` for an async value/
}
const intoResolved = {
  message: /^A `computed\(\)` over a promise passed to `resolved\(\)` is an extra node: .* Pass the callback itself to `resolved\(\)`\.$/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('no-async-computed', rule, {
        valid: [
          {
            name: 'should pass resolved for the async values and computed for the sync ones',
            code: `
import { computed, resolved, signal } from '@nano_kit/store'

export function Search$() {
  const $query = signal('')
  const $page = signal(1)
  const [$found] = resolved(() => api.search($query()))
  const $results = computed(() => paginate($found() ?? [], $page()))
  const [$names] = resolved(() => api.suggest($query()).then(toNames))

  return { $query, $page, $results, $names }
}
`
          },
          {
            name: 'should pass a promise it cannot see without types, as of a call of a service',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Search$() {
  const $query = signal('')
  const $results = computed(() => api.search($query()))

  return { $results }
}
`
          },
          {
            name: 'should pass a promise returned by a nested function',
            code: `
import { computed, signal } from '@nano_kit/store'

export function User$() {
  const $id = signal(1)
  const $loader = computed(() => {
    const id = $id()

    return {
      load: () => fetch(\`/users/\${id}\`).then(toJson)
    }
  })

  return { $loader }
}
`
          },
          {
            name: 'should pass an async callback of resolved, which resolved-reads-before-await checks',
            code: `
import { resolved, signal } from '@nano_kit/store'

export function User$() {
  const $id = signal(1)
  const [$user] = resolved(async () => {
    const response = await fetch(\`/users/\${$id()}\`)

    return response.json()
  })

  return { $user }
}
`
          },
          {
            name: 'should pass computed of another library',
            code: `
import { computed } from 'vue'

const user = computed(async () => (await fetch('/user')).json())
`
          }
        ],
        invalid: [
          {
            name: 'should report an async callback and a callback that returns a chain of a promise',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Search$() {
  const $query = signal('')
  const $page = signal(1)
  /* Caches a promise, and $page read after the await is no dependency */
  const $results = computed(async () => {
    const found = await api.search($query())

    return paginate(found, $page())
  })
  /* A promise too, only without async */
  const $names = computed(() => api.suggest($query()).then(toNames))

  return { $query, $page, $results, $names }
}
`,
            errors: [isAsync, returnsPromise]
          },
          {
            name: 'should report every visible promise: new Promise, a method of Promise, fetch and a chain',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Data$() {
  const $id = signal(1)
  const $delay = computed(() => new Promise(resolve => setTimeout(resolve, $id())))
  const $all = computed(() => {
    if ($id() > 0) {
      return Promise.all([load($id())])
    }

    return Promise.resolve([])
  })
  const $user = computed(() => fetch(\`/users/\${$id()}\`))
  const $done = computed(() => load($id()).finally(stop))

  return { $delay, $all, $user, $done }
}
`,
            errors: [returnsPromise, returnsPromise, returnsPromise, returnsPromise]
          },
          {
            name: 'should report a promise behind a type assertion or optional chaining and in a branch of a condition',
            code: `
import { computed, signal } from '@nano_kit/store'

export function User$() {
  const $id = signal(1)
  const $response = computed(() => fetch(\`/users/\${$id()}\`) as Promise<Response>)
  const $profile = computed(() => $session()?.load($id()).then(toJson))
  const $cached = computed(() => cache.get($id()) ?? fetch(\`/users/\${$id()}\`))
  const $guest = computed(() => $id() ? fetch(\`/users/\${$id()}\`) : null)

  return { $response, $profile, $cached, $guest }
}
`,
            errors: [returnsPromise, returnsPromise, returnsPromise, returnsPromise]
          },
          {
            name: 'should report a computed over a promise that goes to resolved, with the hint to pass the callback itself',
            code: `
import { computed, resolved, signal } from '@nano_kit/store'

export function User$() {
  const $id = signal(1)
  const $request = computed(() => fetch(\`/users/\${$id()}\`))
  const [$user] = resolved($request)
  const [$posts] = resolved(computed(async () => (await fetch(\`/users/\${$id()}/posts\`)).json()))

  return { $user, $posts }
}
`,
            errors: [intoResolved, intoResolved]
          },
          {
            name: 'should report the kit under an alias and through a namespace',
            code: `
import { computed as derived } from '@nano_kit/store'
import * as kit from '@nano_kit/store'

export function User$() {
  const $user = derived(async () => api.user())
  const $request = kit.computed(() => fetch('/user'))
  const [$data] = kit.resolved($request)

  return { $user, $data }
}
`,
            errors: [
              isAsync,
              {
                message: /^A `kit\.computed\(\)` over a promise passed to `resolved\(\)`/
              }
            ]
          },
          {
            name: 'should report the kit from a module of the app that re-exports it',
            code: `
import { computed } from '#app/kit'

export function User$() {
  const $user = computed(async () => api.user())

  return { $user }
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [isAsync]
          }
        ]
      })
    })
  })
})
