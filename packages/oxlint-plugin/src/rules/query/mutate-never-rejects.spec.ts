import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './mutate-never-rejects.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const inTry = {
  message: /^`\w+\(\)`, the call of (?:a mutation|an operation), never rejects: it resolves to a `\[data, error\]` pair, .+ so the `catch` around it never runs\. Read the error from the pair, or wrap the call in `unwrap\(\)` to make it reject\.$/
}
const inForm = {
  message: /^`\w+\(\)`, the call of a mutation, is returned or awaited by the handler of `form\(\)` without `unwrap\(\)`: the call never rejects, so the form takes a failed attempt for a passed one\./
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('query', () => {
      ruleTester.run('mutate-never-rejects', rule, {
        valid: [
          {
            name: 'should pass a form handler with unwrap() and an error read from the pair',
            code: `
import { form } from '@nano_kit/form'
import { unwrap } from '@nano_kit/query'

const [signIn] = mutation<[credentials: Credentials], Session>(
  credentials => api.signIn(credentials)
)
const [savePost] = mutation<[draft: Draft], Post>(draft => api.savePost(draft))
const signInForm = form({ $email, $password }, values => unwrap(signIn(values)))
const save = action(async () => {
  const [, error] = await savePost($draft()) ?? []

  $failed(Boolean(error))
})
`
          },
          {
            name: 'should pass calls the try does not catch: unwrapped, in the catch, in the finally and in a nested callback',
            code: `
import { unwrap } from '@nano_kit/query'

const [savePost] = mutation((draft: Draft) => api.savePost(draft))
const careful = async (drafts: Draft[]) => {
  try {
    await unwrap(savePost(drafts[0]))
    drafts.forEach(draft => savePost(draft))
  } catch {
    await savePost(drafts[0])
  } finally {
    await savePost(drafts[1])
  }
}
`
          },
          {
            name: 'should pass a try without a catch and a .then() with one callback',
            code: `
const [savePost] = mutation((draft: Draft) => api.savePost(draft))
const save = async (draft: Draft) => {
  try {
    await savePost(draft)
  } finally {
    $saving(false)
  }
}

savePost(draft).then(result => show(result))
`
          },
          {
            name: 'should pass a form handler that throws the error of the pair itself',
            code: `
import { form } from '@nano_kit/form'

const [signIn] = client.mutation((credentials: Credentials) => api.signIn(credentials))
const signInForm = form({ $email, $password }, async (values) => {
  const [, error] = await signIn(values) ?? []

  if (error) {
    throw error
  }
})
const signUpForm = form({ $email, $password }, async (values) => {
  const [session, failure] = await signIn(values) as [Session?, Error?]

  if (failure) {
    throw failure
  }

  return session
})
`
          },
          {
            name: 'should pass a form that does not come from the kit',
            code: `
import { form } from './form'

const [save] = mutation((draft: Draft) => api.save(draft))
const draftForm = form({}, (values: Draft) => save(values))
`
          },
          {
            name: 'should pass a mutation declared in another module, which it cannot see',
            code: `
const { savePost } = useInject(Posts$)
const save = async () => {
  try {
    await savePost($draft())
  } catch {
    $failed(true)
  }
}
`
          }
        ],
        invalid: [
          {
            name: 'should report a form handler without unwrap() and a try around a mutation',
            code: `
import { form } from '@nano_kit/form'

const [signIn] = mutation<[credentials: Credentials], Session>(
  credentials => api.signIn(credentials)
)
const [savePost] = mutation<[draft: Draft], Post>(draft => api.savePost(draft))
/* signIn() resolves on a failure too: the form takes it for a passed attempt */
const signInForm = form({ $email, $password }, values => signIn(values))
const save = action(async () => {
  try {
    await savePost($draft())
  } catch {
    /* Never runs */
    $failed(true)
  }
})
`,
            errors: [
              {
                ...inForm,
                line: 9
              },
              {
                ...inTry,
                line: 12
              }
            ]
          },
          {
            name: 'should report a call before the declaration of the mutation, and a call of an operation',
            code: `
const saveAll = async () => {
  try {
    await savePost({})
  } catch {
    $failed(true)
  }
}
const [savePost] = mutation((draft: Draft) => api.savePost(draft))
const [loadPost] = client.operation(PostKey, [], () => api.loadPost())
const load = async () => {
  try {
    await loadPost()
  } catch {}
}
`,
            errors: [inTry, inTry]
          },
          {
            name: 'should report a form handler that reads the error of the pair without throwing it',
            code: `
import { form } from '@nano_kit/form'

const [signIn] = client.mutation((credentials: Credentials) => api.signIn(credentials))
const showingForm = form({ $email, $password }, async (values) => {
  const [, error] = await signIn(values) ?? []

  $error(error)
})
const laterForm = form({ $email, $password }, async (values) => {
  const [, error] = await signIn(values) ?? []

  setTimeout(() => {
    throw error
  })
})
`,
            errors: [inForm, inForm]
          },
          {
            name: 'should report a form handler that awaits the call, after a read function too',
            code: `
import { form } from '@nano_kit/form'

const [signIn] = client.mutation((credentials: Credentials) => api.signIn(credentials))
const awaitingForm = form({ $email, $password }, async (values) => {
  await signIn(values)
})
const returningForm = form({ $email, $password }, async (values) => {
  return signIn(values)
})
const readForm = form({ $email }, fields => values(fields), async (values) => {
  await signIn(values)
})
`,
            errors: [inForm, inForm, inForm]
          },
          {
            name: 'should report a .catch() and the second callback of a .then() on the call',
            code: `
const [savePost] = mutation((draft: Draft) => api.savePost(draft))

savePost(draft).catch(() => $failed(true))
savePost(draft).then(() => {}, () => $failed(true))
`,
            errors: [
              {
                message: /^`savePost\(\)`, the call of a mutation, never rejects: .+ so its `\.catch\(\)` never runs\./
              },
              {
                message: /^`savePost\(\)`, the call of a mutation, never rejects: .+ so the second callback of its `\.then\(\)` never runs\./
              }
            ]
          },
          {
            name: 'should report unwrap that does not come from the kit',
            code: `
import { unwrap } from './utils'

const [savePost] = mutation((draft: Draft) => api.savePost(draft))
const save = async () => {
  try {
    await unwrap(savePost($draft()))
  } catch {
    $failed(true)
  }
}
`,
            errors: [inTry]
          },
          {
            name: 'should report form under an alias and through a namespace',
            code: `
import { form as createForm } from '@nano_kit/form'
import * as forms from '@nano_kit/form'

const [signIn] = mutation((credentials: Credentials) => api.signIn(credentials))
const signInForm = createForm({ $email, $password }, values => signIn(values))
const signUpForm = forms.form({ $email, $password }, values => signIn(values))
`,
            errors: [inForm, inForm]
          },
          {
            name: 'should report form from a module of the app that re-exports the kit',
            code: `
import { form } from '#app/kit'

const [signIn] = mutation((credentials: Credentials) => api.signIn(credentials))
const signInForm = form({ $email, $password }, values => signIn(values))
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [inForm]
          }
        ]
      })
    })
  })
})
