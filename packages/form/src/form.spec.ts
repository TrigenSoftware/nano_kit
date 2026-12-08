import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  type ReadableSignal,
  type WritableSignal,
  computed,
  effect,
  signal
} from '@nano_kit/store'
import { field } from './field.js'
import {
  changes,
  invalid,
  passed,
  values
} from './fields.js'
import { form } from './form.js'

interface Credentials {
  email: string
  password: string
}

function required(value: string) {
  return !value.trim() && 'required' as const
}

function login() {
  return {
    $email: field<string, 'required' | 'unknown'>('', required),
    $password: field('', required)
  }
}

function garden() {
  const $type = signal<'water' | 'fruit'>('fruit')
  const byType = {
    water: {},
    fruit: {
      $ripeness: field('', required)
    }
  }

  return {
    fruit: byType.fruit,
    fields: {
      $name: field('Courtyard', required),
      links: {
        $website: field('', required)
      },
      $rows: [
        {
          $title: field('Mint', required)
        }
      ],
      // Only the fields of the chosen type
      details: computed(() => byType[$type()])
    }
  }
}

function filled() {
  const fields = login()

  fields.$email('dan@example.com')
  fields.$password('secret')

  return fields
}

describe('form', () => {
  describe('form', () => {
    it('should not call the handler while a field fails', async () => {
      const fields = login()
      const onSubmit = vi.fn()
      const [{ submit }] = form(fields, onSubmit)

      expect(await submit()).toBe(false)
      expect(onSubmit).not.toHaveBeenCalled()
      expect(fields.$email.$errors()).toEqual(['required'])
      expect(fields.$password.$errors()).toEqual(['required'])
    })

    it('should hand the values over in the shape of the fields', async () => {
      const onSubmit = vi.fn()
      const [{ submit }] = form(filled(), onSubmit)

      expect(await submit()).toBe(true)
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        email: 'dan@example.com',
        password: 'secret'
      })
    })

    it('should pass the arguments of a submit to the handler', async () => {
      const onSubmit = vi.fn((_values: unknown, _published: boolean, _note: string) => {})
      const [{ submit }] = form(filled(), onSubmit)

      await submit(true, 'first')

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.anything(), true, 'first')
    })

    it('should be submitting until the handler answers', async () => {
      const answer = Promise.withResolvers<boolean>()
      const [{ submit }, , $submitting] = form(filled(), () => answer.promise)
      const submitted = submit()

      expect($submitting()).toBe(true)

      answer.resolve(true)

      expect(await submitted).toBe(true)
      expect($submitting()).toBe(false)
    })

    it('should not be submitting for a handler that answers at once', async () => {
      const [{ submit }, , $submitting] = form(filled(), () => {})
      const fn = vi.fn()
      const stop = effect(() => {
        fn($submitting())
      })

      await submit()

      expect(fn.mock.calls).toEqual([[false]])
      stop()
    })

    it('should tell the message of what the handler has thrown', async () => {
      const [{ submit }, $error] = form(filled(), () => {
        throw new Error('INVALID_CREDENTIALS')
      })

      expect(await submit()).toBe(false)
      expect($error()).toBe('INVALID_CREDENTIALS')
    })

    it('should tell the message of what the handler has rejected with', async () => {
      const [{ submit }, $error, $submitting] = form(filled(), () => Promise.reject(new Error('INVALID_CREDENTIALS')))

      expect(await submit()).toBe(false)
      expect($error()).toBe('INVALID_CREDENTIALS')
      expect($submitting()).toBe(false)
    })

    it('should keep the error until the next attempt is over', async () => {
      const answer = Promise.withResolvers<boolean>()
      const onSubmit = vi.fn<() => Promise<unknown>>()
        .mockRejectedValueOnce(new Error('NETWORK'))
        .mockReturnValueOnce(answer.promise)
      const [{ submit }, $error] = form(filled(), onSubmit)

      await submit()

      const submitted = submit()

      expect($error()).toBe('NETWORK')

      answer.resolve(true)
      await submitted

      expect($error()).toBeNull()
    })

    it('should drop the error when the fields stop the next attempt', async () => {
      const fields = filled()
      const [{ submit }, $error] = form(fields, () => {
        throw new Error('NETWORK')
      })

      await submit()
      fields.$password('')
      await submit()

      expect($error()).toBeNull()
    })

    it('should count every attempt that is over', async () => {
      const fields = login()
      const onSubmit = vi.fn<() => Promise<unknown>>()
        .mockRejectedValueOnce(new Error('NETWORK'))
        .mockResolvedValueOnce(true)
      const [{ submit }, , , $attempt] = form(fields, onSubmit)

      expect($attempt()).toBe(0)

      // Stopped by the fields
      await submit()
      expect($attempt()).toBe(1)

      fields.$email('dan@example.com')
      fields.$password('secret')

      // Refused
      await submit()
      expect($attempt()).toBe(2)

      // Passed
      const submitted = submit()

      expect($attempt()).toBe(2)

      await submitted
      expect($attempt()).toBe(3)
    })

    it('should do nothing when it is submitted during a submit', async () => {
      const answer = Promise.withResolvers<boolean>()
      const onSubmit = vi.fn(() => answer.promise)
      const [{ submit }, , , $attempt] = form(filled(), onSubmit)
      const submitted = submit()

      expect(await submit()).toBe(false)

      answer.resolve(true)
      await submitted

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect($attempt()).toBe(1)
    })

    it('should tell false when the handler has given a field an error', async () => {
      const fields = filled()
      const [{ submit }, $error] = form(fields, () => {
        fields.$email.$errors(['unknown'])
      })

      expect(await submit()).toBe(false)
      expect($error()).toBeNull()
      expect(fields.$email.$errors()).toEqual(['unknown'])
    })

    it('should tell the errors of the fields and count the attempt at once', async () => {
      const fields = login()
      const $invalid = invalid(fields)
      const [{ submit }, , , $attempt] = form(fields, () => {})
      const fn = vi.fn()
      const stop = effect(() => {
        fn($attempt(), $invalid())
      })
      const submitted = submit()

      // A view can move focus right in the handler of the click
      expect(fn.mock.calls).toEqual([[0, undefined], [1, 'email']])

      await submitted
      stop()
    })

    it('should not subscribe the one who submits', async () => {
      const fields = login()
      const [{ submit }] = form(fields, () => {})
      const fn = vi.fn()
      const stop = effect(() => {
        fn()
        void submit()
      })

      fields.$email('dan@example.com')
      await Promise.resolve()

      expect(fn).toHaveBeenCalledTimes(1)
      stop()
    })

    it('should reset the fields and the error', async () => {
      const fields = filled()
      const [{ submit, reset }, $error, , $attempt] = form(fields, () => {
        fields.$email.$errors(['unknown'])

        throw new Error('INVALID_CREDENTIALS')
      })

      await submit()
      reset()

      expect(fields.$email()).toBe('')
      expect(fields.$password()).toBe('')
      expect(fields.$email.$errors()).toEqual([])
      expect($error()).toBeNull()
      // The count of attempts is not a state to reset
      expect($attempt()).toBe(1)
    })

    it('should drop the marks of the fields and the error, keeping the values', async () => {
      const fields = filled()
      const [{ submit, unmark }, $error, , $attempt] = form(fields, () => {
        fields.$email.$errors(['unknown'])

        throw new Error('INVALID_CREDENTIALS')
      })
      const $passed = passed(fields.$password)

      await submit()
      expect($passed()).toBe(true)

      unmark()

      expect(fields.$email()).toBe('dan@example.com')
      expect(fields.$password()).toBe('secret')
      expect(fields.$email.$errors()).toEqual([])
      expect($passed()).toBe(false)
      expect($error()).toBeNull()
      // The count of attempts is not a state to drop
      expect($attempt()).toBe(1)
    })

    it('should let the handler reset the form', async () => {
      const fields = filled()
      const [{ submit, reset }] = form(fields, async () => {
        await Promise.resolve()
        reset()
      })

      expect(await submit()).toBe(true)
      expect(fields.$email()).toBe('')
    })

    it('should have no error before the first attempt', () => {
      const [, $error] = form(login(), () => {})

      expect($error()).toBeNull()
    })

    it('should take an error written from outside', () => {
      const [, $error] = form(login(), () => {})

      $error('offline')
      expect($error()).toBe('offline')
    })

    it('should infer the types of the values and of the arguments', () => {
      const [
        actions,
        $error,
        $submitting,
        $attempt
      ] = form(login(), (values, published: boolean) => {
        expectTypeOf(values).toEqualTypeOf<{
          email: string
          password: string
        }>()

        return published
      })

      expectTypeOf(actions.submit).toEqualTypeOf<(published: boolean) => Promise<boolean>>()
      expectTypeOf(actions.reset).toEqualTypeOf<() => void>()
      expectTypeOf($error).toEqualTypeOf<WritableSignal<string | null>>()
      expectTypeOf($submitting).toEqualTypeOf<ReadableSignal<boolean>>()
      expectTypeOf($attempt).toEqualTypeOf<ReadableSignal<number>>()

      // @ts-expect-error the argument of the handler is missing
      void actions.submit()

      const [plain] = form(login(), () => {})

      expectTypeOf(plain.submit).toEqualTypeOf<() => Promise<boolean>>()
    })

    it('should take fields created in place with a handler that has its own types', () => {
      const send = (credentials: Credentials, remember: boolean) => remember && credentials.email
      const [actions] = form({
        $email: field(''),
        $password: field('')
      }, send)

      expectTypeOf(actions.submit).toEqualTypeOf<(remember: boolean) => Promise<boolean>>()

      // A handler with no types of its own still gets the values of the fields
      form({
        $email: field('')
      }, (values) => {
        expectTypeOf(values).toEqualTypeOf<{
          email: string
        }>()
      })

      form({
        $email: field('')
      // @ts-expect-error the handler asks for a value no field gives
      }, send)
    })

    describe('with what to hand over', () => {
      it('should hand over only the changed values', async () => {
        const fields = filled()
        const onSubmit = vi.fn()
        const [{ submit }] = form(fields, changes, onSubmit)

        expect(await submit()).toBe(true)
        expect(onSubmit).toHaveBeenLastCalledWith({
          email: 'dan@example.com',
          password: 'secret'
        })

        fields.$password('')
        fields.$password('secret')
        fields.$email('den@example.com')
        await submit()

        expect(onSubmit).toHaveBeenLastCalledWith({
          email: 'den@example.com',
          password: 'secret'
        })
      })

      it('should hand over what was changed since the last commit', async () => {
        const fields = {
          $email: field('dan@example.com', required),
          $password: field('secret', required)
        }
        const onSubmit = vi.fn()
        const [{ submit }] = form(fields, changes, onSubmit)

        fields.$email('den@example.com')
        await submit()

        expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
          email: 'den@example.com'
        })
      })

      it('should hand over all the values when it is told so', async () => {
        const onSubmit = vi.fn()
        const [{ submit }] = form(filled(), values, onSubmit)

        await submit()

        expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
          email: 'dan@example.com',
          password: 'secret'
        })
      })

      it('should hand over what a function of one\'s own makes of the fields', async () => {
        const read = vi.fn((source: ReturnType<typeof filled>) => () => ({
          mail: source.$email().toUpperCase()
        }))
        const onSubmit = vi.fn()
        const fields = filled()
        const [{ submit }] = form(fields, read, onSubmit)

        await submit()
        await submit()

        expect(onSubmit).toHaveBeenLastCalledWith({
          mail: 'DAN@EXAMPLE.COM'
        })
        // The fields are given once, as the form is created
        expect(read).toHaveBeenCalledExactlyOnceWith(fields)
      })

      it('should check the fields and pass the arguments of a submit as well', async () => {
        const fields = login()
        const onSubmit = vi.fn((_patch: unknown, _published: boolean) => {})
        const [{ submit }] = form(fields, changes, onSubmit)

        expect(await submit(true)).toBe(false)
        expect(onSubmit).not.toHaveBeenCalled()

        fields.$email('dan@example.com')
        fields.$password('secret')
        await submit(true)

        expect(onSubmit).toHaveBeenCalledExactlyOnceWith(expect.anything(), true)
      })

      it('should infer the type of what is handed over', () => {
        const fields = login()
        const [patching] = form(fields, changes, (patch, published: boolean) => {
          expectTypeOf(patch).toEqualTypeOf<{
            email?: string
            password?: string
          }>()

          return published
        })
        const [mapping] = form(fields, source => () => source.$email().length, (length) => {
          expectTypeOf(length).toEqualTypeOf<number>()
        })

        form(fields, values, (all) => {
          expectTypeOf(all).toEqualTypeOf<{
            email: string
            password: string
          }>()
        })

        expectTypeOf(patching.submit).toEqualTypeOf<(published: boolean) => Promise<boolean>>()
        expectTypeOf(mapping.submit).toEqualTypeOf<() => Promise<boolean>>()
      })
    })

    describe('with a tree of fields', () => {
      it('should check the fields at every depth', async () => {
        const {
          fruit,
          fields
        } = garden()
        const $invalid = invalid(fields)
        const onSubmit = vi.fn()
        const [{ submit }] = form(fields, onSubmit)

        expect(await submit()).toBe(false)
        expect(onSubmit).not.toHaveBeenCalled()
        expect($invalid()).toBe('links.website')
        expect(fields.links.$website.$errors()).toEqual(['required'])
        expect(fruit.$ripeness.$errors()).toEqual(['required'])
        expect(fields.$rows[0].$title.$errors()).toEqual([])
      })

      it('should hand the values over in the shape of the tree', async () => {
        const {
          fruit,
          fields
        } = garden()
        const onSubmit = vi.fn()
        const [{ submit }] = form(fields, onSubmit)

        fields.links.$website('https://example.com')
        fruit.$ripeness('ripe')

        expect(await submit()).toBe(true)
        expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
          name: 'Courtyard',
          links: {
            website: 'https://example.com'
          },
          rows: [
            {
              title: 'Mint'
            }
          ],
          details: {
            ripeness: 'ripe'
          }
        })
      })

      it('should reset the fields at every depth', async () => {
        const {
          fruit,
          fields
        } = garden()
        const [{ submit, reset }] = form(fields, () => {})

        fields.links.$website('https://example.com')
        fields.$rows[0].$title('')
        fruit.$ripeness('ripe')
        await submit()
        reset()

        expect(fields.links.$website()).toBe('')
        expect(fields.$rows[0].$title()).toBe('Mint')
        expect(fields.$rows[0].$title.$errors()).toEqual([])
        expect(fruit.$ripeness()).toBe('')
      })
    })
  })
})
