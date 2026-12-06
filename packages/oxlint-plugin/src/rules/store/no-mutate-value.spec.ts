import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import { escape } from '../../../test/messages.ts'
import rule from './no-mutate-value.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * The error of a mutating method called on the value of a signal.
 * @param signal - The source text of the signal.
 * @param method - The method.
 * @param fix - The start of the fix the message gives.
 * @returns The expected error.
 */
function mutation(signal: string, method: string, fix = '') {
  return {
    message: new RegExp(`^${escape(`\`${signal}().${method}()\` changes the value of \`${signal}\` in place: `)}.+${escape(fix)}`)
  }
}

/**
 * The error of a write to a field of the value of a signal.
 * @param signal - The source text of the signal.
 * @param target - What the field belongs to, if it is deeper than the value.
 * @returns The expected error.
 */
function write(signal: string, target = `${signal}()`) {
  return {
    message: new RegExp(`^${escape(`A write to a field of \`${target}\` changes the value of \`${signal}\` in place: `)}.+Write a new value to the signal`)
  }
}

/**
 * The error of a change of the value of a signal other than by a method or a write: a `delete` or `Object.assign`.
 * @param change - How the message names the change.
 * @param signal - The source text of the signal.
 * @returns The expected error.
 */
function change(change: string, signal: string) {
  return {
    message: new RegExp(`^${escape(`${change} changes the value of \`${signal}\` in place: `)}.+${escape(`Write a new value to the signal, or call \`trigger(${signal})\` after a deliberate mutation.`)}$`)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('no-mutate-value', rule, {
        valid: [
          {
            name: 'should pass a sorted copy and a helper of the kit that writes a new array',
            code: `
import { action, computed, push, signal } from '@nano_kit/store'

export function Posts$() {
  const $posts = signal<Post[]>([])
  const $latest = computed(() => $posts().toSorted(byDate))
  const add = action((post: Post) => {
    push($posts, post)
  })

  return { $latest, add }
}
`
          },
          {
            name: 'should pass the manual trigger of the store docs',
            code: `
import { signal, effect, trigger } from '@nano_kit/store'

const $tags = signal(['news', 'tech'])

effect(() => {
  console.log('Tags:', $tags().join(', '))
})

/* Mutate the array in place (reference remains the same) */
trigger(() => $tags().push('release'))
// or
$tags().push('release')
trigger($tags)

/* Trigger multiple signals */
trigger(() => {
  $tags()
  $users()
})
`
          },
          {
            name: 'should pass mutations inside a callback of trigger',
            code: `
import { trigger } from '@nano_kit/store'

trigger(() => {
  $tags().splice(0, 1)
  $tags().sort()
})
`
          },
          {
            name: 'should pass mutations of several signals that a later trigger with a callback reading them covers',
            code: `
import { trigger } from '@nano_kit/store'

$tags().push('release')
$users().push(user)
trigger(() => {
  $tags()
  $users()
})
$roles().push(role)
trigger(() => $roles())
`
          },
          {
            name: 'should pass a mutation that trigger($x) follows later in its block',
            code: `
import { action, trigger } from '@nano_kit/store'

$tags().push('release')
log()
trigger($tags)

const add = action((user: User) => {
  $users().push(user)
  log(user)
  trigger($users)
})
`
          },
          {
            name: 'should pass a loop of mutations and mutations in a callback of an array method that trigger($x) follows',
            code: `
import { action, trigger } from '@nano_kit/store'

const add = action((tags: string[]) => {
  for (const tag of tags) {
    $tags().push(tag)
  }

  trigger($tags)
})
const remove = action((tags: string[]) => {
  tags.forEach(tag => $tags().splice($tags().indexOf(tag), 1))
  trigger($tags)
})
`
          },
          {
            name: 'should pass mutations that a trigger under a condition follows',
            code: `
import { action, trigger } from '@nano_kit/store'

const prune = action((ids: string[]) => {
  let changed = false

  for (const id of ids) {
    changed = $byId().delete(id) || changed
  }

  if (changed) {
    trigger($byId)
  }
})
const rename = action((name: string) => {
  const changed = $user().name !== name

  $user().name = name
  changed && trigger($user)
})
`
          },
          {
            name: 'should pass changes of a deep field, a delete and Object.assign that trigger($x) follows',
            code: `
import { trigger } from '@nano_kit/store'

$user().address.city = 'Berlin'
$user().tags.push('admin')
delete $user().nickname
Object.assign($user().address, patch)
trigger($user)
`
          },
          {
            name: 'should pass methods that do not mutate, mutations of a copy and new values written to the signal',
            code: `
import { action, computed } from '@nano_kit/store'

const $sorted = computed(() => [...$posts()].sort(byDate))
const $reversed = computed(() => $posts().slice().reverse())
const $titles = computed(() => $posts().map(post => post.title))
const rename = action((name: string) => {
  $user({ ...$user(), name })
  $posts([...$posts(), draft])
})
`
          },
          {
            name: 'should pass mutations of values that are not read from a signal',
            code: `
const posts: Post[] = []
const user = { name: '' }
const copy = Object.assign({}, $user(), patch)

posts.push(post)
posts.sort(byDate)
user.name = 'Jane'
delete copy.nickname
$posts.length = 0
$tags(next).add('x')
$form().fields.get('name').value = 'Jane'
`
          },
          {
            name: 'should pass trigger under an alias, through a namespace and from a module of the app',
            code: `
import { trigger as notify } from '@nano_kit/store'
import * as kit from 'kida'
import { trigger } from '#app/kit'

$tags().push('release')
notify($tags)
$users().push(user)
kit.trigger($users)
$roles().push(role)
trigger($roles)
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            }
          }
        ],
        invalid: [
          {
            name: 'should report a sort in a computed and a push in an action',
            code: `
import { action, computed, signal } from '@nano_kit/store'

export function Posts$() {
  const $posts = signal<Post[]>([])
  /* Sorts the store's own array in place */
  const $latest = computed(() => $posts().sort(byDate))
  const add = action((post: Post) => {
    /* The same array: nobody is notified */
    $posts().push(post)
  })

  return { $latest, add }
}
`,
            errors: [
              {
                ...mutation('$posts', 'sort', 'Use `toSorted()`, which returns a new array, or call `trigger($posts)` after a deliberate mutation.'),
                line: 7
              },
              {
                ...mutation('$posts', 'push', 'Use `push($posts, …)` of the kit, which writes a new array, or call `trigger($posts)` after a deliberate mutation.'),
                line: 10
              }
            ]
          },
          {
            name: 'should report every mutating method of an array',
            code: `
$items().pop()
$items().shift()
$items().unshift(item)
$items().splice(0, 1)
$items().reverse()
$items().fill(0)
$items().copyWithin(0, 1)
`,
            errors: [
              mutation('$items', 'pop', 'Use `pop($items)` of the kit'),
              mutation('$items', 'shift', 'Use `shift($items)` of the kit'),
              mutation('$items', 'unshift', 'Use `unshift($items, …)` of the kit'),
              mutation('$items', 'splice', 'Use `toSpliced()`'),
              mutation('$items', 'reverse', 'Use `toReversed()`'),
              mutation('$items', 'fill', 'Write a new value to the signal'),
              mutation('$items', 'copyWithin', 'Write a new value to the signal')
            ]
          },
          {
            name: 'should report the mutating methods of a map and a set',
            code: `
$tags().add('release')
$byId().set(post.id, post)
$byId().delete(post.id)
$byId().clear()
`,
            errors: [
              mutation('$tags', 'add', 'Write a new value to the signal'),
              mutation('$byId', 'set'),
              mutation('$byId', 'delete'),
              mutation('$byId', 'clear')
            ]
          },
          {
            name: 'should report writes to a field of the value',
            code: `
import { action } from '@nano_kit/store'

const rename = action((name: string) => {
  $user().name = name
  $counter().count += 1
  $counter().count++
  $items()[0] = item
})
`,
            errors: [
              write('$user'),
              write('$counter'),
              write('$counter'),
              write('$items')
            ]
          },
          {
            name: 'should report a delete of a field and Object.assign into the value',
            code: `
import { action } from '@nano_kit/store'

const reset = action((patch: Partial<User>, id: string) => {
  delete $user().nickname
  delete $byId()[id]
  Object.assign($user(), patch)
  Object.assign($settings() as Settings, { theme: 'dark' })
})
`,
            errors: [
              change('A `delete` of a field of `$user()`', '$user'),
              change('A `delete` of a field of `$byId()`', '$byId'),
              change('`Object.assign($user(), …)`', '$user'),
              change('`Object.assign($settings(), …)`', '$settings')
            ]
          },
          {
            name: 'should report changes of a field deep in the value',
            code: `
$user().address.city = 'Berlin'
$user().tags.push('admin')
$items()[0].count++
;($user().address as Address).zip = zip
delete $user().address.zip
Object.assign($user().address, patch)
store.$user().tags.sort()
`,
            errors: [
              write('$user', '$user().address'),
              mutation('$user', 'tags.push', 'Write a new value to the signal, or call `trigger($user)` after a deliberate mutation.'),
              write('$items', '$items()[0]'),
              write('$user', '$user().address'),
              change('A `delete` of a field of `$user().address`', '$user'),
              change('`Object.assign($user().address, …)`', '$user'),
              mutation('store.$user', 'tags.sort', 'Write a new value to the signal, or call `trigger(store.$user)` after a deliberate mutation.')
            ]
          },
          {
            name: 'should report a mutation in a callback that runs later, which a trigger after the callback does not cover',
            code: `
import { action, onMount, signal, trigger } from '@nano_kit/store'

export function Posts$() {
  const $posts = signal<Post[]>([])
  const add = action((post: Post) => {
    $posts().push(post)
  })

  onMount($posts, () => {
    socket.on('post', (post: Post) => {
      $posts().push(post)
    })
    trigger($posts)
  })

  setTimeout(() => $posts().sort(byDate))
  trigger($posts)

  return { $posts, add }
}
`,
            errors: [
              {
                ...mutation('$posts', 'push'),
                line: 7
              },
              {
                ...mutation('$posts', 'push'),
                line: 12
              },
              {
                ...mutation('$posts', 'sort'),
                line: 17
              }
            ]
          },
          {
            name: 'should report a mutation of the value of a signal of an object',
            code: `
const store = inject(Posts$)

store.$posts().push(post)
`,
            errors: [mutation('store.$posts', 'push', 'Use `push(store.$posts, …)` of the kit')]
          },
          {
            name: 'should report a mutation through a non-null assertion and a type assertion',
            code: `
$items()!.push(item)
;($items() as Item[]).sort(byName)
;($user() satisfies User).name = name
`,
            errors: [
              mutation('$items', 'push'),
              mutation('$items', 'sort'),
              write('$user')
            ]
          },
          {
            name: 'should report a mutation that only a trigger of another signal follows',
            code: `
import { trigger } from '@nano_kit/store'

$tags().push('release')
log()
trigger($users)
$roles().push(role)
trigger(() => {
  $users()
})
`,
            errors: [mutation('$tags', 'push'), mutation('$roles', 'push')]
          },
          {
            name: 'should report a mutation that a trigger before it or in another block does not cover',
            code: `
import { trigger } from '@nano_kit/store'

trigger($tags)
$tags().push('release')

if (ready) {
  $users().push(user)
} else {
  trigger($users)
}
`,
            errors: [mutation('$tags', 'push'), mutation('$users', 'push')]
          },
          {
            name: 'should report a mutation that a trigger not of the kit follows or wraps',
            code: `
import { trigger } from 'some-lib'

$tags().push('release')
trigger($tags)
trigger(() => $users().push(user))
`,
            errors: [mutation('$tags', 'push'), mutation('$users', 'push')]
          }
        ]
      })
    })
  })
})
