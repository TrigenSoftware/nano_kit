import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './reactive-naming.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const TRACKS = 'it subscribes whoever calls it, but the name has no `$` to tell readers and the lint rules of the kit so'
const ACTS = 'it subscribes nobody, but the `$` says that a call to it does, and readers and the lint rules of the kit take its calls for reads'

/**
 * Builds the error for a variable that holds a signal or an accessor without `$`.
 * @param name - The name of the variable.
 * @param factory - The function of the kit that created it.
 * @returns The expected error.
 */
function factoryError(name: string, factory: string) {
  return {
    message: `\`${name}\` holds the result of \`${factory}()\`: ${TRACKS}. Name it \`$${name}\`.`
  }
}

/**
 * Builds the error for a variable that holds an action and has `$`.
 * @param name - The name of the variable.
 * @returns The expected error.
 */
function actionError(name: string) {
  return {
    message: `\`${name}\` holds an action: ${ACTS}. Name it \`${name.slice(1)}\`.`
  }
}

/**
 * Builds the error for a signal of a tuple without `$`.
 * @param name - The name of the element.
 * @param index - Its index in the tuple.
 * @param from - The call that returns the tuple.
 * @returns The expected error.
 */
function signalAtError(name: string, index: number, from: string) {
  return {
    message: `\`${name}\` is the signal at index ${index} of the tuple from \`${from}\`: ${TRACKS}. Name it \`$${name}\`.`
  }
}

/**
 * Builds the error for an action of a tuple with `$`.
 * @param name - The name of the element.
 * @param index - Its index in the tuple.
 * @param from - The call that returns the tuple.
 * @returns The expected error.
 */
function actionAtError(name: string, index: number, from: string) {
  return {
    message: `\`${name}\` is the action at index ${index} of the tuple from \`${from}\`: ${ACTS}. Name it \`${name.slice(1)}\`.`
  }
}

/**
 * Builds the error for a key of a form structure without `$`.
 * @param key - The key.
 * @returns The expected error.
 */
function fieldKeyError(key: string) {
  return {
    message: `The key \`${key}\` holds a field of a form structure, a signal, but has no \`$\` to tell readers and the lint rules of the kit so. The values of the form drop the \`$\` from the keys, so \`$${key}\` still reaches the handler as \`${key}\`. Name the key \`$${key}\`.`
  }
}

/**
 * Builds the error for a function with a plain name that reads a signal.
 * @param name - The name of the function.
 * @param read - The signal it reads.
 * @returns The expected error.
 */
function readerError(name: string, read: string) {
  return {
    message: `\`${name}\` calls \`${read}()\` itself, so whoever calls \`${name}\` subscribes to \`${read}\`, which the name hides. If it gives a value derived from signals, name it \`$${name}\`; if it is an action, wrap it in \`action()\`, which reads without tracking.`
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('reactive-naming', rule, {
        valid: [
          {
            name: 'should pass signals, tuples and accessors named by the convention',
            code: `
import { inject, signal } from '@nano_kit/store'

export function Posts$() {
  const { query, mutation } = inject(Client$)
  const $filter = signal('')
  const [$posts, $postsError] = query(PostsKey, [$filter], fetchPosts)
  const [publish] = mutation(publishPost)
  const $hasDrafts = () => $posts()?.some(post => post.draft)

  return { $filter, $posts, $postsError, publish, $hasDrafts }
}
`
          },
          {
            name: 'should pass components and hooks, whose names the framework gives',
            filename: 'x.tsx',
            code: `
import { signal } from '@nano_kit/store'
import { useSignal } from '@nano_kit/react'

const $count = signal(0)

export function CartBadge() {
  return <span>{$count()}</span>
}

export function useCount() {
  return useSignal($count)
}
`
          },
          {
            name: 'should pass callbacks in the body of a component or a hook, which are no actions of a store',
            filename: 'x.tsx',
            code: `
import { memo, useEffect } from 'react'
import { signal } from '@nano_kit/store'

const $query = signal('')

export default function Search() {
  const onSearch = (event: InputEvent) => {
    navigation.replace({ search: $query() + event.data })
  }

  useEffect(() => {
    function onKey() {
      return $query()
    }

    addEventListener('keydown', onKey)
  }, [])

  return <input onInput={onSearch} />
}

export const Clear = memo(() => {
  const onClick = () => $query() && navigation.replace({ search: '' })

  return <button onClick={onClick} />
})

export function useSubmit() {
  const onSubmit = () => send($query())

  return onSubmit
}
`
          },
          {
            name: 'should pass callbacks in the render of a component of nanoviews',
            code: `
import { component$ } from 'nanoviews'
import { signal } from 'nanoviews/store'

const $count = signal(0)

export const Counter = component$(() => {
  const onCopy = () => navigator.clipboard.writeText(String($count()))

  return button({ onClick: onCopy })('Copy')
})
`
          },
          {
            name: 'should pass a read after the first await, which subscribes nobody',
            code: `
import { signal } from '@nano_kit/store'

const $count = signal(0)

export async function getServerSideProps() {
  await Promise.resolve()

  return { props: { count: $count() } }
}
`
          },
          {
            name: 'should pass a function in an object that goes straight into a call, whose key the API names',
            code: `
import { signal } from '@nano_kit/store'
import { meta } from '@nano_kit/router'

const $count = signal(0)

export const tags = [meta({ name: 'count', content: () => String($count()) })]
export const nested = configure([{ options: { format: () => $count().toFixed(2) } }])
`
          },
          {
            name: 'should pass a function in an object in an attribute of JSX',
            filename: 'x.tsx',
            code: `
import { signal } from '@nano_kit/store'

const $unit = signal('km')

export function Distance() {
  return <Chart options={{ format: () => $unit() }} />
}
`
          },
          {
            name: 'should pass callbacks, actions and reads in nested functions, which are not the own reads of a function',
            code: `
import { action, computed, signal, untracked } from '@nano_kit/store'

const $count = signal(0)

export const $double = computed(() => $count() * 2)
export const save = action(() => api.save($count()))
export const peek = () => untracked(() => $count())
export const later = () => () => $count()
`
          },
          {
            name: 'should pass a write, which is a call with an argument',
            code: `
import { signal } from '@nano_kit/store'

const $count = signal(0)

export const reset = () => $count(0)
`
          },
          {
            name: 'should pass names with $ at the end: tokens and helpers of nanoviews',
            code: `
import { signal } from '@nano_kit/store'

const $title = signal('')

export function syncHead$() {
  document.title = $title()
}

export function Title$() {
  return $title()
}
`
          },
          {
            name: 'should pass signals of other libraries and the hydratable setting of a query client',
            code: `
import { signal } from '@preact/signals'
import { computed } from 'nanostores'
import { hydratable } from '@nano_kit/query'

const count = signal(0)
const double = computed(count, value => value * 2)
const settings = hydratable()
`
          },
          {
            name: 'should pass the actions of a form, which come in an object, and a tuple of another token',
            code: `
import { inject } from '@nano_kit/store'
import { field, form } from '@nano_kit/form'

const $email = field('')
const [actions, $error, $submitting, $attempt] = form({ $email }, values => api.save(values))
const [{ submit, reset }] = form({ $email }, values => api.save(values))
const [first, second] = inject(Pair$)
`
          },
          {
            name: 'should stay silent in a Svelte component, where Svelte forbids $ at the start of a name',
            filename: 'Counter.svelte',
            code: `
import { signal } from '@nano_kit/store'
import { $location as location } from '@nano_kit/svelte-router'

const count = signal(0)
const double = () => count() * 2
`
          },
          {
            name: 'should stay silent in a module of Svelte runes in TypeScript',
            filename: 'counter.svelte.ts',
            code: `
import { signal } from '@nano_kit/store'

export function Counter$() {
  const count = signal<number>(0)

  return { count }
}
`
          },
          {
            name: 'should stay silent in a module of Svelte runes in JavaScript',
            filename: 'counter.svelte.js',
            code: `
import { signal } from '@nano_kit/store'

export const count = signal(0)
`
          }
        ],
        invalid: [
          {
            name: 'should report a signal, signals of a tuple and an action named against the convention, and a function that tracks',
            code: `
import { inject, signal } from '@nano_kit/store'

export function Posts$() {
  const { query, mutation } = inject(Client$)
  const filter = signal('')
  const [posts, postsError] = query(PostsKey, [filter], fetchPosts)
  const [$publish] = mutation(publishPost)
  /* Tracks the posts, but has no $ */
  const hasDrafts = () => posts()?.some(post => post.draft)

  return { filter, posts, postsError, $publish, hasDrafts }
}
`,
            errors: [
              factoryError('filter', 'signal'),
              signalAtError('posts', 0, 'query()'),
              signalAtError('postsError', 1, 'query()'),
              actionAtError('$publish', 0, 'mutation()'),
              readerError('hasDrafts', 'posts')
            ]
          },
          {
            name: 'should report the results of the reactive factories of the store',
            code: `
import { computed, hydratable, mountable, selector, signal, stored, syncedStored } from '@nano_kit/store'

const count = mountable(signal(0))
const double = computed(() => $count() * 2)
const isSelected = selector($selectedId)
const user = hydratable('user.profile', signal(null))
const cart = stored(storage, 'cart')
const theme = syncedStored(syncedStorage, 'theme')
`,
            errors: [
              factoryError('count', 'mountable'),
              factoryError('double', 'computed'),
              factoryError('isSelected', 'selector'),
              factoryError('user', 'hydratable'),
              factoryError('cart', 'stored'),
              factoryError('theme', 'syncedStored')
            ]
          },
          {
            name: 'should report signals of the platform and of the form',
            code: `
import { localStored, mediaQuery } from '@nano_kit/platform-web'
import { dirty, field, fieldset, values } from '@nano_kit/form'

const token = localStored('token')
const wide = mediaQuery('(min-width: 800px)')
const email = field('')
const rows = fieldset([])
const formValues = values({ $email })
const changed = dirty({ $email })
`,
            errors: [
              factoryError('token', 'localStored'),
              factoryError('wide', 'mediaQuery'),
              factoryError('email', 'field'),
              factoryError('rows', 'fieldset'),
              factoryError('formValues', 'values'),
              factoryError('changed', 'dirty')
            ]
          },
          {
            name: 'should report an action with $',
            code: `
import { action, signal } from '@nano_kit/store'

const $count = signal(0)
const $increment = action(() => $count(count => count + 1))
`,
            errors: [actionError('$increment')]
          },
          {
            name: 'should report the elements of the tuples of the kit by their positions',
            code: `
import { inject, resolved } from '@nano_kit/store'
import { preserve } from '@nano_kit/query'
import { form } from '@nano_kit/form'
import { browserNavigation, LocationNavigation$, virtualNavigation } from '@nano_kit/router'

const [result, $error, pending] = resolved(loadUser())
const [data, $key, $preserved] = preserve($user, $userKey)
const [{ submit }, error, $submitting, attempt] = form(fields, save)
const [location, $navigation] = browserNavigation(routes)
const [$virtual, virtualNav] = virtualNavigation('/', routes)
const [$location, $nav] = inject(LocationNavigation$)
`,
            errors: [
              signalAtError('result', 0, 'resolved()'),
              signalAtError('pending', 2, 'resolved()'),
              signalAtError('data', 0, 'preserve()'),
              signalAtError('error', 1, 'form()'),
              signalAtError('attempt', 3, 'form()'),
              signalAtError('location', 0, 'browserNavigation()'),
              actionAtError('$navigation', 1, 'browserNavigation()'),
              actionAtError('$nav', 1, 'inject(LocationNavigation$)')
            ]
          },
          {
            name: 'should report the elements of the tuples of client methods, called as variables and as properties',
            code: `
const [$fetchNext, $pages, $error, $loading, nextError, $nextLoading, key] = infinite(PagesKey, [], fetchPage)
const [refresh, $report, reportError, $reportLoading, reportKey] = client.operation(ReportKey, [], buildReport)
const [t, $pending] = messages('home')
const [user] = client.query(UserKey, [$id], fetchUser)
`,
            errors: [
              actionAtError('$fetchNext', 0, 'infinite()'),
              signalAtError('nextError', 4, 'infinite()'),
              signalAtError('key', 6, 'infinite()'),
              signalAtError('reportError', 2, 'operation()'),
              signalAtError('reportKey', 4, 'operation()'),
              signalAtError('t', 0, 'messages()'),
              signalAtError('user', 0, 'query()')
            ]
          },
          {
            name: 'should report keys of a form structure without $',
            code: `
import { field, fieldset, form } from '@nano_kit/form'

const fields = {
  email: field(''),
  'password': field(''),
  address: fieldset({
    $city: field('')
  })
}
const [{ submit }] = form({ $agree: field(false), terms: field(false) }, save)
`,
            errors: [
              fieldKeyError('email'),
              fieldKeyError('password'),
              fieldKeyError('address'),
              fieldKeyError('terms')
            ]
          },
          {
            name: 'should report functions with a plain name that read a signal: handlers outside a component, declarations, methods and keys the author chose',
            filename: 'x.tsx',
            code: `
import { signal } from '@nano_kit/store'

const $query = signal('')
const $type = signal<'person' | 'company'>('person')

const onSearch = () => {
  navigation.replace({ search: $query() })
}

function shouldPrevent() {
  return $query() === ''
}

class Filters {
  isEmpty() {
    return !$query()
  }

  describe = () => \`Query: \${$query()}\`
}

export function Counter$() {
  return { double: () => $query().length * 2 }
}

export const fields = {
  $type,
  company: () => ($type() === 'company' ? company : {})
}

export default {
  method() {
    return $type()
  }
}
`,
            errors: [
              readerError('onSearch', '$query'),
              readerError('shouldPrevent', '$query'),
              readerError('isEmpty', '$query'),
              readerError('describe', '$query'),
              readerError('double', '$query'),
              readerError('company', '$type'),
              readerError('method', '$type')
            ]
          },
          {
            name: 'should report a read made before the first await completes',
            code: `
import { signal } from '@nano_kit/store'

const $count = signal(0)

export async function load() {
  await Promise.resolve($count())
}
`,
            errors: [readerError('load', '$count')]
          },
          {
            name: 'should report a read of a signal through an object',
            code: `
import { inject } from '@nano_kit/store'

export function Checkout$() {
  const cart = inject(Cart$)

  function total() {
    return sum(cart.$items())
  }

  function clear() {
    cart.$items([])
    cart.reset()
  }

  return { total, clear }
}

export class Cart$ {
  $items = signal<Item[]>([])

  count() {
    return this.$items().length
  }
}
`,
            errors: [readerError('total', 'cart.$items'), readerError('count', 'this.$items')]
          },
          {
            name: 'should report under an alias and through a namespace import',
            code: `
import { signal as createSignal } from '@nano_kit/store'
import * as store from 'kida'

const count = createSignal(0)
const double = store.computed(() => $count() * 2)
`,
            errors: [factoryError('count', 'signal'), factoryError('double', 'computed')]
          },
          {
            name: 'should report a signal from a module of the app that re-exports the kit',
            code: `
import { signal } from '#app/kit'

const count = signal(0)
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [factoryError('count', 'signal')]
          },
          {
            name: 'should still check a Vue component, which allows $ at the start of a name',
            filename: 'Counter.vue',
            code: `
import { signal } from '@nano_kit/store'

const count = signal(0)
`,
            errors: [factoryError('count', 'signal')]
          }
        ]
      })
    })
  })
})
