import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import { startsWith } from '../../../test/messages.ts'
import rule from './pure-computed.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const writes = (signal: string, computed = 'computed()') => startsWith(`\`${signal}(…)\` writes a signal in the callback of \`${computed}\``)
const creates = (call: string, computed = 'computed()') => startsWith(`\`${call}\` in the callback of \`${computed}\` makes a new one on every recompute`)

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('pure-computed', rule, {
        valid: [
          {
            name: 'should pass a computed that only reads, with the writes in an action',
            code: `
import { action, computed, signal } from '@nano_kit/store'

export function Search$() {
  const $query = signal('')
  const $searches = signal(0)
  const $results = computed(() => find($query()))
  const search = action((query: string) => {
    $query(query)
    $searches(count => count + 1)
  })

  return { $searches, $results, search }
}
`
          },
          {
            name: 'should pass a read of a form created once, next to the fields',
            code: `
import { computed } from '@nano_kit/store'
import { field, valid } from '@nano_kit/form'

export function Signup$() {
  const fields = {
    email: field('')
  }
  const $valid = valid(fields)
  const $canSubmit = computed(() => $valid() && !$sending())

  return { fields, $canSubmit }
}
`
          },
          {
            name: 'should pass a write of a signal whose kind the file does not show',
            code: `
import { computed, inject } from '@nano_kit/store'
import { $shared } from './shared'

export function Search$() {
  const { $searches } = inject(Stats$)
  const $results = computed(() => {
    $searches(count => count + 1)
    $shared(true)

    return find()
  })

  return { $results }
}

export function track($count: WritableSignal<number>) {
  return computed(() => $count(1))
}
`
          },
          {
            name: 'should pass a signal of the same name in another scope, which is not writable',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Counter$() {
  const $count = signal(0)

  return { $count }
}

export function Search$() {
  const { $count } = inject(Counter$)
  const $results = computed(() => {
    $count(1)

    return find()
  })

  return { $results }
}
`
          },
          {
            name: 'should pass writes in callbacks that run after the computation',
            code: `
import { computed, signal } from '@nano_kit/store'

export function User$() {
  const $user = signal<User | null>(null)
  const $loading = signal(false)
  const $id = computed(() => {
    load().then(user => $user(user))
    setTimeout(() => $loading(false))

    return $route().id
  })

  return { $user, $id }
}
`
          },
          {
            name: 'should pass a function the callback only creates, like a handler in the computed value',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Items$() {
  const $selected = signal<string | null>(null)
  const $items = computed(() => $list().map(item => ({
    ...item,
    onSelect: () => $selected(item.id)
  })))

  return { $selected, $items }
}
`
          },
          {
            name: 'should pass the hydratable setting of the query package, which makes no node',
            code: `
import { computed } from '@nano_kit/store'
import { hydratable } from '@nano_kit/query'

export function Settings$() {
  return computed(() => $ssr() ? [hydratable()] : [])
}
`
          },
          {
            name: 'should pass computed of another library',
            code: `
import { computed, atom } from 'nanostores'
import { signal } from '@nano_kit/store'

const $count = signal(0)
const $double = computed(() => {
  $count(1)

  return atom(0)
})
`
          }
        ],
        invalid: [
          {
            name: 'should report a write of a signal in the callback of computed',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Search$() {
  const $query = signal('')
  const $searches = signal(0)
  const $results = computed(() => {
    /* A write on every recompute */
    $searches(count => count + 1)

    return find($query())
  })

  return { $query, $searches, $results }
}
`,
            errors: [writes('$searches')]
          },
          {
            name: 'should report writes of signals of every writable factory, also marked mountable or hydratable',
            code: `
import { computed, hydratable, mountable, signal } from '@nano_kit/store'
import { field } from '@nano_kit/form'
import { localStored } from '@nano_kit/platform-web'

export function Search$() {
  const $query = signal('')
  const $page = mountable(signal(1))
  const $sort = hydratable('search.sort', signal('date'))
  const $filter = field('')
  const $recent = localStored('search.recent', '')
  const $results = computed(() => {
    $query('')
    $page(1)
    $sort('date')
    $filter('')
    $recent('')

    return []
  })

  return { $results }
}
`,
            errors: [
              writes('$query'),
              writes('$page'),
              writes('$sort'),
              writes('$filter'),
              writes('$recent')
            ]
          },
          {
            name: 'should report a write in a function that runs during the computation',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Cart$() {
  const $count = signal(0)
  const $items = computed(() => $list().filter((item) => {
    $count(count => count + 1)

    return item.visible
  }))

  return { $items }
}
`,
            errors: [writes('$count')]
          },
          {
            name: 'should report signals, computeds and effects created in the callback',
            code: `
import { computed, effect, effectScope, hydratable, mountable, onMount, signal } from '@nano_kit/store'
import { effect$ } from 'nanoviews'

export function Search$() {
  const $results = computed(() => {
    const $page = signal(1)
    const $total = computed(() => $page() * 10)

    effect(() => console.log($page()))
    effect$(() => console.log($page()))
    effectScope(() => {})
    onMount($query, () => {})
    hydratable('search.page', $page)

    return mountable($total)
  })

  return { $results }
}
`,
            errors: [
              creates('signal()'),
              creates('computed()'),
              creates('effect()'),
              creates('effect$()'),
              creates('effectScope()'),
              creates('onMount()'),
              creates('hydratable()'),
              creates('mountable()')
            ]
          },
          {
            name: 'should report a read of a form created in the callback',
            code: `
import { computed } from '@nano_kit/store'
import { valid } from '@nano_kit/form'

export function Signup$() {
  const $canSubmit = computed(() => valid(fields)() && !$sending())

  return { $canSubmit }
}
`,
            errors: [
              {
                message: /^`valid\(\)` in the callback of `computed\(\)` makes a new read of the form on every recompute\. .* `const \$valid = valid\(fields\)`/
              }
            ]
          },
          {
            name: 'should report the kit under an alias and through a namespace',
            code: `
import { computed as derived, signal as state } from '@nano_kit/store'
import * as kit from '@nano_kit/store'

export function Search$() {
  const $searches = state(0)
  const $count = kit.signal(0)
  const $results = derived(() => {
    $searches(1)

    return kit.signal(0)
  })
  const $total = kit.computed(() => {
    $count(1)

    return 0
  })

  return { $results, $total }
}
`,
            errors: [
              writes('$searches', 'derived()'),
              creates('kit.signal()', 'derived()'),
              writes('$count', 'kit.computed()')
            ]
          },
          {
            name: 'should report the kit from a module of the app that re-exports it',
            code: `
import { computed, signal, valid } from '#app/kit'

export function Search$() {
  const $searches = signal(0)
  const $results = computed(() => {
    $searches(1)

    return valid(fields)()
  })

  return { $results }
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [
              writes('$searches'),
              startsWith('`valid()` in the callback of `computed()` makes a new read of the form')
            ]
          }
        ]
      })
    })
  })
})
