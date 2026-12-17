import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type QueryContext,
  type RequestContext,
  abort,
  abortPrevious,
  abortSignal,
  client,
  dedupe,
  mutations,
  onError,
  onEveryError,
  onSettled,
  onSuccess,
  previous,
  queryKey,
  stopErrorPropagation,
  unwrap
} from './index.js'

const ItemKey = queryKey<[], string>('requestItem')
const SearchKey = queryKey<[search: string], string>('requestSearch')

/** Answers never, and fails once the signal is aborted, as `fetch` does. */
function hanging(signal: AbortSignal) {
  return new Promise<string>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason as Error))
  })
}

/** Shows a query until its request settles. */
async function ask(fetcher: (ctx: QueryContext<[], string>) => Promise<string>, calls: unknown[] = []) {
  const { query } = client(onEveryError((error, stopped) => calls.push(['every error', error, stopped])))
  const [$item] = query(ItemKey, [], fetcher)
  const off = effect(() => {
    $item()
  })

  await waitTasks($item)
  off()
}

describe('query', () => {
  describe('request', () => {
    describe('onSuccess', () => {
      it('should call every callback of a success in the order they were added in', async () => {
        const calls: unknown[] = []

        await ask((ctx) => {
          onSuccess(ctx, data => calls.push(['success', data]))
          onSuccess(ctx, data => calls.push(['next success', data]))
          onSettled(ctx, (data, error) => calls.push(['settled', data, error]))
          onError(ctx, error => calls.push(['error', error]))

          return Promise.resolve('done')
        }, calls)

        expect(calls).toEqual([['settled', 'done', undefined], ['success', 'done'], ['next success', 'done']])
      })
    })

    describe('onError', () => {
      it('should call the callbacks of an error before the one of every error', async () => {
        const calls: unknown[] = []
        const error = new Error('failed')

        await ask((ctx) => {
          onSuccess(ctx, () => calls.push('success'))
          onSettled(ctx, (data, reason) => calls.push(['settled', data, reason]))
          onError(ctx, reason => calls.push(['error', reason]))

          return Promise.reject(error)
        }, calls)

        expect(calls).toEqual([
          ['settled', undefined, error],
          ['error', error],
          ['every error', error, false]
        ])
      })
    })

    describe('stopErrorPropagation', () => {
      it('should tell the callback of every error that the error is stopped', async () => {
        const calls: unknown[] = []
        const error = new Error('failed')

        await ask((ctx) => {
          onError(ctx, () => stopErrorPropagation(ctx))

          return Promise.reject(error)
        }, calls)

        expect(calls).toEqual([['every error', error, true]])
      })
    })

    describe('abortSignal', () => {
      it('should give the same signal for the same request', async () => {
        const signals: AbortSignal[] = []

        await ask((ctx) => {
          signals.push(abortSignal(ctx), abortSignal(ctx))

          return Promise.resolve('done')
        })

        expect(signals[0]).toBe(signals[1])
        expect(signals[0].aborted).toBe(false)
      })

      it('should give an aborted signal when it is taken after the abort', async () => {
        let aborted

        await ask(async (ctx) => {
          abort(ctx)
          await Promise.resolve()
          aborted = abortSignal(ctx).aborted

          return 'done'
        })

        expect(aborted).toBe(true)
      })
    })

    describe('abort', () => {
      it('should settle the request silently', async () => {
        const calls: unknown[] = []
        const { query } = client(onEveryError(() => calls.push('every error')))
        let context: QueryContext<[], string>
        const [$item, $error, $loading] = query(ItemKey, [], (ctx) => {
          context = ctx
          onSettled(ctx, () => calls.push('settled'))
          onError(ctx, () => calls.push('error'))

          return hanging(abortSignal(ctx))
        })
        const off = effect(() => {
          $item()
        })

        expect($loading()).toBe(true)

        abort(context!)
        await waitTasks($item)

        expect([$item(), $error(), $loading()]).toEqual([null, null, false])
        expect(calls).toEqual([])

        off()
      })

      it('should drop an answer that has come in spite of it', async () => {
        const calls: unknown[] = []
        const { query } = client()
        const [$item] = query(ItemKey, [], (ctx) => {
          onSuccess(ctx, () => calls.push('success'))
          abort(ctx)

          return Promise.resolve('done')
        })
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect($item()).toBe(null)
        expect(calls).toEqual([])

        off()
      })

      it('should abort a call by its promise', async () => {
        const everyError = vi.fn()
        const { mutation } = client(onEveryError(everyError), mutations())
        const [mutate, $data, $error, $loading] = mutation(
          (ctx: RequestContext<string>) => hanging(abortSignal(ctx))
        )
        const promise = mutate()

        expect($loading()).toBe(true)

        abort(promise)

        expect(await promise).toBe(undefined)
        expect([$data(), $error(), $loading()]).toEqual([null, null, false])
        expect(everyError).not.toHaveBeenCalled()
      })

      it('should do nothing for a call that has sent no request', async () => {
        const { mutation } = client(mutations())
        const [mutate, $data] = mutation(() => Promise.resolve('done'))
        const first = mutate()
        const deduped = mutate()

        abort(deduped)

        expect(await deduped).toBe(undefined)
        expect(await first).toEqual(['done', undefined])
        expect($data()).toBe('done')
      })
    })

    describe('abortPrevious', () => {
      it('should leave the first request of a query alone', async () => {
        const { query } = client()
        const [$item, $error] = query(ItemKey, [], (ctx) => {
          abortPrevious(ctx)

          return Promise.resolve('done')
        })
        const off = effect(() => {
          $item()
        })

        await waitTasks($item)

        expect($item()).toBe('done')
        expect($error()).toBe(null)

        off()
      })

      it('should abort the request of the previous key and let that key be asked again', async () => {
        const { query } = client()
        const $search = signal('mint')
        const signals: AbortSignal[] = []
        const [$found] = query(SearchKey, [$search], (search, ctx) => {
          abortPrevious(ctx)

          return signals.push(abortSignal(ctx)) > 1
            ? Promise.resolve(`found ${search}`)
            : hanging(signals[0])
        })
        const off = effect(() => {
          $found()
        })

        $search('tea')

        expect(signals.map(({ aborted }) => aborted)).toEqual([true, false])

        await waitTasks($found)

        expect($found()).toBe('found tea')

        $search('mint')
        await waitTasks($found)

        expect(signals).toHaveLength(3)
        expect($found()).toBe('found mint')

        off()
      })

      it('should do nothing once the request itself has settled', async () => {
        const { query } = client()
        const $search = signal('mint')
        const contexts: QueryContext<[string], string>[] = []
        const [$found] = query(SearchKey, [$search], (search, ctx) => (
          contexts.push(ctx) > 1
            ? Promise.resolve(`found ${search}`)
            : hanging(abortSignal(ctx))
        ))
        const off = effect(() => {
          $found()
        })

        $search('tea')
        // The first request hangs, so there is no waiting for all the tasks
        await new Promise(done => setTimeout(done))

        expect($found()).toBe('found tea')

        abortPrevious(contexts[1])

        expect(abortSignal(contexts[0]).aborted).toBe(false)

        off()
      })
    })

    describe('previous', () => {
      /**
       * @param fn - The mutator.
       * @returns A mutation whose calls wait for the one before, and what they have got of it.
       */
      function queue(fn: (title: string, ctx: RequestContext<string>) => Promise<string>) {
        const { mutation } = client(mutations())
        const outcomes: unknown[] = []
        const [save] = mutation(async (title: string, ctx: RequestContext<string>) => {
          outcomes.push(await previous(ctx))

          return fn(title, ctx)
        }, [dedupe(false)])

        return {
          outcomes,
          save
        }
      }

      it('should give nothing to the first request', async () => {
        const { outcomes, save } = queue(title => Promise.resolve(title))

        await save('Mint')

        expect(outcomes).toEqual([undefined])
      })

      it('should run the calls of a mutation one after another', async () => {
        const calls: string[] = []
        const { outcomes, save } = queue(async (title) => {
          calls.push(`start ${title}`)
          await new Promise(resolve => setTimeout(resolve, title === 'Mint' ? 10 : 0))
          calls.push(`end ${title}`)

          return title
        })

        await Promise.all([save('Mint'), save('Basil')])

        expect(calls).toEqual(['start Mint', 'end Mint', 'start Basil', 'end Basil'])
        expect(outcomes).toEqual([undefined, ['Mint', undefined]])
      })

      it('should resolve with the error of a request that has failed', async () => {
        const failure = new Error('failed')
        const { outcomes, save } = queue(title => (title === 'Mint' ? Promise.reject(failure) : Promise.resolve(title)))

        await Promise.all([save('Mint'), save('Basil')])

        expect(outcomes).toEqual([undefined, [undefined, failure]])
      })

      it('should resolve with nothing when the request was aborted', async () => {
        const { outcomes, save } = queue(title => Promise.resolve(title))
        const first = save('Mint')

        abort(first)
        await Promise.all([first, save('Basil')])

        expect(outcomes).toEqual([undefined, undefined])
      })

      it('should give the outcome of a request that has settled already', async () => {
        const { outcomes, save } = queue(title => Promise.resolve(title))

        await save('Mint')
        await save('Basil')

        expect(outcomes).toEqual([undefined, ['Mint', undefined]])
      })

      it('should wait for the request of the key a query has shown before', async () => {
        const { query } = client()
        const $search = signal('mint')
        const outcomes: unknown[] = []
        const [$found] = query(SearchKey, [$search], async (search, ctx) => {
          outcomes.push(await previous(ctx))

          return `found ${search}`
        })
        const off = effect(() => {
          $found()
        })

        $search('tea')
        await waitTasks($found)

        expect(outcomes).toEqual([undefined, ['found mint', undefined]])

        off()
      })

      it('should give nothing once the request itself has settled', async () => {
        const { mutation } = client(mutations())
        const contexts: RequestContext<string>[] = []
        const [save] = mutation((title: string, ctx: RequestContext<string>) => {
          contexts.push(ctx)

          return Promise.resolve(title)
        })

        await save('Mint')
        await save('Basil')

        expect(previous(contexts[1])).toBeUndefined()
      })
    })

    describe('unwrap', () => {
      const refusal = new Error('TITLE_TAKEN')

      it('should give the data of a request that has succeeded', async () => {
        const { mutation } = client(mutations())
        const [save] = mutation((title: string) => Promise.resolve(title))

        await expect(unwrap(save('Mint'))).resolves.toBe('Mint')
      })

      it('should give data that is falsy', async () => {
        const { mutation } = client(mutations())
        const [count] = mutation(() => Promise.resolve(0))

        await expect(unwrap(count())).resolves.toBe(0)
      })

      it('should throw the error a request has failed with', async () => {
        const { mutation } = client(mutations())
        const [save] = mutation((_title: string) => Promise.reject(refusal))

        await expect(unwrap(save('Mint'))).rejects.toBe(refusal)
      })

      it('should give nothing for a call that has sent no request', async () => {
        const { mutation } = client(mutations())
        const [save] = mutation((title: string) => Promise.resolve(title))

        void save('Mint')

        // Deduped: the first request is still going
        await expect(unwrap(save('Basil'))).resolves.toBeUndefined()
      })

      it('should give nothing when the request was aborted', async () => {
        const { mutation } = client(mutations())
        const [save] = mutation((_title: string) => Promise.reject(refusal))
        const request = save('Mint')

        abort(request)

        await expect(unwrap(request)).resolves.toBeUndefined()
      })

      it('should infer the type of the data', () => {
        const { mutation } = client(mutations())
        const [save] = mutation((title: string) => Promise.resolve(title))

        expectTypeOf(unwrap(save('Mint'))).toEqualTypeOf<Promise<string | undefined>>()
      })
    })
  })
})
