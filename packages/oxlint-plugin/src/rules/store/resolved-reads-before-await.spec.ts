import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './resolved-reads-before-await.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * The error of a read made after an `await`.
 * @param signal - The name of the signal.
 * @returns The expected error.
 */
function afterAwait(signal: string) {
  return {
    message: new RegExp(`^\`\\${signal}\\(\\)\` is read after an \`await\` inside \`resolved\``)
  }
}

/**
 * The error of a read made in a callback of a promise.
 * @param signal - The name of the signal.
 * @param method - The method of the promise.
 * @returns The expected error.
 */
function inCallback(signal: string, method: string) {
  return {
    message: new RegExp(`^\`\\${signal}\\(\\)\` is read in \`\\.${method}\\(\\)\` inside \`resolved\``)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('store', () => {
      ruleTester.run('resolved-reads-before-await', rule, {
        valid: [
          {
            name: 'should pass reads before the first await and a computed over the result',
            code: `
import { computed, resolved, signal } from '@nano_kit/store'

export function Profile$() {
  const $userId = signal(1)
  const $page = signal(1)
  const [$user] = resolved(async () => {
    const userId = $userId()
    const token = await auth.token()

    return api.user(userId, token)
  })
  const [$allPosts] = resolved(() => api.posts($userId()))
  const $posts = computed(() => paginate($allPosts() ?? [], $page()))

  return { $userId, $page, $user, $posts }
}
`
          },
          {
            name: 'should pass a read in the expression under the first await, which runs before it suspends',
            code: `
import { resolved } from '@nano_kit/store'

const [$results] = resolved(async () => paginate(await api.search($query()), 1))
const [$user] = resolved(async () => {
  const user = await api.user($userId())

  return user
})
`
          },
          {
            name: 'should pass a callback of .then() that reads no signal',
            code: `
import { resolved } from '@nano_kit/store'

const [$messages] = resolved(() => fetch(\`/locales/\${$lang()}.json\`).then(response => response.json()))
`
          },
          {
            name: 'should pass a deliberate snapshot in untracked after the await',
            code: `
import { resolved, untracked } from '@nano_kit/store'

const [$data] = resolved(async () => {
  const user = await api.user($id())

  return {
    user,
    page: untracked(() => $page()),
    lang: untracked($lang)
  }
})
`
          },
          {
            name: 'should pass a nested async function that reads before its own await',
            code: `
import { resolved } from '@nano_kit/store'

const [$items] = resolved(() => Promise.all(ids.map(async (id) => {
  const lang = $lang()

  return merge(await api.item(id), lang)
})))
`
          },
          {
            name: 'should pass a callback without await and the sync functions in it',
            code: `
import { resolved } from '@nano_kit/store'

const [$many] = resolved(() => api.many($ids().map(id => [id, $lang()])))
`
          },
          {
            name: 'should pass a call with arguments, which is no read',
            code: `
import { resolved } from '@nano_kit/store'

const [$user] = resolved(async () => {
  await ready()

  return $id.call(null) ?? select($page, 1)
})
`
          },
          {
            name: 'should pass a callback passed by name and a source that is no function',
            code: `
import { resolved } from '@nano_kit/store'

const load = async () => {
  await ready()

  return api.user($id())
}
const [$user] = resolved(load)
const [$first] = resolved(api.user(1))
`
          },
          {
            name: 'should pass resolved that is not of the kit',
            code: `
import { resolved } from 'some-lib'

const [$user] = resolved(async () => {
  await ready()

  return api.user($id())
})
`
          }
        ],
        invalid: [
          {
            name: 'should report a read after the await and a read in .then()',
            code: `
import { resolved, signal } from '@nano_kit/store'

export function Profile$() {
  const $userId = signal(1)
  const $page = signal(1)
  /* $userId is read after the await: a new id loads nothing */
  const [$user] = resolved(async () => {
    const token = await auth.token()

    return api.user($userId(), token)
  })
  /* $page is read in .then(): a new page shows only with a new $userId */
  const [$posts] = resolved(() => api.posts($userId()).then(posts => paginate(posts, $page())))

  return { $userId, $page, $user, $posts }
}
`,
            errors: [
              {
                ...afterAwait('$userId'),
                line: 11
              },
              {
                ...inCallback('$page', 'then'),
                line: 14
              }
            ]
          },
          {
            name: 'should report a read of a signal of an object after the await',
            code: `
import { resolved } from '@nano_kit/store'

const [$x] = resolved(async () => {
  await ready()

  return store.$x()
})
`,
            errors: [afterAwait('$x')]
          },
          {
            name: 'should report reads in .catch() and .finally()',
            code: `
import { resolved } from '@nano_kit/store'

const [$posts] = resolved(() => api.posts($id()).catch(() => $fallback()).finally(() => log($page())))
`,
            errors: [inCallback('$fallback', 'catch'), inCallback('$page', 'finally')]
          },
          {
            name: 'should report a read in a sync function below the await',
            code: `
import { resolved } from '@nano_kit/store'

const [$found] = resolved(async () => {
  const found = await api.search($query())

  return found.map(item => format(item, $lang()))
})
`,
            errors: [afterAwait('$lang')]
          },
          {
            name: 'should report a read after the first await of a nested async function',
            code: `
import { resolved } from '@nano_kit/store'

const [$items] = resolved(() => Promise.all(ids.map(async (id) => {
  const item = await api.item(id)

  return merge(item, $lang())
})))
`,
            errors: [afterAwait('$lang')]
          },
          {
            name: 'should report a read in the same expression after an inner await',
            code: `
import { resolved } from '@nano_kit/store'

const [$pair] = resolved(async () => api.pair(await api.first(), $page()))
`,
            errors: [afterAwait('$page')]
          },
          {
            name: 'should report a read of a value that the await gives',
            code: `
import { resolved } from '@nano_kit/store'

const [$x] = resolved(async () => (await getStore()).$x())
`,
            errors: [afterAwait('$x')]
          },
          {
            name: 'should report a read in .then() under the first await',
            code: `
import { resolved } from '@nano_kit/store'

const [$posts] = resolved(async () => {
  const posts = await api.posts($userId()).then(list => paginate(list, $page()))

  return posts
})
`,
            errors: [inCallback('$page', 'then')]
          },
          {
            name: 'should report resolved under an alias and through a namespace',
            code: `
import { resolved as load } from '@nano_kit/store'
import * as kit from '@nano_kit/store'

const [$user] = load(async () => {
  const token = await auth.token()

  return api.user($userId(), token)
})
const [$posts] = kit.resolved(async () => {
  const token = await auth.token()

  return api.posts($userId(), token)
})
`,
            errors: [afterAwait('$userId'), afterAwait('$userId')]
          },
          {
            name: 'should report resolved of nanoviews/store',
            code: `
import { resolved } from 'nanoviews/store'

const [$user] = resolved(async () => {
  await ready()

  return api.user($userId())
})
`,
            errors: [afterAwait('$userId')]
          },
          {
            name: 'should report resolved from a module of the app that re-exports the kit, and see its untracked',
            code: `
import { resolved, untracked } from '#app/kit'

const [$user] = resolved(async () => {
  await ready()

  return api.user($userId(), untracked(() => $page()))
})
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [afterAwait('$userId')]
          },
          {
            name: 'should report a read in a function named untracked that is not of the kit',
            code: `
import { resolved } from '@nano_kit/store'
import { untracked } from 'some-lib'

const [$user] = resolved(async () => {
  await ready()

  return api.user(untracked(() => $userId()))
})
`,
            errors: [afterAwait('$userId')]
          }
        ]
      })
    })
  })
})
