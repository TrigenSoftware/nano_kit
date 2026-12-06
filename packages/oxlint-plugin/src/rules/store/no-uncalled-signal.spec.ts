import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './no-uncalled-signal.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * The error whose message starts with the given text.
 * @param start - The start of the message.
 * @returns The expected error.
 */
function error(start: string) {
  return {
    message: new RegExp(`^${start.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')}`)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('no-uncalled-signal', rule, {
        valid: [
          {
            name: 'should pass signals that are called',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Cart$() {
  const $items = signal<Item[]>([])
  const $total = computed(() => sum($items()))
  const $loading = signal(false)
  const $idle = computed(() => !$loading())
  const $empty = computed(() => $items().length === 0)
  const $label = computed(() => \`Total: \${$total()}\`)

  return { $items, $total, $loading, $idle, $empty, $label }
}
`
          },
          {
            name: 'should pass a signal in a tagged template, which gets it as it is',
            code: `
import { signal, text } from '@nano_kit/store'

export function Cart$() {
  const $total = signal(0)
  const $label = text\`Total: \${$total}\`

  return { $label }
}
`
          },
          {
            name: 'should pass parameters and props, where a signal may be missing',
            filename: 'x.tsx',
            code: `
import { signal } from '@nano_kit/store'

const $value = signal('')

function pick($value?: Signal<string>, $fallback?: Signal<string>) {
  return $value ?? $fallback
}

export function Badge({ $count }: { $count?: Signal<number> }) {
  return <span hidden={!$count}>{$count && $count()}</span>
}
`
          },
          {
            name: 'should pass the forms that tsc reports and a signal on the right of an operator',
            code: `
import { computed, signal } from '@nano_kit/store'

const $loading = signal(false)
const $fallback = signal('')
const $count = signal(0)
const $status = computed(() => ($loading ? 'busy' : 'idle'))
const $source = computed(() => $override() ?? $fallback)
const $next = computed(() => $count + 1)

if ($loading) {
  log($count === 0)
}
`
          },
          {
            name: 'should pass signals that are not declared by const from the kit, a tuple or an arrow in this file',
            code: `
import { computed } from 'nanostores'
import { signal } from '@nano_kit/store'
import { $locale } from './locale'

const $total = computed($items, items => items.length)
const $other = makeSignal()
const { $user } = useSession()
let $draft = signal('')

log(!$locale, !$total, !$other, !$user, !$draft)
`
          },
          {
            name: 'should pass a store of Svelte, whose $name is its value',
            filename: 'Counter.svelte',
            code: `
import { count } from './stores'

const doubled = !$count
`
          }
        ],
        invalid: [
          {
            name: 'should report a negated signal, the length of a signal and a signal in a template literal',
            code: `
import { computed, signal } from '@nano_kit/store'

export function Cart$() {
  const $items = signal<Item[]>([])
  const $total = computed(() => sum($items()))
  const $loading = signal(false)
  /* A function is always truthy: never true */
  const $idle = computed(() => !$loading)
  /* The arity of the signal function, not the size of the list */
  const $empty = computed(() => $items.length === 0)
  /* The source code of the function instead of the sum */
  const $label = computed(() => \`Total: \${$total}\`)

  return { $items, $total, $loading, $idle, $empty, $label }
}
`,
            errors: [
              {
                ...error('`$loading` is negated without a call: a signal is a function, so `!$loading` is always `false`. Call it: `!$loading()`.'),
                line: 9
              },
              {
                ...error('`$items.length` is the number of parameters of the signal function, not the length of its value. Call it: `$items().length`.'),
                line: 11
              },
              {
                ...error(`\`$total\` is put into a template literal without a call: the text gets the source code of the signal function instead of its value. Call it: \`\${$total()}\`.`),
                line: 13
              }
            ]
          },
          {
            name: 'should report a signal passed to Boolean() and the left operand of &&, || and ??',
            code: `
import { computed, signal } from '@nano_kit/store'

const $user = signal<User | null>(null)
const $name = signal('')
const $hasUser = computed(() => Boolean($user))
const $greeting = computed(() => $user && greet($user()))
const $title = computed(() => $name || 'Anonymous')
const $label = computed(() => $name ?? 'Anonymous')
`,
            errors: [
              error('`$user` is passed to `Boolean()` without a call: a signal is a function, so the result is always `true`. Call it: `Boolean($user())`.'),
              error('`$user` is the left operand of `&&` without a call: a signal is a function and always truthy, so the right operand is always taken. Call it: `$user() && …`.'),
              error('`$name` is the left operand of `||` without a call'),
              error('`$name` is the left operand of `??` without a call: a signal is a function and never nullish')
            ]
          },
          {
            name: 'should report a signal from a tuple, from inject and an accessor',
            code: `
import { inject } from '@nano_kit/store'

export function Post$() {
  const { query } = inject(Client$)
  const { $id } = inject(Location$)
  const [$post, $error] = query(PostKey, [$id], fetchPost)
  const $title = () => $post()?.title ?? ''
  const $missing = () => !$post && !$error

  return { $post, $title, $missing, $empty: () => !$title.length }
}
`,
            errors: [
              error('`$post` is negated'),
              error('`$error` is negated'),
              error('`$title.length` is the number of parameters')
            ]
          },
          {
            name: 'should report a signal from useInject in JSX',
            filename: 'x.tsx',
            code: `
import { useInject } from '@nano_kit/react'

export function Cart() {
  const { $loading } = useInject(Cart$)

  return <div>{$loading && <Spinner />}</div>
}
`,
            errors: [error('`$loading` is the left operand of `&&` without a call')]
          },
          {
            name: 'should report signals made under an alias, through a namespace and from a module of the app',
            code: `
import { signal as createSignal } from '@nano_kit/store'
import * as kit from '@nano_kit/store'
import { computed } from '#app/kit'

const $open = createSignal(false)
const $closed = kit.signal(true)
const $state = computed(() => ($open() ? 'open' : 'closed'))

log(!$open, !$closed, \`State: \${$state}\`)
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [
              error('`$open` is negated'),
              error('`$closed` is negated'),
              error('`$state` is put into a template literal')
            ]
          }
        ]
      })
    })
  })
})
