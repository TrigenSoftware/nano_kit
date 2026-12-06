import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './previous-needs-dedupe.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const error = {
  message: /^`previous\(ctx\)` in the fetcher of `(?:mutation|operation)` without `dedupe\(false\)`/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('query', () => {
      ruleTester.run('previous-needs-dedupe', rule, {
        valid: [
          {
            name: 'should pass a mutation with dedupe(false)',
            code: `
import { dedupe, previous } from '@nano_kit/query'

const [savePost] = mutation<[params: UpdatePostParams], Post>(
  async (params, ctx) => {
    await previous(ctx)

    return PostsService.update(params)
  },
  [dedupe(false)]
)
`
          },
          {
            name: 'should pass a query, which never drops a request for new parameters',
            code: `
import { previous } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], async (id, ctx) => {
  await previous(ctx)

  return PostsService.get(id)
})
`
          },
          {
            name: 'should pass settings it cannot see',
            code: `
import { previous } from '@nano_kit/query'

const [save] = mutation(async (params, ctx) => {
  await previous(ctx)

  return PostsService.update(params)
}, settings)
const [send] = mutation(async (params, ctx) => {
  await previous(ctx)

  return PostsService.send(params)
}, [...settings])
`
          },
          {
            name: 'should pass previous of the store, which follows a signal',
            code: `
import { previous } from '@nano_kit/store'

const [save] = mutation(async (params) => {
  const $before = previous($post)

  return PostsService.update(params)
})
`
          },
          {
            name: 'should pass previous from a module of the app that re-exports the kit, as it may be the one of the store',
            code: `
import { previous } from '#app/kit'

const [save] = mutation(async (params, ctx) => {
  await previous(ctx)

  return PostsService.update(params)
})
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
            name: 'should report previous(ctx) in a mutation without dedupe(false)',
            code: `
import { previous } from '@nano_kit/query'

const [savePost] = mutation<[params: UpdatePostParams], Post>(
  async (params, ctx) => {
    /* A save made during a save is dropped before it gets here */
    await previous(ctx)

    return PostsService.update(params)
  }
)
`,
            errors: [error]
          },
          {
            name: 'should report previous(ctx) in an operation of a client, with other settings',
            code: `
import { dedupe, previous, retryOnError } from '@nano_kit/query'

const [$report, refresh] = client.operation(ReportKey, [], async (ctx) => {
  await previous(ctx)

  return ReportsService.build()
}, [retryOnError(3), dedupe(true)])
`,
            errors: [error]
          },
          {
            name: 'should report previous under an alias and through a namespace',
            code: `
import { previous as waitPrevious } from '@nano_kit/query'
import * as kit from '@nano_kit/query'

const [save] = mutation(async (params, ctx) => {
  await waitPrevious(ctx)

  return PostsService.update(params)
})
const [send] = mutation(async (params, ctx) => {
  await kit.previous(ctx)

  return PostsService.send(params)
})
`,
            errors: [error, error]
          }
        ]
      })
    })
  })
})
