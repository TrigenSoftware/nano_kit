import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf,
  beforeEach,
  afterEach
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type EntityCapture,
  type InfinitePages,
  cacheTime,
  client,
  dedupe,
  eachKeyBuilder,
  entities,
  entity,
  infinites,
  mapPages,
  mutations,
  onError,
  onSuccess,
  operations,
  queryKey,
  required
} from '../index.js'
import {
  cacheKeys,
  unmount
} from '../client.mock.js'

interface Author {
  id: number
  name: string
}

interface Post {
  id: number
  title: string
  author?: Author | null
}

interface Tag {
  slug: string
  posts: number
}

const PostEntity = entity<Post>('post')
const AuthorEntity = entity<Author>('author')
const TagEntity = entity<Tag>('tag', tag => tag.slug)
const PostKey = queryKey<[id: number], Post | null>('entitiesPost')
const PostsKey = queryKey<[], Post[]>('entitiesPosts')
const PostPagesKey = queryKey<[], InfinitePages<Post[], number>>('entitiesPostPages')
const first: Post = {
  id: 1,
  title: 'First'
}
const second: Post = {
  id: 2,
  title: 'Second'
}
const updated: Post = {
  id: 1,
  title: 'Updated'
}
const fetchPost = (id: number): Promise<Post | null> => Promise.resolve({
  id,
  title: `Post ${id}`
})
const fetchPosts = () => Promise.resolve([first, second])
const captureList = (capture: EntityCapture, posts: Post[]) => posts.map(capture(PostEntity))

/**
 * @returns A fetcher whose requests the test answers by hand.
 */
function manualPosts() {
  const answers: ((post: Post) => void)[] = []

  return {
    answers,
    fetcher: (_id: number) => new Promise<Post | null>((resolve) => {
      answers.push(resolve)
    })
  }
}

describe('query', () => {
  describe('settings', () => {
    describe('entities', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })

      afterEach(() => {
        vi.useRealTimers()
      })

      describe('entity', () => {
        it('should give an entity the key of its identifier', () => {
          expect(PostEntity(first)).toEqual(PostEntity(1))
        })

        it('should take the identifier with the given function', () => {
          expect(TagEntity({
            slug: 'css',
            posts: 3
          })).toEqual(TagEntity('css'))
        })

        it('should give a key with the identifier as its parameter', () => {
          const key = PostEntity(first)

          expectTypeOf(key.params).toEqualTypeOf<[id: number | string]>()
          expect(key.params).toEqual([1])
        })

        it('should keep a number and a string of the same digits apart', () => {
          const { $data } = client()

          $data(PostEntity(1), first)

          expect($data(PostEntity('1'))).toBeNull()
        })

        it('should keep the entities of zero and of an empty string apart from the others', () => {
          const { $data, invalidate } = client()
          const getTitles = () => [0, '', 1].map(id => $data(PostEntity(id))?.title)

          $data(PostEntity(0), {
            id: 0,
            title: 'Zero'
          })
          $data(PostEntity(''), second)
          $data(PostEntity(1), first)

          expect(getTitles()).toEqual(['Zero', 'Second', 'First'])

          invalidate(PostEntity(0))

          expect(getTitles()).toEqual([undefined, 'Second', 'First'])

          invalidate(PostEntity(''))

          expect(getTitles()).toEqual([undefined, undefined, 'First'])
        })

        it('should keep entities of different names apart', () => {
          const { $data } = client()

          $data(PostEntity(1), first)

          expect($data(AuthorEntity(1))).toBeNull()
        })

        it('should not share a shard with a query key of the same name', () => {
          const { $data, invalidate } = client()
          const SameNameKey = queryKey<[id: number], Post>('post')

          $data(PostEntity(1), first)
          invalidate(SameNameKey)

          expect($data(PostEntity(1))).toBe(first)
        })

        it('should be a key of all its entities', () => {
          const { $data, invalidate } = client()

          $data(PostEntity(1), first)
          $data(PostEntity(2), second)
          $data(AuthorEntity(1), {
            id: 1,
            name: 'Dan'
          })
          invalidate(PostEntity)

          expect($data(PostEntity(1))).toBeNull()
          expect($data(PostEntity(2))).toBeNull()
          expect($data(AuthorEntity(1))?.name).toBe('Dan')
        })

        it('should be among the key builders', () => {
          const builders: unknown[] = []

          eachKeyBuilder(builder => builders.push(builder))

          expect(builders).toContain(PostEntity)
          expect(builders).toContain(TagEntity)
        })
      })

      describe('entities', () => {
        it('should keep the data of a query as an entity', async () => {
          const { query, $data } = client()
          const [$post] = query(PostKey, [1], fetchPost, [entities(PostEntity)])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)

          expect($post()?.title).toBe('Post 1')
          expect($data(PostEntity(1))).toEqual($post())

          off()
        })

        it('should keep the captured entities of the data', async () => {
          const { query, $data } = client()
          const [$posts] = query(PostsKey, [], fetchPosts, [entities(captureList)])
          const off = effect(() => {
            $posts()
          })

          await waitTasks($posts)

          expect($posts()).toEqual([first, second])
          expect($data(PostEntity(1))).toEqual(first)
          expect($data(PostEntity(2))).toEqual(second)

          off()
        })

        it('should type the captured data as the data of the query', () => {
          const { query } = client()

          query(PostsKey, [], fetchPosts, [
            entities((capture, posts) => {
              expectTypeOf(posts).toEqualTypeOf<Post[]>()
              expectTypeOf(posts.map(capture(PostEntity))).toEqualTypeOf<Post[]>()
              expectTypeOf(capture(PostEntity, posts[0])).toEqualTypeOf<Post>()

              return posts
            })
          ])
        })

        it('should not take the entity of other data', () => {
          const { query } = client()

          // @ts-expect-error The data is a post
          query(PostKey, [1], fetchPost, [entities(TagEntity)])
        })

        it('should show an update of an entity in every query that has brought it', async () => {
          const { query, $data } = client()
          const [$post] = query(PostKey, [1], fetchPost, [entities(PostEntity)])
          const [$posts] = query(PostsKey, [], fetchPosts, [entities(captureList)])
          const off = effect(() => {
            $post()
            $posts()
          })

          await waitTasks($post)
          await waitTasks($posts)
          $data(PostEntity(1), updated)

          expect($post()).toBe(updated)
          expect($posts()).toEqual([updated, second])

          off()
        })

        it('should show the entity another query has brought since', async () => {
          const { query } = client()
          const [$post] = query(PostKey, [1], fetchPost, [entities(PostEntity)])
          const [$posts] = query(PostsKey, [], () => Promise.resolve([updated]), [entities(captureList)])
          const offPost = effect(() => {
            $post()
          })

          await waitTasks($post)

          const offPosts = effect(() => {
            $posts()
          })

          await waitTasks($posts)

          expect($post()).toEqual(updated)

          offPost()
          offPosts()
        })

        it('should not show an update to a query that has not captured the entity', async () => {
          const { query, $data } = client()
          const [$posts] = query(PostsKey, [], fetchPosts, [
            entities((capture, [post, ...posts]) => [capture(PostEntity, post), ...posts])
          ])
          const off = effect(() => {
            $posts()
          })

          await waitTasks($posts)
          $data(PostEntity(1), updated)
          $data(PostEntity(2), {
            id: 2,
            title: 'Not shown'
          })

          expect($posts()).toEqual([updated, second])

          off()
        })

        it('should show an entity of data written by hand', () => {
          const { query, $data } = client()
          const [$posts] = query(PostsKey, [], fetchPosts, [entities(captureList)])

          $data(PostsKey(), [first])

          expect($posts()).toEqual([first])

          $data(PostEntity(1), updated)

          expect($posts()).toEqual([updated])
        })

        it('should show the data of the query again once the entity is removed', async () => {
          const { query, $data, invalidate } = client()
          const [$post] = query(PostKey, [1], () => Promise.resolve(first), [entities(PostEntity)])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)
          $data(PostEntity(1), updated)
          invalidate(PostEntity(1))

          expect($post()).toEqual(first)

          off()
        })

        it('should capture an entity inside of another one', async () => {
          const { query, $data } = client()
          const author = {
            id: 1,
            name: 'Dan'
          }
          const [$post] = query(PostKey, [1], () => Promise.resolve({
            ...first,
            author
          }), [
            entities((capture, post) => {
              const shown = capture(PostEntity, post)

              return {
                ...shown,
                author: capture(AuthorEntity, shown.author)
              }
            })
          ])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)
          $data(AuthorEntity(1), {
            id: 1,
            name: 'Daniel'
          })
          $data(PostEntity(1), post => post && {
            ...post,
            title: 'Updated'
          })

          expect($post()).toEqual({
            id: 1,
            title: 'Updated',
            author: {
              id: 1,
              name: 'Daniel'
            }
          })

          off()
        })

        it('should leave an empty value as it is', async () => {
          const { query } = client()
          const seen: unknown[] = []
          const [$post] = query(PostKey, [1], () => Promise.resolve({
            ...first,
            author: null
          }), [
            entities((capture, post) => {
              seen.push(capture(AuthorEntity, post.author), capture(AuthorEntity)(undefined))

              return post
            })
          ])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)
          $post()

          expect(new Set(seen)).toEqual(new Set([null, undefined]))

          off()
        })

        it('should not call the mapper without data', async () => {
          const { query } = client()
          const mapper = vi.fn((_capture: EntityCapture, post: Post) => post)
          const [$post] = query(PostKey, [1], () => Promise.resolve(null), [entities(mapper)])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)

          expect($post()).toBeNull()
          expect(mapper).not.toHaveBeenCalled()

          off()
        })

        it('should hand the answer as it came to the callbacks and the cache', async () => {
          const { query, $data } = client()
          const success = vi.fn()
          const [$post] = query(PostKey, [1], (_id, ctx) => {
            onSuccess(ctx, success)

            return Promise.resolve(first)
          }, [
            entities((capture, post) => ({
              ...capture(PostEntity, post),
              title: 'Mapped'
            }))
          ])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)

          expect($post()?.title).toBe('Mapped')
          expect(success.mock.calls).toEqual([[first]])
          expect($data(PostKey(1))).toBe(first)
          expect($data(PostEntity(1))).toBe(first)

          off()
        })

        it('should show the entity in the success callback', async () => {
          const { query, $data } = client()
          const seen: unknown[] = []
          const [$post] = query(PostKey, [1], (_id, ctx) => {
            onSuccess(ctx, () => seen.push($data(PostEntity(1))))

            return Promise.resolve(first)
          }, [entities(PostEntity)])
          const off = effect(() => {
            $post()
          })

          await waitTasks($post)

          expect(seen).toEqual([first])

          off()
        })

        it('should not keep the entities of an answer that a revalidation has dropped', async () => {
          const { query, revalidate, $data } = client()
          const { answers, fetcher } = manualPosts()
          const [$post] = query(PostKey, [1], fetcher, [entities(PostEntity)])
          const off = effect(() => {
            $post()
          })

          revalidate(PostKey(1))
          answers[1](updated)
          answers[0](first)
          await waitTasks($post)

          expect($data(PostEntity(1))).toBe(updated)

          off()
        })

        it('should not keep the entities of an answer whose key was invalidated', async () => {
          const { query, invalidate, $data } = client()
          const { answers, fetcher } = manualPosts()
          const [$post] = query(PostKey, [1], fetcher, [entities(PostEntity)])

          unmount(effect(() => {
            $post()
          }))
          invalidate(PostKey)
          answers[0](first)
          await waitTasks($post)

          expect($data(PostEntity(1))).toBeNull()
        })

        it('should work in an operation', async () => {
          const { operation, $data } = client(operations())
          const [execute, $post] = operation(PostKey, [1], fetchPost, [entities(PostEntity)])

          await execute()
          $data(PostEntity(1), updated)

          expect($post()).toBe(updated)
        })

        describe('in a mutation', () => {
          it('should keep the entity of its answer', async () => {
            const { query, mutation } = client(mutations())
            const [$post] = query(PostKey, [1], fetchPost, [entities(PostEntity)])
            const [mutate, $mutated] = mutation((post: Post) => Promise.resolve(post), [entities(PostEntity)])
            const off = effect(() => {
              $post()
            })

            await waitTasks($post)
            await mutate(updated)

            expect($mutated()).toBe(updated)
            expect($post()).toBe(updated)

            off()
          })

          it('should show an update of the entity in the data of the mutation', async () => {
            const { mutation, $data } = client(mutations())
            const [mutate, $mutated] = mutation((post: Post) => Promise.resolve(post), [entities(PostEntity)])

            await mutate(first)
            $data(PostEntity(1), updated)

            expect($mutated()).toBe(updated)
          })

          it('should keep the entities of every call when they overlap', async () => {
            const { mutation, $data } = client(mutations(), dedupe(false))
            const [mutate] = mutation((post: Post) => Promise.resolve(post), [entities(PostEntity)])

            await Promise.all([mutate(first), mutate(second)])

            expect($data(PostEntity(1))).toBe(first)
            expect($data(PostEntity(2))).toBe(second)
          })

          it('should keep nothing when the call fails', async () => {
            const { mutation, $data } = client(mutations())
            const [mutate] = mutation((_post: Post): Promise<Post> => Promise.reject(new Error('failed')), [
              entities(PostEntity)
            ])

            $data(PostEntity(1), first)
            await mutate(updated)

            expect($data(PostEntity(1))).toBe(first)
          })

          it('should show an optimistic update of an entity until the call fails', async () => {
            const { query, mutation, $data } = client(mutations())
            const [$posts] = query(PostsKey, [], fetchPosts, [entities(captureList)])
            const [mutate] = mutation<[post: Post], Post>((post, ctx) => {
              onError(ctx, $data(PostEntity(post), post))

              return Promise.reject(new Error('failed'))
            })
            const off = effect(() => {
              $posts()
            })

            await waitTasks($posts)

            const call = mutate(updated)

            expect($posts()).toEqual([updated, second])

            await call

            expect($posts()).toEqual([first, second])

            off()
          })
        })

        describe('in an infinite query', () => {
          const fetchPage = (cursor = 1) => Promise.resolve([
            {
              id: cursor,
              title: `Post ${cursor}`
            }
          ])
          const capturePages = entities<InfinitePages<Post[], number>>(
            (capture, pages) => mapPages(pages, page => captureList(capture, page))
          )

          it('should keep the entities of every page', async () => {
            const { infinite, $data } = client(infinites())
            const [fetchNext, $pages] = infinite(PostPagesKey, [], () => 2, fetchPage, [capturePages])
            const off = effect(() => {
              $pages()
            })

            await waitTasks($pages)
            await fetchNext()

            expect($data(PostEntity(1))?.title).toBe('Post 1')
            expect($data(PostEntity(2))?.title).toBe('Post 2')

            off()
          })

          it('should keep the updates of the loaded entities when the next page comes', async () => {
            const { infinite, $data } = client(infinites())
            const [fetchNext, $pages] = infinite(PostPagesKey, [], () => 2, fetchPage, [capturePages])
            const off = effect(() => {
              $pages()
            })

            await waitTasks($pages)
            $data(PostEntity(1), updated)
            await fetchNext()

            expect($pages()?.pages).toEqual([
              [updated],
              [
                {
                  id: 2,
                  title: 'Post 2'
                }
              ]
            ])

            off()
          })

          it('should keep the list when the next page fails', async () => {
            const { infinite } = client(infinites())
            const [fetchNext, $pages, $error] = infinite(
              PostPagesKey,
              [],
              () => 2,
              cursor => (cursor ? Promise.reject(new Error('failed')) : fetchPage()),
              [capturePages]
            )
            const off = effect(() => {
              $pages()
            })

            await waitTasks($pages)

            expect(await fetchNext()).toEqual([undefined, new Error('failed')])
            expect($error()).toBe('failed')
            expect($pages()?.pages[0][0].title).toBe('Post 1')

            off()
          })

          it('should bring every entity anew when the list is asked again', async () => {
            const { infinite, revalidate, $data } = client(infinites())
            const [fetchNext, $pages] = infinite(PostPagesKey, [], () => 2, fetchPage, [capturePages])
            const off = effect(() => {
              $pages()
            })

            await waitTasks($pages)
            await fetchNext()
            $data(PostEntity(1), updated)
            revalidate(PostPagesKey())
            await waitTasks($pages)

            expect($pages()?.pages[0][0].title).toBe('Post 1')

            off()
          })
        })

        describe('with the identifier from the parameters', () => {
          const pending = (_id: number) => new Promise<Post | null>(() => {})

          it('should show the entity while the query has no data of its own', () => {
            const { query, $data } = client()
            const [$post, , $loading] = query(PostKey, [1], pending, [
              entities(PostEntity, (params) => {
                expectTypeOf(params).toEqualTypeOf<Partial<[id: number]>>()

                return params[0]
              })
            ])
            const off = effect(() => {
              $post()
            })

            $data(PostEntity(1), first)

            expect($post()).toBe(first)
            expect($loading()).toBe(true)

            $data(PostEntity(1), updated)

            expect($post()).toBe(updated)

            off()
          })

          it('should show the entity of an identifier of zero', () => {
            const { query, $data } = client()
            const [$post] = query(PostKey, [0], pending, [entities(PostEntity, ([id]) => id)])

            $data(PostEntity(0), first)

            expect($post()).toBe(first)
          })

          it('should give way to the data of the query', async () => {
            const { query, $data } = client()
            const [$post] = query(PostKey, [1], fetchPost, [entities(PostEntity, ([id]) => id)])

            $data(PostEntity(1), first)

            const off = effect(() => {
              $post()
            })

            await waitTasks($post)

            expect($post()?.title).toBe('Post 1')

            off()
          })

          it('should show the data of the query again once the entity is removed', async () => {
            const { query, $data, invalidate } = client()
            const [$post] = query(PostKey, [1], () => Promise.resolve(first), [entities(PostEntity, ([id]) => id)])
            const off = effect(() => {
              $post()
            })

            await waitTasks($post)
            $data(PostEntity(1), updated)
            invalidate(PostEntity(1))

            expect($post()).toBe(first)

            off()
          })

          it('should keep showing the entity after the request fails', async () => {
            const { query, $data } = client()
            const [$post, $error] = query(PostKey, [1], () => Promise.reject(new Error('Not found')), [
              entities(PostEntity, ([id]) => id)
            ])

            $data(PostEntity(1), first)

            const off = effect(() => {
              $post()
            })

            await waitTasks($post)

            expect($error()).toBe('Not found')
            expect($post()).toBe(first)

            off()
          })

          it('should show nothing while a required parameter has no value', () => {
            const { query, $data } = client()
            const $id = signal<number | undefined>(undefined)
            const [$post] = query(PostKey, [required($id)], fetchPost, [entities(PostEntity, ([id]) => id)])

            $data(PostEntity(1), first)

            expect($post()).toBeNull()

            $id(1)

            expect($post()).toBe(first)
          })

          it('should keep no entity of an identifier without a value', () => {
            const [getContext, getKeys] = cacheKeys()
            const { query } = client(getContext)
            const $id = signal<number | undefined>(undefined)
            const [$undefined] = query(PostKey, [required($id)], fetchPost, [entities(PostEntity, ([id]) => id)])
            const [$null] = query(PostKey, [1], fetchPost, [entities(PostEntity, () => null)])

            expect([$undefined(), $null()]).toEqual([null, null])
            expect(getKeys(PostEntity)).toEqual([])
          })

          it('should not fit a mutation', () => {
            const { mutation } = client(mutations())

            // @ts-expect-error A mutation has no parameters of a key
            mutation(fetchPost, [entities(PostEntity, ([id]: Partial<[id: number]>) => id)])
          })
        })

        describe('with a cache time', () => {
          it('should take the entities nothing shows out of the cache once they expire', async () => {
            const [getContext, getKeys] = cacheKeys()
            const { query } = client(getContext, cacheTime(60_000))
            const $id = signal(1)
            const [$post] = query(PostKey, [$id], fetchPost, [entities(PostEntity)])
            const off = effect(() => {
              $post()
            })

            await waitTasks($post)
            $id(2)
            await waitTasks($post)

            expect(getKeys(PostEntity)).toEqual([1, 2])

            vi.advanceTimersByTime(60_000)
            $id(3)
            await waitTasks($post)

            expect(getKeys(PostEntity)).toEqual([3])

            off()
          })

          it('should keep the entities that a query shows', async () => {
            const [getContext, getKeys] = cacheKeys()
            const { query } = client(getContext, cacheTime(60_000))
            const [$post] = query(PostKey, [1], fetchPost, [entities(PostEntity)])
            const [$posts] = query(PostsKey, [], fetchPosts)
            const off = effect(() => {
              $post()
            })

            await waitTasks($post)
            vi.advanceTimersByTime(60_000)
            unmount(effect(() => {
              $posts()
            }))
            await waitTasks($posts)

            expect(getKeys(PostEntity)).toEqual([1])
            expect($post()?.title).toBe('Post 1')

            off()
          })
        })
      })
    })
  })
})
