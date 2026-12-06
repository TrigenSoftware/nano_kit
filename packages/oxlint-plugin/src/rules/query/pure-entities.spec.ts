import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './pure-entities.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const inMapper = {
  message: /^`[^`]+` is called in the mapper of `entities\(\)`, .+: a read there makes the query's data follow another signal or cache entry, .+ Keep the mapper to the fetched data and `capture`\.$/
}
const inId = {
  message: /^`[^`]+` is called in the id function of `entities\(\)`, .+: a read there makes the query's data follow another signal or cache entry, .+ Take the id from the params the function gets\.$/
}
const injectInMapper = {
  message: /^`[^`]+` is called in the mapper of `entities\(\)`, .+: there is no injection context there, so `inject` throws\./
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('query', () => {
      ruleTester.run('pure-entities', rule, {
        valid: [
          {
            name: 'should pass a mapper that only captures',
            code: `
import { entities } from '@nano_kit/query'

const [$posts] = query(PostsKey, [], fetchPosts, [
  entities((capture, page) => ({
    ...page,
    posts: page.posts.map(capture(PostEntity)),
    author: capture(UserEntity, page.author)
  }))
])
`
          },
          {
            name: 'should pass an id function that takes the id from the params',
            code: `
import { entities } from '@nano_kit/query'

const [$post] = query(PostKey, [required($postId)], fetchPost, [
  entities(PostEntity, ([postId]) => postId)
])
const [$comment] = query(CommentKey, [$postId, $commentId], fetchComment, [
  entities(CommentEntity, ([, commentId]) => commentId ?? null)
])
`
          },
          {
            name: 'should pass a mapper passed by reference, which it cannot see',
            code: `
import { entities } from '@nano_kit/query'

const mapPosts = (capture, page) => ({ ...page, author: $data(UserKey(page.authorId)) })
const [$posts] = query(PostsKey, [], fetchPosts, [entities(mapPosts)])
`
          },
          {
            name: 'should pass entities that does not come from the kit',
            code: `
import { entities } from './entities'

const [$posts] = query(PostsKey, [], fetchPosts, [
  entities((capture, page) => ({ ...page, author: $data(UserKey(page.authorId)) }))
])
`
          },
          {
            name: 'should pass an inject that does not come from the kit',
            code: `
import { entities } from '@nano_kit/query'
import { inject } from './di'

const [$posts] = query(PostsKey, [], fetchPosts, [
  entities((capture, page) => ({ ...page, posts: page.posts.map(capture(inject(PostEntity$))) }))
])
`
          }
        ],
        invalid: [
          {
            name: 'should report a read of the cache in the mapper',
            code: `
import { entities } from '@nano_kit/query'

const [$posts] = query(PostsKey, [], fetchPosts, [
  entities((capture, page) => ({
    ...page,
    posts: page.posts.map(capture(PostEntity)),
    /* The query's data now follows this cache entry */
    author: $data(UserKey(page.authorId))
  }))
])
`,
            errors: [
              {
                message: /^`\$data\(…\)` is called in the mapper of `entities\(\)`/,
                line: 9
              }
            ]
          },
          {
            name: 'should report a change of the cache and a read in a nested callback',
            code: `
import { entities } from '@nano_kit/query'

const [$feed] = query(FeedKey, [], fetchFeed, [
  entities((capture, page) => {
    revalidate(UsersKey)

    return {
      ...page,
      posts: page.posts.map(post => capture(PostEntity, { ...post, liked: $likes().includes(post.id) }))
    }
  })
])
const [$users] = query(UsersKey, [], fetchUsers, [
  entities((capture, users) => {
    client.invalidate(GroupsKey)
    session.$lastSeen(Date.now())

    return users.map(capture(UserEntity))
  })
])
`,
            errors: [
              {
                message: /^`revalidate\(…\)` is called in the mapper of `entities\(\)`/
              },
              {
                message: /^`\$likes\(\)` is called in the mapper of `entities\(\)`/
              },
              {
                message: /^`client\.invalidate\(…\)` is called in the mapper of `entities\(\)`/
              },
              {
                message: /^`session\.\$lastSeen\(…\)` is called in the mapper of `entities\(\)`/
              }
            ]
          },
          {
            name: 'should report $get in the id function',
            code: `
import { $get } from '@nano_kit/store'
import { entities } from '@nano_kit/query'

const [$post] = query(PostKey, [$id], fetchPost, [
  entities(PostEntity, ([id]) => id ?? $get($fallbackId))
])
`,
            errors: [inId]
          },
          {
            name: 'should report inject in the mapper',
            code: `
import { inject } from '@nano_kit/store'
import { entities } from '@nano_kit/query'

const [$posts] = query(PostsKey, [], fetchPosts, [
  entities((capture, page) => ({ ...page, viewer: inject(Session$).userId }))
])
`,
            errors: [injectInMapper]
          },
          {
            name: 'should report kit functions under an alias and through a namespace',
            code: `
import { $get as read, inject as use } from '@nano_kit/store'
import { entities as mapEntities } from '@nano_kit/query'
import * as kit from '@nano_kit/query'

const [$posts] = query(PostsKey, [], fetchPosts, [
  mapEntities((capture, page) => ({ ...page, size: read($size), viewer: use(Session$).userId }))
])
const [$post] = query(PostKey, [$id], fetchPost, [
  kit.entities(PostEntity, ([id]) => id ?? $fallbackId())
])
`,
            errors: [
              inMapper,
              injectInMapper,
              inId
            ]
          },
          {
            name: 'should report entities from a module of the app that re-exports the kit',
            code: `
import { entities } from '#app/kit'

const [$posts] = query(PostsKey, [], fetchPosts, [
  entities((capture, page) => ({ ...page, author: $data(UserKey(page.authorId)) }))
])
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [inMapper]
          }
        ]
      })
    })
  })
})
