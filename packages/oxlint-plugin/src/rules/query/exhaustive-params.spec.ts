import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './exhaustive-params.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const notInParams = {
  message: /^`[\w$.]+\(\)` is read in the fetcher of `(?:query|infinite|operation)` but is not in its params: .+ take the value from the arguments of the fetcher\.$/
}
const inParams = {
  message: /^`[\w$.]+\(\)` is read in the fetcher of `(?:query|infinite|operation)`, though `[\w$.]+` is in its params: .+ Instead, take the value from the arguments of the fetcher\.$/
}
const nextNotInParams = {
  message: /^`[\w$.]+\(\)` is read in `next` of `infinite` but is not in its params: .+ make the cursor from the page alone/
}
const nextInParams = {
  message: /^`[\w$.]+\(\)` is read in `next` of `infinite`, though `[\w$.]+` is in its params: .+ Instead, make the cursor from the page alone/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('query', () => {
      ruleTester.run('exhaustive-params', rule, {
        valid: [
          {
            name: 'should pass a fetcher that takes every signal from its arguments',
            code: `
export function Posts$() {
  const { query } = inject(Client$)
  const $page = signal(1)
  const $tag = signal<string | null>(null)
  const [$posts] = query(PostsKey, [$page, $tag], (page, tag) => PostsService.list(page, tag))

  return { $page, $tag, $posts }
}
`
          },
          {
            name: 'should pass a nested callback, which runs later and may check the current state',
            code: `
const [load] = operation(SaveKey, [$id], (id, ctx) => {
  onError(ctx, () => {
    if ($page() === 1) {
      showError()
    }
  })

  return save(id)
})
`
          },
          {
            name: 'should pass any function nested in the fetcher, as only the own body of the fetcher is looked at',
            code: `
const [$posts] = query(PostsKey, [$page], async page => {
  const posts = await list(page)

  return posts.filter(post => post.tag === $tag())
})
`
          },
          {
            name: 'should pass a signal called with arguments, which is not a read',
            code: `
const [$post] = query(PostKey, [$id], async (id) => {
  const post = await PostsService.get(id)

  $lastLoaded(post.id)

  return post
})
`
          },
          {
            name: 'should pass an accessor in the params, which the key follows',
            code: `
const [$results] = query(SearchKey, [() => $search().trim()], search => SearchService.find(search))
`
          },
          {
            name: 'should pass a mutation, which has no cache key',
            code: `
const [savePost] = mutation(async (draft) => PostsService.save(draft, $userId()))
`
          },
          {
            name: 'should pass reads it cannot see: a fetcher passed by reference and a read through $get',
            code: `
const fetchPosts = (page: number) => PostsService.list(page, $tag())
const [$posts] = query(PostsKey, [$page], fetchPosts)
const [$feed] = query(FeedKey, [$page], page => FeedService.list(page, $get($tag)))
`
          },
          {
            name: 'should pass a function that is not after the params',
            code: `
const [$posts] = query(PostsKey, [$page], page => PostsService.list(page), [
  onEveryError(() => $page())
])
const results = query(() => $search())
`
          }
        ],
        invalid: [
          {
            name: 'should report a signal that is not in the params',
            code: `
export function Posts$() {
  const { query } = inject(Client$)
  const $page = signal(1)
  const $tag = signal<string | null>(null)
  /* $tag is not in the key: a new tag neither refetches nor gets its own entry */
  const [$posts] = query(PostsKey, [$page], page => PostsService.list(page, $tag()))

  return { $page, $tag, $posts }
}
`,
            errors: [
              {
                ...notInParams,
                line: 7
              }
            ]
          },
          {
            name: 'should report a signal of the params read as it is, with the hint to take the argument',
            code: `
const [$posts] = query(PostsKey, [$page], async (page) => {
  await delay()

  return PostsService.list($page())
})
const [$post] = query(PostKey, [required($id)], () => PostsService.get($id()))
`,
            errors: [inParams, inParams]
          },
          {
            name: 'should look for the signal in params kept in a const of the file',
            code: `
const params = [$page, $tag] as const
const [$posts] = query(PostsKey, params, async (page, tag) => {
  await delay()

  return PostsService.list($page(), tag, $sort())
})
`,
            errors: [inParams, notInParams]
          },
          {
            name: 'should report a read in next of infinite, in and out of the params',
            code: `
const [fetchNext, $feed] = infinite(
  FeedKey,
  [$tag, $size],
  last => (last.items.length < $size() ? null : last.cursor + $step()),
  (tag, size, cursor) => FeedService.list(tag, size, cursor)
)
`,
            errors: [nextInParams, nextNotInParams]
          },
          {
            name: 'should report a read in the fetcher of infinite',
            code: `
const [fetchNext, $feed] = infinite(FeedKey, [$tag], last => last.next, (tag, cursor) => FeedService.list($tag(), cursor))
`,
            errors: [inParams]
          },
          {
            name: 'should report a method of a client and a signal of an object',
            code: `
const [build] = client.operation(ReportKey, [$from], async (from) => ReportsService.build(from, $to()))
const [$posts] = client.query(PostsKey, [$page], page => PostsService.list(page, filters.$tag()))
`,
            errors: [
              notInParams,
              {
                message: /^`filters\.\$tag\(\)` is read in the fetcher of `query` but is not in its params: .+ Add `filters\.\$tag` to the params/
              }
            ]
          },
          {
            name: 'should report a snapshot of the shown data, which a disable comment with the reason is for',
            code: `
const [$insights] = query(InsightsKey, [required($gardenId), $range], (gardenId, range, ctx) => {
  const shown = $insights()

  if (shown && shown.range !== range) {
    onError(ctx, () => showRange(gardenId, shown.range))
  }

  return InsightsService.get(gardenId, range)
})
`,
            errors: [
              {
                ...notInParams,
                line: 3
              }
            ]
          }
        ]
      })
    })
  })
})
