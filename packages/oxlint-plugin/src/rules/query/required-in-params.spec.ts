import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './required-in-params.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const error = {
  message: /^`[^`]+` is used outside the params of a query: without a value it gives an internal mark instead of `undefined`, .+ Put `required\(\)` right into the params array of `query`, `infinite` or `operation`, and read the signal itself everywhere else\.$/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('query', () => {
      ruleTester.run('required-in-params', rule, {
        valid: [
          {
            name: 'should pass required() in the params, and the signal itself read elsewhere',
            code: `
import { required } from '@nano_kit/query'

const $postId = signal<number | undefined>(undefined)
const [$post] = query(PostKey, [required($postId)], fetchPost)
const $hasPost = computed(() => $postId() !== undefined)
`
          },
          {
            name: 'should pass required() in the params of every method, of a client too',
            code: `
import { required } from '@nano_kit/query'

const [fetchNext, $posts] = infinite(PostsKey, [required($authorId), $page] as const, last => last.next, fetchPosts)
const [load] = operation(PostKey, [required($postId)], fetchPost)
const [$comments] = client.query(CommentsKey, [required($postId)] satisfies Params, fetchComments)
`
          },
          {
            name: 'should pass params kept in a const that goes to the params',
            code: `
import { required } from '@nano_kit/query'

const params = [required($postId)]
const [$post] = query(PostKey, params, fetchPost)
const shared = [required($gardenId), $page] as const
const [$plants] = query(PlantsKey, shared, fetchPlants)
const [fetchNext, $posts] = infinite(PostsKey, shared, last => last.next, fetchPosts)
`
          },
          {
            name: 'should pass the validator of a form, which has the same name',
            code: `
import { field, form, required } from '@nano_kit/form'

const signIn = form({ email: field('', [required()]) }, async () => {})
`
          },
          {
            name: 'should pass required that does not come from the kit',
            code: `
import { required } from './params'

const $requiredId = required($postId)
`
          },
          {
            name: 'should pass required from a module of the app that re-exports the kit, as it may be the validator of the form',
            code: `
import { required } from '#app/kit'

const $requiredId = required($postId)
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
            name: 'should report required() kept in a variable and read past the params',
            code: `
import { required } from '@nano_kit/query'

const $postId = signal<number | undefined>(undefined)
const $requiredId = required($postId)
const [$post] = query(PostKey, [$requiredId], fetchPost)
/* Without a value it reads an internal mark, not undefined */
const $hasPost = computed(() => $requiredId() !== undefined)
`,
            errors: [
              {
                ...error,
                line: 5
              }
            ]
          },
          {
            name: 'should report required() read in a computed',
            code: `
import { required } from '@nano_kit/query'

const $hasPost = computed(() => required($postId)() !== undefined)
`,
            errors: [error]
          },
          {
            name: 'should report required() in an array that is not the params',
            code: `
import { required } from '@nano_kit/query'

const ids = [required($postId)]
const $first = computed(() => ids[0]())
const [$post] = query(PostKey, [$postId], fetchPost, [required($postId)])
`,
            errors: [error, error]
          },
          {
            name: 'should report params kept in a let, which it does not follow',
            code: `
import { required } from '@nano_kit/query'

let params = [required($postId)]
const [$post] = query(PostKey, params, fetchPost)
`,
            errors: [error]
          },
          {
            name: 'should report required under an alias and through a namespace',
            code: `
import { required as must } from '@nano_kit/query'
import * as kit from '@nano_kit/query'

const $requiredId = must($postId)
const $requiredSlug = kit.required($slug)
`,
            errors: [
              {
                message: /^`must\(\$postId\)` is used outside the params of a query/
              },
              {
                message: /^`kit\.required\(\$slug\)` is used outside the params of a query/
              }
            ]
          }
        ]
      })
    })
  })
})
