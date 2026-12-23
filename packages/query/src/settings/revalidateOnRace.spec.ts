import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest'
import {
  effect,
  waitTasks
} from '@nano_kit/store'
import {
  type ClientSetting,
  type EntityCapture,
  type InfinitePages,
  type QueryClientContext,
  type QueryContext,
  type RequestContext,
  abort,
  cacheTime,
  client,
  dedupe,
  dedupeTime,
  entities,
  entity,
  infinites,
  mapPages,
  mutations,
  onError,
  onSuccess,
  operationKey,
  operations,
  previous,
  queryKey,
  revalidateOnRace
} from '../index.js'
import {
  manualFetcher,
  unmount
} from '../client.mock.js'

interface Post {
  id: number
  title: string
  liked: boolean
  content?: string
}

interface Draft {
  text: string
}

const ItemKey = queryKey<[id: number], string>('racedItem')
const PagesKey = queryKey<[], InfinitePages<string, number>>('racedPages')
const AnswerKey = operationKey<[], [], string>('racedAnswer')
const DraftKey = queryKey<[], Draft>('racedDraft')
const PostKey = queryKey<[id: number], Post>('racedPost')
const PostsKey = queryKey<[], Post[]>('racedPosts')
const PostPagesKey = queryKey<[], InfinitePages<Post, number>>('racedPostPages')
const FoundKey = operationKey<[], [], Post[]>('racedFound')
const PostEntity = entity<Post>('racedPost')
const captureList = (capture: EntityCapture, posts: Post[]) => posts.map(capture(PostEntity))
const first: Post = {
  id: 1,
  title: 'First',
  liked: false
}
const second: Post = {
  id: 2,
  title: 'Second',
  liked: false
}
const flush = () => new Promise(done => setTimeout(done))

/**
 * Shows an item that has loaded as `old`. The next answers and the ones to the mutations come when the test says so.
 * @param settings - The settings of the client.
 * @param querySettings - The settings of the query.
 * @returns The client along with the item, its requests, and the mutations that write it.
 */
async function showItem(
  settings: ClientSetting<QueryClientContext>[] = [revalidateOnRace()],
  querySettings?: ClientSetting<QueryClientContext<[id: number], string>>[]
) {
  const api = client(mutations(), ...settings)
  const { requests, fetcher } = manualFetcher()
  const { requests: saves, fetcher: save } = manualFetcher()
  const [$item, $error] = api.query(ItemKey, [1], fetcher, querySettings)
  // Writes the item before the server has saved it
  const [update] = api.mutation((item: string, ctx: RequestContext<string>) => {
    onError(ctx, api.$data(ItemKey(1), item))

    return save(1)
  }, [dedupe(false)])
  // Writes the item once the server has saved it
  const [create] = api.mutation((item: string, ctx: RequestContext<string>) => {
    onSuccess(ctx, () => {
      api.$data(ItemKey(1), item)
    })

    return save(1)
  })
  const show = () => effect(() => {
    $item()
  })
  const off = show()

  requests[0].resolve('old')
  await waitTasks($item)

  return {
    ...api,
    $item,
    $error,
    requests,
    saves,
    update,
    create,
    show,
    off
  }
}

/**
 * Shows an item whose first answer has come while a mutation that renames it was in flight: there was nothing to rename.
 * @returns The item along with its requests and the ones of the mutation.
 */
async function showRaced() {
  const { query, mutation, $data } = client(mutations(), revalidateOnRace())
  const { requests, fetcher } = manualFetcher()
  const { requests: saves, fetcher: save } = manualFetcher()
  const [$item] = query(ItemKey, [1], fetcher)
  const [rename] = mutation(() => {
    $data(ItemKey(1), item => item && `${item} renamed`)

    return save(1)
  })
  const off = effect(() => {
    $item()
  })

  void rename()
  requests[0].resolve('item')
  await flush()

  return {
    $item,
    requests,
    saves,
    off
  }
}

/**
 * Shows a draft that its query writes to its own key as it goes, a new object every time. The chunks come when the test says so.
 * @param length - How many chunks the draft has.
 * @returns The draft along with its chunks and the function that writes the cache.
 */
function showDraft(length = 2) {
  const { query, $data } = client(revalidateOnRace())
  const { requests: chunks, fetcher: read } = manualFetcher()
  const fetcher = vi.fn(async (ctx: QueryContext<[], Draft>) => {
    let text = ''

    for (let i = 0; i < length; i++) {
      text += await read(i)
      $data(ctx, {
        text
      })
    }

    return {
      text
    }
  })
  const [$draft] = query(DraftKey, [], fetcher)
  const off = effect(() => {
    $draft()
  })

  return {
    $data,
    $draft,
    chunks,
    fetcher,
    off
  }
}

describe('query', () => {
  describe('settings', () => {
    describe('revalidateOnRace', () => {
      describe('an older answer', () => {
        it('should not overwrite what was written by hand', async () => {
          const { revalidate, $data, $item, requests, off } = await showItem()

          revalidate(ItemKey(1))
          $data(ItemKey(1), 'by hand')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('by hand')

          off()
        })

        it('should not overwrite what a mutation has written once it was over', async () => {
          const { revalidate, create, $item, requests, saves, off } = await showItem()

          revalidate(ItemKey(1))
          void create('new')
          saves[0].resolve('new')
          await flush()
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should not overwrite an optimistic update while the mutation is in flight', async () => {
          const { revalidate, update, $item, requests, off } = await showItem()

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should not overwrite it when the request was sent along with the mutation', async () => {
          const { revalidate, update, $item, requests, off } = await showItem()

          void update('new')
          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should not overwrite it when such an answer comes after the mutation is over', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem()

          void update('new')
          revalidate(ItemKey(1))
          saves[0].resolve('new')
          await flush()
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should not overwrite an empty item', async () => {
          const { revalidate, update, $item, requests, off } = await showItem()

          revalidate(ItemKey(1))
          void update('')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('')

          off()
        })

        it('should not overwrite an update of the whole shard', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const { fetcher: save } = manualFetcher()
          const [rename] = mutation(() => {
            $data(ItemKey, item => item && `${item} renamed`)

            return save(1)
          })

          revalidate(ItemKey(1))
          void rename()
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('old renamed')

          off()
        })
      })

      describe('the new request', () => {
        it('should be sent at once after a write by hand', async () => {
          const { revalidate, $data, $item, requests, off } = await showItem()

          revalidate(ItemKey(1))
          $data(ItemKey(1), 'by hand')
          requests[1].resolve('old')
          await flush()

          expect(requests).toHaveLength(3)

          requests[2].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')
          expect(requests).toHaveLength(3)

          off()
        })

        it('should not be repeated when a write has got ahead of it as well', async () => {
          const { revalidate, $data, $item, requests, off } = await showItem()

          revalidate(ItemKey(1))
          $data(ItemKey(1), 'a')
          requests[1].resolve('old')
          await flush()
          $data(ItemKey(1), 'ab')
          requests[2].resolve('a')
          await flush()

          expect($item()).toBe('ab')
          expect(requests).toHaveLength(3)

          off()
        })

        it('should be sent for the next race after such one', async () => {
          const { revalidate, $data, requests, off } = await showItem()

          for (const answer of [1, 2, 3]) {
            // The answer to the second one is not repeated
            if (answer !== 2) {
              revalidate(ItemKey(1))
            }

            $data(ItemKey(1), `by hand ${answer}`)
            requests[answer].resolve('old')
            await flush()
          }

          expect(requests).toHaveLength(5)

          off()
        })

        it('should be sent once the mutation that has written the item is over', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem()

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()

          expect(requests).toHaveLength(2)

          saves[0].resolve('new')
          await flush()

          expect(requests).toHaveLength(3)

          requests[2].resolve('newer')
          await flush()

          expect($item()).toBe('newer')
          expect(requests).toHaveLength(3)

          off()
        })

        it('should be sent at once when the mutation is over already', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem()

          revalidate(ItemKey(1))
          void update('new')
          saves[0].resolve('new')
          await flush()

          expect(requests).toHaveLength(2)

          requests[1].resolve('old')
          await flush()

          expect(requests).toHaveLength(3)
          expect($item()).toBe('new')

          off()
        })

        it('should be the only one for all the mutations that overlap', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem()

          revalidate(ItemKey(1))
          void update('a')
          void update('ab')
          void update('abc')
          requests[1].resolve('old')
          await flush()
          saves[0].resolve('a')
          await flush()
          saves[1].resolve('ab')
          await flush()

          expect(requests).toHaveLength(2)

          saves[2].resolve('abc')
          await flush()

          expect(requests).toHaveLength(3)
          expect($item()).toBe('abc')

          off()
        })

        it('should be sent as soon as the mutation is aborted', async () => {
          const { revalidate, update, requests, off } = await showItem()
          const call = update('new')

          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect(requests).toHaveLength(2)

          abort(call)
          await flush()

          expect(requests).toHaveLength(3)

          off()
        })

        it('should wait for the mutation in flight when one that is over is aborted', async () => {
          const { revalidate, update, requests, saves, off } = await showItem()
          const call = update('a')

          void update('ab')
          saves[0].resolve('a')
          await flush()
          abort(call)
          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect(requests).toHaveLength(2)

          off()
        })

        it('should be sent after a mutation that has failed', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem()

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('from the server')
          await flush()
          saves[0].reject(new Error('failed'))
          await flush()

          expect($item()).toBe('old')

          requests[2].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')

          off()
        })

        it('should be sent after the first answer as well', async () => {
          const { $item, requests, saves, off } = await showRaced()

          saves[0].resolve('item renamed')
          await flush()
          requests[1].resolve('item renamed')
          await flush()

          expect($item()).toBe('item renamed')

          off()
        })

        it('should not be sent when no answer has raced with a mutation', async () => {
          const { update, create, $item, requests, saves, off } = await showItem()

          void update('updated')
          saves[0].resolve('updated')
          await flush()
          void create('created')
          saves[1].resolve('created')
          await flush()

          expect($item()).toBe('created')
          expect(requests).toHaveLength(1)

          off()
        })

        it('should not repeat the one the mutation sends itself', async () => {
          const { mutation, revalidate, $data, requests, off } = await showItem()
          const { requests: saves, fetcher: save } = manualFetcher()
          const [update] = mutation((item: string, ctx: RequestContext<string>) => {
            onError(ctx, $data(ItemKey(1), item))
            onSuccess(ctx, () => revalidate(ItemKey(1)))

            return save(1)
          })

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()
          saves[0].resolve('new')
          await flush()
          requests[2].resolve('new')
          await flush()

          expect(requests).toHaveLength(3)

          off()
        })

        it('should not wait for a mutation that has not written the item', async () => {
          const { mutation, revalidate, update, $item, requests, saves, off } = await showItem()
          const [upload] = mutation(manualFetcher().fetcher, [dedupe(false)])

          revalidate(ItemKey(1))
          void upload(1)
          void update('new')
          void upload(2)
          requests[1].resolve('old')
          await flush()
          saves[0].resolve('new')
          await flush()

          expect(requests).toHaveLength(3)

          requests[2].resolve('newer')
          await flush()

          expect($item()).toBe('newer')

          off()
        })

        describe('of a query that nothing shows', () => {
          beforeEach(() => {
            vi.useFakeTimers()
          })

          afterEach(() => {
            vi.useRealTimers()
          })

          it('should be sent when it is shown again', async () => {
            const { revalidate, update, $item, requests, saves, show, off } = await showItem()

            revalidate(ItemKey(1))
            void update('new')
            unmount(off)
            requests[1].resolve('old')
            await vi.advanceTimersByTimeAsync(0)
            saves[0].resolve('new')
            await vi.advanceTimersByTimeAsync(0)

            expect(requests).toHaveLength(2)

            const offShown = show()

            expect($item()).toBe('new')
            expect(requests).toHaveLength(3)

            offShown()
          })
        })

        describe('with a cache time', () => {
          beforeEach(() => {
            vi.useFakeTimers()
          })

          afterEach(() => {
            vi.useRealTimers()
          })

          it('should leave the written data on screen', async () => {
            const { revalidate, update, $item, requests, saves, off } = await showItem([
              revalidateOnRace(),
              cacheTime(10_000)
            ])

            vi.advanceTimersByTime(9000)
            revalidate(ItemKey(1))
            void update('new')
            saves[0].resolve('new')
            await vi.advanceTimersByTimeAsync(0)
            // The first answer has expired by now, the item was written since
            vi.advanceTimersByTime(2000)
            requests[1].resolve('old')
            await vi.advanceTimersByTimeAsync(0)

            expect(requests).toHaveLength(3)
            expect($item()).toBe('new')

            off()
          })
        })
      })

      describe('a write by hand around the call of a mutation', () => {
        it('should wait for the mutation when it is made right before the call', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const [save] = mutation(manualFetcher().fetcher)

          $data(ItemKey(1), 'new')
          void save(1)
          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')
          expect(requests).toHaveLength(2)

          off()
        })

        it('should not wait for another call of the mutation when it is made after its own one', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const { requests: files, fetcher: send } = manualFetcher()
          const [upload] = mutation(send, [dedupe(false)])
          const save = async () => {
            const [item] = await upload(1) || []

            $data(ItemKey(1), item!)
          }

          void save()
          void upload(2)
          files[0].resolve('new')
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')

          off()
        })

        it('should not wait for the mutation when it was made earlier', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const [save] = mutation(manualFetcher().fetcher)

          $data(ItemKey(1), 'by hand')
          await flush()
          void save(1)
          revalidate(ItemKey(1))
          requests[1].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')

          off()
        })
      })

      describe('what a mutation writes after an await', () => {
        /**
         * Shows an item along with a mutation that writes it once what it waits for has come.
         * @param wait - What the mutation waits for.
         * @returns The client along with the item, its requests, the mutation and its requests.
         */
        async function showRenamed(wait: (ctx: RequestContext<string>) => Promise<unknown> | undefined) {
          const api = await showItem()
          const { requests: saves, fetcher: save } = manualFetcher()
          const [rename] = api.mutation(async (item: string, ctx: RequestContext<string>) => {
            await wait(ctx)
            onError(ctx, api.$data(ItemKey(1), item))

            return save(1)
          }, [dedupe(false)])

          return {
            ...api,
            saves,
            rename
          }
        }

        it('should wait for the mutation when its undo is given to `onError`', async () => {
          const { revalidate, rename, $item, requests, saves, off } = await showRenamed(flush)

          void rename('new')
          await flush()
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')
          expect(requests).toHaveLength(2)

          saves[0].resolve('new')
          await flush()

          expect(requests).toHaveLength(3)

          off()
        })

        it('should wait for the mutation when it goes after the previous one', async () => {
          const { revalidate, rename, $item, requests, saves, off } = await showRenamed(previous)

          void rename('a')
          await flush()
          void rename('ab')
          saves[0].resolve('a')
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('a')
          await flush()

          expect($item()).toBe('ab')
          expect(requests).toHaveLength(2)

          off()
        })

        it('should wait for the mutation when there is no previous one to go after', async () => {
          const { revalidate, rename, $item, requests, off } = await showRenamed(previous)

          void rename('new')
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should be taken for a write by hand otherwise, and the item is revalidated at once', async () => {
          const { mutation, revalidate, $data, requests, off } = await showItem()
          const { requests: steps, fetcher: step } = manualFetcher()
          const [create] = mutation(async () => {
            $data(ItemKey(1), await step(1))

            // The item is on the server by now
            return step(2)
          })

          revalidate(ItemKey(1))
          void create()
          steps[0].resolve('new')
          await flush()
          requests[1].resolve('old')
          await flush()

          expect(requests).toHaveLength(3)

          off()
        })
      })

      describe('an answer that is not older', () => {
        it('should be taken when its request was sent after the mutation', async () => {
          const { mutation, revalidate, update, $item, requests, saves, off } = await showItem()
          const { requests: others, fetcher: saveOther } = manualFetcher()
          const [updateOther] = mutation(saveOther)

          void update('new')
          saves[0].resolve('new')
          await flush()
          revalidate(ItemKey(1))
          // One more mutation is over while the answer is on its way, and it has written nothing here
          void updateOther(1)
          others[0].resolve('other')
          await flush()
          requests[1].resolve('newer')
          await flush()

          expect($item()).toBe('newer')
          expect(requests).toHaveLength(2)

          off()
        })

        it('should be taken when there was nothing to write over', async () => {
          const { $item, off } = await showRaced()

          expect($item()).toBe('item')

          off()
        })

        it('should be taken when the query has written to its own key as it went', async () => {
          const { $draft, chunks, fetcher, off } = showDraft()

          chunks[0].resolve('a')
          await flush()

          expect($draft()).toEqual({
            text: 'a'
          })

          chunks[1].resolve('b')
          await flush()

          expect($draft()).toEqual({
            text: 'ab'
          })
          expect(fetcher).toHaveBeenCalledTimes(1)

          off()
        })

        it('should be taken when it is the answer to an operation', async () => {
          const { operation, mutation, $data } = client(mutations(), operations(), revalidateOnRace())
          const { requests, fetcher } = manualFetcher()
          const { fetcher: save } = manualFetcher()
          const [generate, $answer] = operation(AnswerKey, [], () => fetcher(1))
          const [update] = mutation(() => {
            $data(AnswerKey(), 'edited')

            return save(1)
          })

          void generate()
          void update()
          requests[0].resolve('generated')
          await flush()

          expect($answer()).toBe('generated')
        })

        it('should be taken as it comes when it is of an operation', async () => {
          const { operation, $data } = client(operations(), revalidateOnRace())
          const { requests: chunks, fetcher: read } = manualFetcher()
          const [generate, $answer] = operation(AnswerKey, [], async (ctx) => {
            $data(ctx, await read(1))

            return read(2)
          })

          void generate()
          $data(AnswerKey(), 'edited')
          chunks[0].resolve('gen')
          await flush()

          expect($answer()).toBe('gen')
        })

        it('should show the error of a request that has raced', async () => {
          const { revalidate, update, $item, $error, requests, saves, off } = await showItem()

          revalidate(ItemKey(1))
          void update('new')
          requests[1].reject(new Error('failed'))
          await flush()
          saves[0].resolve('new')
          await flush()

          expect([$item(), $error()]).toEqual(['new', 'failed'])
          expect(requests).toHaveLength(2)

          off()
        })

        it('should be taken after a mutation that has thrown before it was sent', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const [update] = mutation((): Promise<string> => {
            $data(ItemKey(1), 'new')

            throw new Error('not sent')
          })

          expect(() => update()).toThrow('not sent')

          revalidate(ItemKey(1))
          requests[1].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')

          off()
        })

        it('should be taken after a mutation that was aborted, even if it never settles', async () => {
          const { revalidate, update, $item, requests, off } = await showItem()

          abort(update('new'))
          revalidate(ItemKey(1))
          requests[1].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')

          off()
        })

        it('should be taken when an aborted mutation has settled meanwhile', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem()

          abort(update('new'))
          revalidate(ItemKey(1))
          saves[0].resolve('new')
          await flush()
          requests[1].resolve('from the server')
          await flush()

          expect($item()).toBe('from the server')

          off()
        })
      })

      describe('an older request that goes on writing to its own key', () => {
        it('should not overwrite what was written by hand', async () => {
          const { $data, $draft, chunks, off } = showDraft()

          chunks[0].resolve('a')
          await flush()
          $data(DraftKey(), {
            text: 'by hand'
          })
          chunks[1].resolve('b')
          await flush()

          expect($draft()).toEqual({
            text: 'by hand'
          })

          off()
        })

        it('should be replaced once', async () => {
          const { $data, chunks, fetcher, off } = showDraft(3)

          chunks[0].resolve('a')
          await flush()
          $data(DraftKey(), {
            text: 'by hand'
          })
          chunks[1].resolve('b')
          await flush()
          // The first chunk of the new request and the last one of the older
          chunks[2].resolve('a')
          chunks[3].resolve('c')
          await flush()

          expect(fetcher).toHaveBeenCalledTimes(2)

          off()
        })
      })

      describe('mutations that overlap', () => {
        it('should keep the writes of both when the later one is over first', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const { requests: saves, fetcher: save } = manualFetcher()
          const [addTag] = mutation((tag: string) => {
            $data(ItemKey(1), item => `${item} ${tag}`)

            return save(1)
          }, [dedupe(false)])

          void addTag('#a')
          void addTag('#b')
          saves[1].resolve('')
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('old #b')
          await flush()

          expect($item()).toBe('old #a #b')

          off()
        })

        it('should keep what one writes after an await while a later one is over already', async () => {
          const { mutation, revalidate, $data, $item, requests, off } = await showItem()
          const { requests: saves, fetcher: save } = manualFetcher()
          const { requests: others, fetcher: saveOther } = manualFetcher()
          const [update] = mutation(async () => {
            const item = await save(1)

            $data(ItemKey(1), item)

            return item
          })
          const [updateOther] = mutation(saveOther)

          void update()
          void updateOther(2)
          others[0].resolve('other')
          await flush()
          revalidate(ItemKey(1))
          saves[0].resolve('new')
          await flush()
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })
      })

      describe('entities', () => {
        /**
         * Shows a list of posts that has loaded. Likes are answered when the test says so.
         * @returns The client along with the list, the requests of both, and the mutation that likes the first post.
         */
        async function showPosts() {
          const api = client(mutations(), operations(), revalidateOnRace(), dedupeTime(0))
          const { requests, fetcher } = manualFetcher<Post[]>()
          const { requests: likes, fetcher: sendLike } = manualFetcher<Post>()
          const [$posts] = api.query(PostsKey, [], () => fetcher(0), [entities(captureList)])
          const [like] = api.mutation((ctx: RequestContext<Post>) => {
            onError(ctx, api.$data(PostEntity(1), post => post && {
              ...post,
              liked: true
            }))

            return sendLike(1)
          }, [entities(PostEntity)])
          const off = effect(() => {
            $posts()
          })

          requests[0].resolve([first, second])
          await flush()

          return {
            ...api,
            $posts,
            requests,
            likes,
            like,
            off
          }
        }

        it('should keep the written one and take the rest of the list', async () => {
          const { revalidate, $posts, requests, like, off } = await showPosts()

          revalidate(PostsKey())
          void like()
          requests[1].resolve([
            first,
            {
              ...second,
              title: 'Renamed'
            }
          ])
          await flush()

          expect($posts()).toEqual([
            {
              ...first,
              liked: true
            },
            {
              ...second,
              title: 'Renamed'
            }
          ])

          off()
        })

        it('should keep the one written by hand and revalidate the list at once', async () => {
          const { revalidate, $data, $posts, requests, off } = await showPosts()

          revalidate(PostsKey())
          $data(PostEntity(1), {
            ...first,
            title: 'By hand'
          })
          requests[1].resolve([first, second])
          await flush()

          expect($posts()?.[0].title).toBe('By hand')
          expect(requests).toHaveLength(3)

          off()
        })

        it('should revalidate the list once the mutation is over', async () => {
          const { revalidate, requests, likes, like, off } = await showPosts()

          revalidate(PostsKey())
          void like()
          requests[1].resolve([first, second])
          await flush()

          expect(requests).toHaveLength(2)

          likes[0].resolve({
            ...first,
            liked: true
          })
          await flush()

          expect(requests).toHaveLength(3)

          off()
        })

        it('should take the fields that the written one lacks', async () => {
          const { query, like, off } = await showPosts()
          const { requests, fetcher } = manualFetcher<Post>()
          const [$post] = query(PostKey, [1], fetcher, [entities(PostEntity)])
          const offPost = effect(() => {
            $post()
          })

          void like()
          requests[0].resolve({
            ...first,
            content: 'Text'
          })
          await flush()

          expect($post()).toEqual({
            ...first,
            liked: true,
            content: 'Text'
          })

          off()
          offPost()
        })

        it('should keep the written one when it comes in the answer to an operation', async () => {
          const { operation, $posts, like, off } = await showPosts()
          const { requests, fetcher } = manualFetcher<Post[]>()
          const [search] = operation(FoundKey, [], () => fetcher(0), [entities(captureList)])

          void search()
          void like()
          requests[0].resolve([first])
          await flush()

          expect($posts()?.[0].liked).toBe(true)

          off()
        })

        it('should keep the one that a mutation has brought', async () => {
          const { mutation, revalidate, $posts, requests, off } = await showPosts()
          const { requests: saves, fetcher: save } = manualFetcher<Post>()
          const [rename] = mutation(() => save(1), [entities(PostEntity)])

          revalidate(PostsKey())
          void rename()
          saves[0].resolve({
            ...first,
            title: 'Renamed'
          })
          await flush()
          requests[1].resolve([first, second])
          await flush()

          expect($posts()?.map(post => post.title)).toEqual(['Renamed', 'Second'])

          off()
        })

        it('should show the one that the mutation has brought over its own update', async () => {
          const { $posts, likes, like, off } = await showPosts()

          void like()
          likes[0].resolve({
            ...first,
            title: 'From the server',
            liked: true
          })
          await flush()

          expect($posts()?.[0].title).toBe('From the server')

          off()
        })
      })

      describe('infinite', () => {
        /**
         * Shows two pages of a list that have loaded.
         * @returns The client along with the pages, their requests, and the mutation that marks every page.
         */
        async function showPages() {
          const api = client(mutations(), infinites(), revalidateOnRace())
          const { requests, fetcher } = manualFetcher()
          const { requests: saves, fetcher: save } = manualFetcher()
          const [fetchNext, $pages] = api.infinite(
            PagesKey,
            [],
            page => Number(page) + 1,
            cursor => fetcher(cursor || 1)
          )
          const [mark] = api.mutation(() => {
            api.$data(PagesKey(), pages => mapPages(pages, page => `${page}!`))

            return save(1)
          })
          const off = effect(() => {
            $pages()
          })

          requests[0].resolve('1')
          await flush()
          void fetchNext()
          requests[1].resolve('2')
          await flush()

          return {
            ...api,
            $pages,
            fetchNext,
            requests,
            saves,
            mark,
            off
          }
        }

        it('should add the next page to the written ones', async () => {
          const { $pages, fetchNext, requests, mark, off } = await showPages()

          void fetchNext()
          void mark()
          requests[2].resolve('3')
          await flush()

          expect($pages()?.pages).toEqual(['1!', '2!', '3'])

          off()
        })

        it('should keep the written entity when the next page brings it', async () => {
          const { infinite, $data } = client(infinites(), revalidateOnRace())
          const { requests, fetcher } = manualFetcher<Post>()
          const [fetchNext, $pages] = infinite(
            PostPagesKey,
            [],
            page => page.id + 1,
            cursor => fetcher(cursor || 1),
            [entities((capture, pages) => mapPages(pages, capture(PostEntity)))]
          )
          const off = effect(() => {
            $pages()
          })

          requests[0].resolve(first)
          await flush()
          void fetchNext()
          $data(PostEntity(2), {
            ...second,
            liked: true
          })
          requests[1].resolve(second)
          await flush()

          expect($pages()?.pages.map(post => post.liked)).toEqual([false, true])

          off()
        })

        it('should keep the written pages when the whole list is asked again, and ask for all of them after', async () => {
          const { revalidate, $pages, requests, saves, mark, off } = await showPages()

          revalidate(PagesKey())
          requests[2].resolve('1')
          await flush()
          void mark()
          requests[3].resolve('2')
          await flush()

          expect($pages()?.pages).toEqual(['1!', '2!'])

          saves[0].resolve('')
          await flush()
          requests[4].resolve('1')
          await flush()
          requests[5].resolve('2')
          await flush()

          expect($pages()?.pages).toEqual(['1', '2'])

          off()
        })
      })

      describe('on a query', () => {
        it('should work for a query that has settings of its own', async () => {
          const { revalidate, update, $item, requests, off } = await showItem([revalidateOnRace()], [dedupeTime(1000)])

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should work when the client does not have it', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem([], [revalidateOnRace()])

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          saves[0].resolve('new')
          await flush()

          expect(requests).toHaveLength(3)

          off()
        })

        it('should leave the other queries of the client as they are', async () => {
          const { query, revalidate, update, $item, requests, off } = await showItem([])

          query(PostKey, [1], () => Promise.resolve(first), [revalidateOnRace()])
          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('old')

          off()
        })

        it('should work for a query that was created while a mutation was in flight', async () => {
          const { query, mutation, revalidate, $data } = client(mutations())
          const { requests, fetcher } = manualFetcher()
          const { requests: saves, fetcher: save } = manualFetcher()
          const [create] = mutation((ctx: RequestContext<string>) => {
            onSuccess(ctx, (item) => {
              $data(ItemKey(1), item)
            })

            return save(1)
          })

          void create()

          const [$item] = query(ItemKey, [1], fetcher, [revalidateOnRace()])
          const off = effect(() => {
            $item()
          })

          saves[0].resolve('new')
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('newer')
          await flush()

          expect($item()).toBe('newer')

          off()
        })

        it('should wait for the mutation in flight when one more query that has it is created', async () => {
          const { query, mutation, revalidate, $data, $item, requests, off } = await showItem([], [revalidateOnRace()])
          const [rename] = mutation(async (ctx: RequestContext) => {
            await Promise.resolve()
            onError(ctx, $data(ItemKey(1), 'new'))

            return new Promise(() => {})
          })

          void rename()
          query(PostKey, [1], () => Promise.resolve(first), [revalidateOnRace()])
          await flush()
          revalidate(ItemKey(1))
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('new')

          off()
        })

        it('should be turned off when the client has it', async () => {
          const { revalidate, update, $item, requests, saves, off } = await showItem(
            [revalidateOnRace()],
            [revalidateOnRace(false)]
          )

          revalidate(ItemKey(1))
          void update('new')
          requests[1].resolve('old')
          await flush()

          expect($item()).toBe('old')

          saves[0].resolve('new')
          await flush()

          expect(requests).toHaveLength(2)

          off()
        })
      })
    })
  })
})
