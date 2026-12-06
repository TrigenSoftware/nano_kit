import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './abort-signal-before-await.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const afterAwait = {
  message: /^`[^`]+` is taken after an `await`\. By then `abortable\(\)` has looked for the controller of the call and found none, .+ Take the signal before the first `await` and pass it on\.$/
}
const inThen = {
  message: /^`[^`]+` is taken in a callback of `\.then\(\)`, which runs once the fetcher has returned\. .+ Take the signal before the promise chain and pass it on\.$/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('query', () => {
      ruleTester.run('abort-signal-before-await', rule, {
        valid: [
          {
            name: 'should pass a signal taken before the first await',
            code: `
import { abortable, abortPrevious, abortSignal } from '@nano_kit/query'

const [uploadAvatar] = mutation<[file: File], User>(
  async (file, ctx) => {
    const signal = abortSignal(ctx)
    const url = await UploadService.sign(file, signal)

    return UploadService.put(url, file, signal)
  },
  [abortable()]
)
const [$results] = query(SearchKey, [$search], async (search, ctx) => {
  abortPrevious(ctx)

  const signal = abortSignal(ctx)
  const token = await AuthService.token()

  return SearchService.find(search, token, signal)
}, [abortable()])
`
          },
          {
            name: 'should pass a signal taken inside the expression of the first await',
            code: `
import { abortSignal } from '@nano_kit/query'

const [upsertApplication] = mutation(async (draft, ctx) => {
  const letter = await createLetter(draft, abortSignal(ctx))

  return save(letter)
})
`
          },
          {
            name: 'should pass a signal taken again after the await, once it was taken before',
            code: `
import { abortSignal, previous } from '@nano_kit/query'

const [$profile] = query(ProfileKey, [$id], async (id, ctx) => {
  abortSignal(ctx)

  const auth = await token()

  return load(id, auth, abortSignal(ctx))
})
const [savePost] = mutation(async (params, ctx) => {
  const signal = abortSignal(ctx)

  await previous(ctx)

  return update(params, signal, abortSignal(ctx))
})
`
          },
          {
            name: 'should pass a fetcher without an await and a .then() without a signal',
            code: `
import { abortSignal } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], (id, ctx) => fetch(\`/posts/\${id}\`, { signal: abortSignal(ctx) }).then(r => r.json()))
`
          },
          {
            name: 'should pass a signal taken again in a .then() of a fetcher that took it before it returned',
            code: `
import { abortSignal } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], (id, ctx) => {
  const signal = abortSignal(ctx)

  return token().then(auth => load(id, auth, signal, abortSignal(ctx)))
})
`
          },
          {
            name: 'should pass a nested async function that takes the signal before its own await',
            code: `
import { abortSignal } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], (id, ctx) => (async () => {
  const signal = abortSignal(ctx)

  return load(id, await token(), signal)
})())
`
          },
          {
            name: 'should pass abortSignal that does not come from the query of the kit',
            code: `
import { abortSignal } from 'other'

const [upload] = mutation(async (file, ctx) => {
  await sign(file)

  return put(file, abortSignal(ctx))
})
`
          }
        ],
        invalid: [
          {
            name: 'should report a signal taken after the first await',
            code: `
import { abortable, abortPrevious, abortSignal } from '@nano_kit/query'

const [uploadAvatar] = mutation<[file: File], User>(
  async (file, ctx) => {
    const url = await UploadService.sign(file)

    /* Taken after the await: abort() of the call cancels nothing */
    return UploadService.put(url, file, abortSignal(ctx))
  },
  [abortable()]
)
const [$results] = query(SearchKey, [$search], async (search, ctx) => {
  abortPrevious(ctx)

  const token = await AuthService.token()

  /* A search cancelled by the next one comes to onEveryError as AbortError */
  return SearchService.find(search, token, abortSignal(ctx))
}, [abortable()])
`,
            errors: [
              {
                ...afterAwait,
                line: 9
              },
              {
                ...afterAwait,
                line: 19
              }
            ]
          },
          {
            name: 'should report a signal taken after await previous(ctx)',
            code: `
import { abortable, abortSignal, dedupe, previous } from '@nano_kit/query'

const [savePost] = mutation<[params: UpdatePostParams], Post>(
  async (params, ctx) => {
    await previous(ctx)

    /* Taken after the wait: abort() cannot cancel a save that still waits */
    return PostsService.update(params, abortSignal(ctx))
  },
  [abortable(), dedupe(false)]
)
`,
            errors: [afterAwait]
          },
          {
            name: 'should report a signal taken after an await nested in an expression',
            code: `
import { abortSignal } from '@nano_kit/query'

const [run] = operation(Key, [$id], async (id, ctx) => pair(await first(id), abortSignal(ctx)))
`,
            errors: [afterAwait]
          },
          {
            name: 'should report a signal taken in a callback of a promise',
            code: `
import { abortSignal } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], (id, ctx) => token().then(auth => load(id, auth, abortSignal(ctx))))
const [$feed] = query(FeedKey, [$id], (id, ctx) => load(id).catch(() => retry(id, abortSignal(ctx))))
const [$report] = query(ReportKey, [$id], (id, ctx) => build(id).finally(() => release(id, abortSignal(ctx))))
`,
            errors: [
              inThen,
              {
                message: /^`abortSignal\(ctx\)` is taken in a callback of `\.catch\(\)`/
              },
              {
                message: /^`abortSignal\(ctx\)` is taken in a callback of `\.finally\(\)`/
              }
            ]
          },
          {
            name: 'should report a signal taken in a function made after the await',
            code: `
import { abortSignal } from '@nano_kit/query'

const [$posts] = query(PostsKey, [$id], async (id, ctx) => {
  const ids = await list(id)

  return Promise.all(ids.map(item => load(item, abortSignal(ctx))))
})
`,
            errors: [afterAwait]
          },
          {
            name: 'should report a nested async function that takes the signal after its own await',
            code: `
import { abortSignal } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], (id, ctx) => (async () => {
  const auth = await token()

  return load(id, auth, abortSignal(ctx))
})())
`,
            errors: [afterAwait]
          },
          {
            name: 'should report a helper of any function, not only a fetcher',
            code: `
import { abortSignal } from '@nano_kit/query'

async function fetchJson(url: string, ctx: RequestContext<unknown>) {
  const auth = await token()

  return fetch(url, { headers: { auth }, signal: abortSignal(ctx) })
}
`,
            errors: [afterAwait]
          },
          {
            name: 'should report abortSignal under an alias and through a namespace',
            code: `
import { abortSignal as signalOf } from '@nano_kit/query'
import * as kit from '@nano_kit/query'

const [upload] = mutation(async (file, ctx) => {
  const url = await sign(file)

  return put(url, file, signalOf(ctx))
})
const [send] = mutation(async (file, ctx) => {
  const url = await sign(file)

  return put(url, file, kit.abortSignal(ctx))
})
`,
            errors: [
              {
                message: /^`signalOf\(ctx\)` is taken after an `await`/
              },
              {
                message: /^`kit\.abortSignal\(ctx\)` is taken after an `await`/
              }
            ]
          },
          {
            name: 'should report abortSignal from a module of the app that re-exports the kit',
            code: `
import { abortSignal } from '#app/kit'

const [upload] = mutation(async (file, ctx) => {
  const url = await sign(file)

  return put(url, file, abortSignal(ctx))
})
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [afterAwait]
          }
        ]
      })
    })
  })
})
