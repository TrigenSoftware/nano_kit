import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './server-exports.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const error = {
  message: /^`(?:Stores|StatusCode|Cache)\$` ships to the browser with everything it imports/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('ssr', () => {
      ruleTester.run('server-exports', rule, {
        valid: [
          {
            name: 'should pass a page module that exports its component as the default',
            filename: 'Post.tsx',
            code: `
/* pages/Post/Post.tsx */
export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export default function Post() {
  /* ... */
}
`
          },
          {
            name: 'should pass a module that re-exports the default of the page',
            code: `
/* pages/Post/index.ts */
export * from './Post'
export { default } from './Post'
`
          },
          {
            name: 'should pass the index of a page split from its default, as the report falls on the module of the page',
            code: `
/* pages/Post/index.ts */
export * from './Post'
export { Post as default } from './Post'
`
          },
          {
            name: 'should pass a default export that is a statement of its own',
            filename: 'Post.tsx',
            code: `
export function Stores$() {
  return []
}

export function Post() {
  return null
}

export default Post
`
          },
          {
            name: 'should pass a default export given by a specifier',
            filename: 'Post.tsx',
            code: `
export function StatusCode$() {
  return undefined
}

function Post() {
  return null
}

export { Post, Post as default }
`
          },
          {
            name: 'should pass a module of stores without a component, as Next keeps beside its page',
            code: `
/* app/posts/[id]/page.stores.ts */
import type { Post } from './types'

export type PostData = Post

export interface PostProps {
  id: string
}

export function Stores$() {
  return []
}
`
          },
          {
            name: 'should pass a store named Cache$ and a fragment with Stores$ and Head$ only',
            code: `
export function Cache$() {
  return {}
}

export function Stores$() {
  return []
}

export function Head$() {
  return []
}
`
          },
          {
            name: 'should pass types in PascalCase, which are not a component',
            code: `
import type { PostProps } from './Post'

interface PostData {
  title: string
}

enum PostKind {
  Draft,
  Published
}

export type { PostProps }
export type { PostState } from './types'
export { type PostRef } from './types'
export { PostData }
export { PostKind }

export function Stores$() {
  return []
}
`
          },
          {
            name: 'should pass a block, whose stores are named by the block',
            filename: 'PostFacts.tsx',
            code: `
export function PostFactsStores$() {
  const { $facts } = inject(PostFacts$)

  return [$facts]
}

export function PostFacts() {
  return null
}
`
          },
          {
            name: 'should pass a .svelte file, whose default export is the component itself',
            filename: 'Post.svelte',
            code: `
export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export { default as PostCard } from './PostCard.svelte'
`
          }
        ],
        invalid: [
          {
            name: 'should report a page module that exports its component by name without a default export',
            filename: 'Post.tsx',
            code: `
/* pages/Post/Post.tsx */
export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export function Post() {
  /* ... */
}
`,
            errors: [
              {
                message: '`Stores$` ships to the browser with everything it imports: the SSR plugin strips server exports only from a page module with a default export, and this module exports its component `Post` by name. Export `Post` as the default of this module.'
              }
            ]
          },
          {
            name: 'should report every server export of the page: declared as constants, and re-exported by name',
            filename: 'Post.tsx',
            code: `
export { Stores$ } from './Post.stores'

export const StatusCode$ = () => undefined

export const Cache$ = function () {
  return []
}

export function PostPage() {
  return null
}
`,
            errors: [
              error,
              error,
              error
            ]
          },
          {
            name: 'should report a page of nanoviews split from its default',
            code: `
import { component$ } from 'nanoviews'

export function StatusCode$() {
  return undefined
}

export const Post = component$(() => null)
`,
            errors: [error]
          },
          {
            name: 'should report a component exported by a specifier',
            filename: 'Post.tsx',
            code: `
export function Stores$() {
  return []
}

function Post() {
  return null
}

export { Post }
`,
            errors: [error]
          },
          {
            name: 'should report a component re-exported from another module',
            code: `
export function Stores$() {
  return []
}

export { default as Post } from './Post'
`,
            errors: [error]
          },
          {
            name: 'should report a block that names its function exactly Stores$, which it cannot tell from a page',
            filename: 'PostFacts.tsx',
            code: `
export function Stores$() {
  const { $facts } = inject(PostFacts$)

  return [$facts]
}

export function PostFacts() {
  return null
}
`,
            errors: [error]
          }
        ]
      })
    })
  })
})
