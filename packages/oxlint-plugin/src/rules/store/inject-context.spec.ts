import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import { startsWith } from '../../../test/messages.ts'
import rule from './inject-context.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const inCallback = (call: string) => startsWith(`\`inject()\` in the callback of \`${call}\``)
const inHandler = (handler: string) => startsWith(`\`inject()\` in the handler \`${handler}\``)
const afterAwait = startsWith('`inject()` after `await`')
const atTopLevel = startsWith('`inject()` at the top level of a module')
const inHook = (hook: string) => startsWith(`\`inject()\` in the hook \`${hook}\`: React and Preact call it while they render`)

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('inject-context', rule, {
        valid: [
          {
            name: 'should pass dependencies injected at the start of the factory',
            code: `
import { action, computed, inject, signal } from '@nano_kit/store'

export function Cart$() {
  const prices = inject(Prices$)
  const api = inject(Api$)
  const $items = signal<Item[]>([])
  const $total = computed(() => sum($items(), prices))
  const checkout = action(async () => {
    await validate($items())

    return api.checkout($items())
  })

  return { $items, $total, checkout }
}
`
          },
          {
            name: 'should pass inject with the context as the second argument anywhere',
            code: `
import { computed, inject } from '@nano_kit/store'

const api = inject(Api$, context)
const $user = computed(() => inject(User$, context).$user())
`
          },
          {
            name: 'should pass inject before the first await and inside the awaited expression',
            code: `
import { inject } from '@nano_kit/store'

export async function Session$() {
  const api = inject(Api$)
  const user = await inject(Auth$).user()

  await api.ready()

  return { api, user }
}
`
          },
          {
            name: 'should pass the render of component$ and the hooks it calls',
            code: `
import { inject } from 'nanoviews/store'
import { component$, div } from 'nanoviews'

export function useSyncHead() {
  return inject(Head$)
}

export const useSyncTitle = () => inject(Title$)

export const Page = component$(() => {
  const api = inject(Api$)
  const useUser = () => inject(User$)

  useSyncHead()
  useSyncTitle()

  return div()(api.title, useUser().name)
})
`
          },
          {
            name: 'should pass a lazy accessor passed to a function of a library',
            code: `
import { inject } from '@nano_kit/store'

const preload = createPreloadHook(() => inject(Pages$))

export function Router$() {
  return createRouter(() => inject(Routes$))
}
`
          },
          {
            name: 'should pass the callback of run(), which runs in the given context',
            code: `
import { inject, run } from 'kida'

export function load(context: InjectionContext) {
  return run(context, () => inject(Api$).load())
}
`
          },
          {
            name: 'should pass inject in the callback of an array method, which runs in the context of the function around it',
            code: `
import { inject, run } from 'kida'

export function Team$() {
  const users = ids.map(id => inject(Users$).get(id))

  return { users }
}

export function load(context: InjectionContext, ids: string[]) {
  return run(context, () => ids.map(id => inject(Users$).get(id)))
}
`
          },
          {
            name: 'should pass a function named use… outside a module of React or Preact',
            code: `
import { inject } from '@nano_kit/store'

export function useCart() {
  return inject(Cart$)
}
`
          },
          {
            name: 'should pass the fields and the constructor of a class, which DI constructs in the context',
            code: `
import { Injectable$, inject } from '@nano_kit/store'

export class Session$ extends Injectable$ {
  api = inject(Api$)
  readonly cache: Cache

  constructor() {
    super()
    this.cache = inject(Cache$)
  }
}

class Helper {
  log = inject(Log$)
}
`
          },
          {
            name: 'should pass a function in PascalCase outside JSX files, which is no component',
            code: `
import { inject } from '@nano_kit/store'

export function Profile() {
  return inject(User$)
}
`
          },
          {
            name: 'should pass inject that is not the kit\'s',
            code: `
import { computed } from '@nano_kit/store'
import { inject } from 'other-di'

export function Cart$() {
  const $total = computed(() => inject(Prices$).total)

  return { $total }
}
`
          },
          {
            name: 'should leave alone the kit from nanoviews itself, where only effect$ is known',
            code: `
import { computed, inject } from 'nanoviews'

export function Cart$() {
  const $total = computed(() => inject(Prices$).total)

  return { $total }
}
`
          }
        ],
        invalid: [
          {
            name: 'should report inject in the callback of computed and after await',
            code: `
import { action, computed, inject, signal } from '@nano_kit/store'

export function Cart$() {
  const $items = signal<Item[]>([])
  /* Runs on read, long after the factory has returned */
  const $total = computed(() => sum($items(), inject(Prices$)))
  const checkout = action(async () => {
    await validate($items())

    /* The context is gone after the await */
    const api = inject(Api$)

    return api.checkout($items())
  })

  return { $items, $total, checkout }
}
`,
            errors: [inCallback('computed()'), afterAwait]
          },
          {
            name: 'should report inject in the callbacks of the kit functions that call them later',
            code: `
import {
  action,
  computed,
  deferEffect,
  effect,
  inject,
  listen,
  mountable,
  observe,
  onMount,
  onMountEffect,
  onMountEffectScope,
  resolved,
  selector,
  signal,
  subscribe
} from 'kida'

export function Feed$() {
  const $id = mountable(signal(0))
  const $title = computed(() => inject(Titles$).get($id()))
  const [$feed] = resolved(() => inject(Api$).feed($id()))
  const $isActive = selector($id, (key, id) => inject(Rules$).active(key, id))
  const load = action(() => inject(Api$).load($id()))

  effect(() => inject(Log$).info($id()))
  deferEffect(() => inject(Log$).info($id()))
  onMount($id, () => inject(Log$).info('mount'))
  onMountEffect($id, () => inject(Log$).info($id()))
  onMountEffectScope($id, () => inject(Log$).info('scope'))
  subscribe($id, () => inject(Log$).info('subscribe'))
  listen($id, () => inject(Log$).info('listen'))
  observe($id, () => inject(Log$).info('observe'))

  return { $title, $feed, $isActive, load }
}
`,
            errors: [
              inCallback('computed()'),
              inCallback('resolved()'),
              inCallback('selector()'),
              inCallback('action()'),
              inCallback('effect()'),
              inCallback('deferEffect()'),
              inCallback('onMount()'),
              inCallback('onMountEffect()'),
              inCallback('onMountEffectScope()'),
              inCallback('subscribe()'),
              inCallback('listen()'),
              inCallback('observe()')
            ]
          },
          {
            name: 'should report inject in the callback of effect$ of nanoviews, which is the kit\'s deferEffect',
            code: `
import { inject } from 'nanoviews/store'
import { component$, effect$ } from 'nanoviews'

export const Clock = component$(() => {
  effect$(() => {
    inject(Clock$).start()
  })

  return null
})
`,
            errors: [inCallback('effect$()')]
          },
          {
            name: 'should report inject in the callbacks of timers, promises and event targets',
            code: `
import { inject } from '@nano_kit/store'

export function Clock$() {
  setTimeout(() => inject(Log$).info('timeout'))
  setInterval(() => inject(Log$).info('interval'))
  queueMicrotask(() => inject(Log$).info('microtask'))
  requestAnimationFrame(() => inject(Log$).info('frame'))
  window.setTimeout(() => inject(Log$).info('timeout'))
  load().then(() => inject(Log$).info('then'))
  load().catch(() => inject(Log$).info('catch'))
  load().finally(() => inject(Log$).info('finally'))
  window.addEventListener('resize', () => inject(Log$).info('resize'))

  return {}
}
`,
            errors: [
              inCallback('setTimeout()'),
              inCallback('setInterval()'),
              inCallback('queueMicrotask()'),
              inCallback('requestAnimationFrame()'),
              inCallback('window.setTimeout()'),
              inCallback('.then()'),
              inCallback('.catch()'),
              inCallback('.finally()'),
              inCallback('window.addEventListener()')
            ]
          },
          {
            name: 'should report inject in on* handlers among the attributes of an element',
            code: `
import { inject } from 'nanoviews/store'
import { button, component$ } from 'nanoviews'

export const AddToCart = component$(() => button({
  onClick: () => inject(Cart$).add(),
  onFocus() {
    inject(Cart$).preview()
  }
})('Add'))
`,
            errors: [inHandler('onClick'), inHandler('onFocus')]
          },
          {
            name: 'should report inject in a React component and in its JSX handler',
            filename: 'x.tsx',
            code: `
import { inject } from '@nano_kit/store'

export function Profile() {
  const user = inject(User$)

  return <button onClick={() => inject(Cart$).add()}>{user.name}</button>
}

export const Avatar = () => <img src={inject(User$).avatar} />
`,
            errors: [
              startsWith('`inject()` in the component `Profile`'),
              {
                message: /^`inject\(\)` in the handler `onClick`: .* `useInject\(\)` at the start of the component/
              },
              startsWith('`inject()` in the component `Avatar`')
            ]
          },
          {
            name: 'should report inject in the callback of an array method inside a callback that runs later, after await or at the top level',
            code: `
import { computed, inject, signal } from '@nano_kit/store'

export function Team$() {
  const $ids = signal<string[]>([])
  const $members = computed(() => $ids().map(id => inject(Users$).get(id)))

  return { $members }
}

export async function Roles$() {
  await ready()

  return ids.flatMap(id => [inject(Roles$).get(id)])
}

export const admins = ids.filter(id => inject(Users$).isAdmin(id))
`,
            errors: [inCallback('computed()'), afterAwait, atTopLevel]
          },
          {
            name: 'should report inject in a hook at the top level of a module of React or Preact',
            code: `
import { useSignal } from '@nano_kit/react'
import { inject } from '@nano_kit/store'

export function useCart() {
  const cart = inject(Cart$)

  return useSignal(cart.$items)
}

export const useUser = () => inject(User$)
`,
            errors: [inHook('useCart'), inHook('useUser')]
          },
          {
            name: 'should report inject in a hook in a JSX file',
            filename: 'x.tsx',
            code: `
import { inject } from '@nano_kit/store'

export function useCart() {
  return inject(Cart$)
}
`,
            errors: [inHook('useCart')]
          },
          {
            name: 'should report inject at the top level of a module, a static field included',
            code: `
import { Injectable$, inject } from '@nano_kit/store'

const api = inject(Api$)

export class Cache$ extends Injectable$ {
  static log = inject(Log$)
}
`,
            errors: [atTopLevel, atTopLevel]
          },
          {
            name: 'should report inject in named functions nested in a factory, unless named with $',
            code: `
import { inject } from '@nano_kit/store'

export function Cart$() {
  function load() {
    return inject(Prices$).load()
  }

  const refresh = () => inject(Prices$).refresh()
  const sync$ = () => inject(Prices$).sync()

  sync$()

  return { load, refresh }
}
`,
            errors: [
              {
                message: /^`inject\(\)` in `load`, a function nested in a factory or a render: .* and use it in `load`\.$/
              },
              startsWith('`inject()` in `refresh`, a function nested in a factory or a render')
            ]
          },
          {
            name: 'should report inject in a hook nested in a component of React',
            filename: 'x.tsx',
            code: `
import { inject } from '@nano_kit/store'

export function Profile() {
  const useUser = () => inject(User$)

  return <b>{useUser().name}</b>
}
`,
            errors: [startsWith('`inject()` in `useUser`, a function nested in a factory or a render')]
          },
          {
            name: 'should report inject at the top level of a Svelte script with getInject as the fix',
            filename: 'x.svelte',
            code: `
import { inject } from '@nano_kit/store'

const { $user: user } = inject(User$)
`,
            errors: [
              {
                message: /^`inject\(\)` at the top level of a Svelte script: .* `getInject\(\)` from `@nano_kit\/svelte`/
              }
            ]
          },
          {
            name: 'should report the kit under an alias and through a namespace',
            code: `
import { computed as derived, inject as get } from '@nano_kit/store'
import * as kit from '@nano_kit/store'

export function Cart$() {
  const $total = derived(() => get(Prices$).total)
  const $count = kit.computed(() => kit.inject(Items$).count)

  return { $total, $count }
}
`,
            errors: [inCallback('derived()'), inCallback('kit.computed()')]
          },
          {
            name: 'should report the kit from a module of the app that re-exports it',
            code: `
import { computed, inject } from '#app/kit'

export function Cart$() {
  const $total = computed(() => inject(Prices$).total)

  return { $total }
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [inCallback('computed()')]
          }
        ]
      })
    })
  })
})
