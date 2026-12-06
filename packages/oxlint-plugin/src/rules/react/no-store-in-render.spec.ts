import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-store-in-render.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const STATE = 'creates a new store on every render, which starts over each time.'
const DERIVED = 'creates a new store and a new subscription on every render.'
const EFFECT = 'starts a new effect on every render, and none of them is ever stopped.'
const READ = 'reads the signal without subscribing to it'
const KEYED_READ = 'reads the selector by key without subscribing to it'
const GET_READ = 'reads a signal without subscribing to it'
const WRITE = 'writes the signal during render'

/**
 * Makes the expected error of a call in the body of a component or a hook.
 * @param call - The call as the message shows it.
 * @param owner - The component or the hook as the message names it.
 * @param problem - What the message says the call does.
 * @returns The expected error.
 */
function error(call: string, owner: string, problem: string) {
  const start = `\`${call}\` in the body of ${owner} ${problem}`

  return {
    message: new RegExp(`^${start.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')}`)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('react', () => {
      ruleTester.run('no-store-in-render', rule, {
        valid: [
          {
            name: 'should pass a component that reads a computed of its store with useSignal',
            filename: 'x.tsx',
            code: `
import { useInject, useSignal } from '@nano_kit/react'

export function CartBadge() {
  /* $count is a computed of the Cart$ store */
  const { $count } = useInject(Cart$)
  const count = useSignal($count)

  return <span>{count}</span>
}
`
          },
          {
            name: 'should pass calls in nested functions: handlers, accessors, effects and initializers',
            filename: 'x.tsx',
            code: `
import { useEffect, useMemo, useState } from 'react'
import { computed, signal } from '@nano_kit/store'
import { useInject, useSignal } from '@nano_kit/react'

export function Row({ id }: { id: number }) {
  const { $prices, $opened } = useInject(Cart$)
  const price = useSignal(() => $prices()[id])
  const $title = useMemo(() => computed(() => \`Row \${id}\`), [id])
  const [$hovered] = useState(() => signal(false))
  const open = () => $opened(true)

  useEffect(() => {
    console.log($prices())
  }, [])

  return <li onClick={open} onMouseEnter={() => $hovered(true)}>{price}{useSignal($title)}</li>
}
`
          },
          {
            name: 'should pass a token factory, which a $ at the end tells from a component',
            filename: 'x.tsx',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Cart$() {
  const $items = signal<string[]>([])
  const $count = computed(() => $items().length)

  return { $items, $count }
}
`
          },
          {
            name: 'should pass an async component, which renders on the server',
            filename: 'x.tsx',
            code: `
import { inject } from '@nano_kit/store'

export default async function Page() {
  await Promise.resolve()

  const { $user } = inject(User$)

  return <p>{$user()?.name}</p>
}
`
          },
          {
            name: 'should pass a component of a module that imports a server export and is not marked use client',
            filename: 'x.tsx',
            code: `
import { getDehydrationContext } from '@nano_kit/react'

export function Profile() {
  const { $user } = getDehydrationContext().get(User$)

  return <p>{$user()?.name}</p>
}
`
          },
          {
            name: 'should pass the server exports of the Next router and an alias of a server export',
            filename: 'x.tsx',
            code: `
import { getServerContext as serverContext } from '@nano_kit/react'
import { NextNavigation } from '@nano_kit/next-router'

export function Profile() {
  const { $user } = serverContext().get(User$)

  return <NextNavigation><p>{$user()?.name}</p></NextNavigation>
}
`
          },
          {
            name: 'should pass a server export imported from a module of the app that re-exports the kit',
            filename: 'x.tsx',
            code: `
import { dehydrate, getDehydrationContext } from '#app/kit'

export function Profile() {
  const { $user } = getDehydrationContext().get(User$)

  return <p>{$user()?.name}</p>
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            }
          },
          {
            name: 'should pass a function named use… in a module that is not of React or Preact',
            code: `
import { computed, signal } from '@nano_kit/store'

export function useCounter() {
  const $count = signal(0)

  return computed(() => $count() * 2)
}
`
          },
          {
            name: 'should pass a function in PascalCase outside a JSX file, as a component of nanoviews',
            code: `
import { signal } from '@nano_kit/store'
import { component$, div } from 'nanoviews'

export const Counter = component$(() => {
  const $count = signal(0)

  return div()($count)
})

export function Toggle() {
  const $on = signal(false)

  return $on()
}
`
          },
          {
            name: 'should pass a component of Svelte, whose script runs once',
            filename: 'Counter.svelte',
            code: `
import { computed, signal } from '@nano_kit/store'

const $count = signal(0)
const $double = computed(() => $count() * 2)

function useCount() {
  return $count()
}
`
          },
          {
            name: 'should pass a component declared inside another function',
            filename: 'x.tsx',
            code: `
import { signal } from '@nano_kit/store'

describe('Badge', () => {
  it('renders', () => {
    function Badge() {
      const $count = signal(0)

      return <span>{$count()}</span>
    }

    render(<Badge />)
  })
})
`
          },
          {
            name: 'should pass functions of the same names from outside the kit and calls that are not of signals',
            filename: 'x.tsx',
            code: `
import { atom, computed } from 'nanostores'
import { get } from '@nano_kit/store'

export function Badge() {
  const $count = computed($items, items => items.length)
  const count = $count.get()
  const title = get($title)
  const $el = $('.badge')

  return <span>{count}{title}</span>
}
`
          },
          {
            name: 'should pass previous and hydratable of the query, which make nothing',
            filename: 'x.tsx',
            code: `
import { hydratable, previous } from '@nano_kit/query'

export function Feed({ ctx }) {
  const settings = [hydratable()]
  const request = previous(ctx)

  return <ul />
}
`
          }
        ],
        invalid: [
          {
            name: 'should report creations, a read and a write in the body of a component',
            filename: 'x.tsx',
            code: `
import { computed, signal } from '@nano_kit/store'
import { useInject } from '@nano_kit/react'

export function CartBadge() {
  const { $items, $opened } = useInject(Cart$)
  /* A new store on every render */
  const $count = computed(() => $items().length)
  const $hovered = signal(false)
  /* A read that subscribes nothing: the badge never updates */
  const count = $items().length

  /* A write during render */
  $opened(false)

  return <span>{count}</span>
}
`,
            errors: [
              {
                ...error('computed()', 'the component `CartBadge`', DERIVED),
                line: 8
              },
              {
                ...error('signal()', 'the component `CartBadge`', STATE),
                line: 9
              },
              {
                ...error('$items()', 'the component `CartBadge`', READ),
                line: 11
              },
              {
                ...error('$opened(…)', 'the component `CartBadge`', WRITE),
                line: 14
              }
            ]
          },
          {
            name: 'should name the fix of a read with the signal as written',
            filename: 'x.tsx',
            code: `
export function CartBadge() {
  const cart = useInject(Cart$)

  return <span>{cart.$items().length}</span>
}
`,
            errors: [
              {
                message: '`cart.$items()` in the body of the component `CartBadge` reads the signal without subscribing to it, so the value on screen does not update. Read it with `useSignal(cart.$items)`.'
              }
            ]
          },
          {
            name: 'should report a read by key of a selector and of $get, and other creations, in a component wrapped in memo',
            filename: 'x.tsx',
            code: `
import { memo } from 'react'
import { $get, computed, effect, selector, signal } from '@nano_kit/store'

const $selected = signal(0)
const $isSelected = selector($selected)

export const Row = memo(({ id }: { id: number }) => {
  const selected = $isSelected(id)
  const $label = computed(() => \`#\${id}\`)

  effect(() => console.log($selected()))

  return <li>{selected}{$get($selected)}</li>
})
`,
            errors: [
              error('$isSelected(…)', 'the component `Row`', KEYED_READ),
              error('computed()', 'the component `Row`', DERIVED),
              error('effect()', 'the component `Row`', EFFECT),
              error('$get(…)', 'the component `Row`', GET_READ)
            ]
          },
          {
            name: 'should name a selector from another module as a write, with a hint for a selector',
            filename: 'x.tsx',
            code: `
export function Row({ id }: { id: number }) {
  const { $isSelected } = useInject(Rows$)

  return <li>{String($isSelected(id))}</li>
}
`,
            errors: [
              {
                message: '`$isSelected(…)` in the body of the component `Row` writes the signal during render, which causes another render or a loop. Write it in an event handler or in an action of a store. If `$isSelected` is a selector, the call reads it by key without subscribing: read it with `useSignal(() => $isSelected(…))`.'
              }
            ]
          },
          {
            name: 'should report an arrow component and one wrapped in forwardRef in a JSX file',
            filename: 'x.jsx',
            code: `
import { forwardRef } from 'react'
import { onMount, signal } from '@nano_kit/store'

export const Badge = () => {
  onMount($count, () => {})

  return <span />
}

export const Input = forwardRef((props, ref) => {
  const $value = signal('')

  return <input ref={ref} />
})
`,
            errors: [
              error('onMount()', 'the component `Badge`', EFFECT),
              error('signal()', 'the component `Input`', STATE)
            ]
          },
          {
            name: 'should report a hook in a module of React',
            code: `
import { signal } from '@nano_kit/store'
import { useSignal } from '@nano_kit/react'

export function useDraft() {
  /* A new signal on every render of the caller */
  const $draft = signal('')
  /* A read past the hook */
  const length = $draft().length

  return [useSignal($draft), length] as const
}
`,
            errors: [
              error('signal()', 'the hook `useDraft`', STATE),
              error('$draft()', 'the hook `useDraft`', READ)
            ]
          },
          {
            name: 'should report a hook in a module of Preact, a selector and the reads of a form',
            code: `
import { useState } from 'preact/hooks'
import { selector } from '@nano_kit/store'
import { errors, values } from '@nano_kit/form'

export const useSignIn = (form) => {
  const $values = values(form)
  const $errors = errors(form)
  const $isFocused = selector($focused)

  return useState(0)
}
`,
            errors: [
              error('values()', 'the hook `useSignIn`', DERIVED),
              error('errors()', 'the hook `useSignIn`', DERIVED),
              error('selector()', 'the hook `useSignIn`', DERIVED)
            ]
          },
          {
            name: 'should report the timer, previous and hydratable of the store, the signals of the browser and the other effects',
            filename: 'x.tsx',
            code: `
import { deferEffect, hydratable, interval, previous, subscribeAny } from '@nano_kit/store'
import { broadcasted, mediaQuery, permission } from '@nano_kit/platform-web'

export function Clock({ $theme }) {
  const $tick = interval(1000)
  const $previousTick = previous($tick)
  const $hydratedTheme = hydratable('theme', $theme)
  const $wide = mediaQuery('(min-width: 600px)')
  const $tab = broadcasted('tab')
  const $camera = permission('camera')

  subscribeAny($tick, () => {})
  deferEffect(() => {})

  return <time />
}
`,
            errors: [
              error('interval()', 'the component `Clock`', STATE),
              error('previous()', 'the component `Clock`', STATE),
              error('hydratable()', 'the component `Clock`', STATE),
              error('mediaQuery()', 'the component `Clock`', STATE),
              error('broadcasted()', 'the component `Clock`', STATE),
              error('permission()', 'the component `Clock`', STATE),
              error('subscribeAny()', 'the component `Clock`', EFFECT),
              error('deferEffect()', 'the component `Clock`', EFFECT)
            ]
          },
          {
            name: 'should report a component of a module marked use client that imports a server export',
            filename: 'x.tsx',
            code: `
'use client'

import { getDehydrationContext } from '@nano_kit/react'

export function Profile() {
  const { $user } = getDehydrationContext().get(User$)

  return <p>{$user()?.name}</p>
}
`,
            errors: [error('$user()', 'the component `Profile`', READ)]
          },
          {
            name: 'should report the kit under an alias and through a namespace',
            filename: 'x.tsx',
            code: `
import { signal as createSignal, $get as read } from '@nano_kit/store'
import * as store from '@nano_kit/store'

export function Badge() {
  const $count = createSignal(0)
  const $double = store.computed(() => $count() * 2)
  const count = read($count)

  store.subscribe($count, () => {})

  return <span>{count}</span>
}
`,
            errors: [
              error('createSignal()', 'the component `Badge`', STATE),
              error('store.computed()', 'the component `Badge`', DERIVED),
              error('read(…)', 'the component `Badge`', GET_READ),
              error('store.subscribe()', 'the component `Badge`', EFFECT)
            ]
          },
          {
            name: 'should report the kit from a module of the app that re-exports it',
            filename: 'x.tsx',
            code: `
import { signal } from '#app/kit'

export function Badge() {
  const $count = signal(0)

  return <span />
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [error('signal()', 'the component `Badge`', STATE)]
          }
        ]
      })
    })
  })
})
