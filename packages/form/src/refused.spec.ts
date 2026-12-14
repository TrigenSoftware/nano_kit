import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  effect,
  signal
} from '@nano_kit/store'
import {
  type Field,
  failures,
  field
} from './field.js'
import {
  invalid,
  valid,
  validate
} from './fields.js'
import { fieldset } from './fieldset.js'
import { form } from './form.js'
import { refused } from './refused.js'
import {
  email,
  required
} from './validators.js'

interface Refusal {
  field: string
  code: 'taken' | 'blocked' | 'domainUnknown' | 'policy'
}

// What a server would answer with: a code, and the errors of the fields under it
class ServerError extends Error {
  constructor(
    code: string,
    readonly refusals: Refusal[] = []
  ) {
    super(code)
  }
}

// The codes a server tells of one field
function refusalsOf(name: string) {
  return (error: unknown) => error instanceof ServerError
    && error.refusals.filter(refusal => refusal.field === name).map(refusal => refusal.code)
}

function signUp() {
  return {
    $email: field('ada@example.com', required(), email(), refused('EMAIL_TAKEN')),
    $password: field('correct-horse-battery', required(), refused('PASSWORD_POLICY', 'policy'))
  }
}

describe('form', () => {
  describe('refused', () => {
    it('should give a field the code a handler throws', async () => {
      const fields = signUp()
      const [{ submit }] = form(fields, () => {
        throw new Error('EMAIL_TAKEN')
      })

      expect(await submit()).toBe(false)
      expect(fields.$email.$errors()).toEqual(['EMAIL_TAKEN'])
      expect(fields.$password.$errors()).toEqual([])
    })

    it('should give a field the error given for the code', async () => {
      const fields = signUp()
      const [{ submit }] = form(fields, async () => {
        await Promise.resolve()

        throw new Error('PASSWORD_POLICY')
      })

      expect(await submit()).toBe(false)
      expect(fields.$password.$errors()).toEqual(['policy'])
    })

    it('should give a field the message a pattern matches', async () => {
      const $password = field('correct-horse-battery', refused(/^PASSWORD_/))
      const [{ submit }, $error] = form({
        $password
      }, () => {
        throw new Error('PASSWORD_TOO_COMMON')
      })

      await submit()

      expect($password.$errors()).toEqual(['PASSWORD_TOO_COMMON'])
      expect($error()).toBeNull()
    })

    it('should give a field the error given for a pattern', async () => {
      const $password = field('correct-horse-battery', refused(/^PASSWORD_/, 'policy'))
      const [{ submit }] = form({
        $password
      }, () => {
        throw new Error('PASSWORD_TOO_COMMON')
      })

      await submit()

      expect($password.$errors()).toEqual(['policy'])
    })

    it('should tell an error a pattern does not match as the error of the form', async () => {
      const $password = field('correct-horse-battery', refused(/^PASSWORD_/, 'policy'))
      const [{ submit }, $error] = form({
        $password
      }, () => {
        throw new Error('SIGN_UP_FAILED')
      })

      await submit()

      expect($password.$errors()).toEqual([])
      expect($error()).toBe('SIGN_UP_FAILED')
    })

    it('should not match a pattern with what has no message', async () => {
      const $name = field('Mint', refused(/undefined|null/, 'missing'))
      const [{ submit }] = form({
        $name
      }, () => {
        // oxlint-disable-next-line typescript/only-throw-error
        throw null
      })

      await submit()

      expect($name.$errors()).toEqual([])
    })

    it('should not tell an error a field has taken as the error of the form', async () => {
      const fields = signUp()
      const [{ submit }, $error] = form(fields, () => {
        throw new Error('EMAIL_TAKEN')
      })

      await submit()

      expect($error()).toBeNull()
    })

    it('should tell an error no field takes as the error of the form', async () => {
      const fields = signUp()
      const [{ submit }, $error] = form(fields, () => {
        throw new Error('SIGN_UP_FAILED')
      })

      expect(await submit()).toBe(false)
      expect($error()).toBe('SIGN_UP_FAILED')
      expect(fields.$email.$errors()).toEqual([])
      expect(fields.$password.$errors()).toEqual([])
    })

    it('should take the errors a read of its own gives', async () => {
      const $email = field('ada@example.com', refused(refusalsOf('email')))
      const [{ submit }] = form({
        $email
      }, () => {
        throw new ServerError('INVALID', [
          {
            field: 'email',
            code: 'taken'
          },
          {
            field: 'email',
            code: 'blocked'
          }
        ])
      })

      await submit()

      expect($email.$errors()).toEqual(['taken', 'blocked'])
    })

    it('should hand a read what was thrown as it is', async () => {
      const read = vi.fn((error: unknown) => error === 'TAKEN' && 'taken')
      const $name = field('Mint', refused(read))
      const [{ submit }] = form({
        $name
      }, () => {
        // Something that is no error at all
        // oxlint-disable-next-line typescript/only-throw-error
        throw 'TAKEN'
      })

      await submit()

      expect(read).toHaveBeenCalledWith('TAKEN')
      expect($name.$errors()).toEqual(['taken'])
    })

    it('should take nothing from what has no message', async () => {
      const fields = signUp()
      const [{ submit }] = form(fields, () => {
        // oxlint-disable-next-line typescript/only-throw-error
        throw null
      })

      expect(await submit()).toBe(false)
      expect(fields.$email.$errors()).toEqual([])
    })

    it('should hand one error to every field that takes it', async () => {
      const fields = {
        $email: field('ada@example.com', refused(refusalsOf('email'))),
        $password: field('correct-horse-battery', refused(refusalsOf('password')))
      }
      const [{ submit }, $error] = form(fields, () => {
        throw new ServerError('INVALID', [
          {
            field: 'email',
            code: 'taken'
          },
          {
            field: 'password',
            code: 'policy'
          }
        ])
      })

      await submit()

      expect(fields.$email.$errors()).toEqual(['taken'])
      expect(fields.$password.$errors()).toEqual(['policy'])
      expect($error()).toBeNull()
    })

    it('should drop the error it has given as the field is changed', async () => {
      const fields = signUp()
      const [{ submit }] = form(fields, () => {
        throw new Error('EMAIL_TAKEN')
      })

      await submit()
      fields.$email('grace@example.com')

      expect(fields.$email.$errors()).toEqual([])
    })

    it('should keep a refusal on blur and let the next attempt through', async () => {
      const fields = signUp()
      const onSubmit = vi.fn((): void => {
        throw new Error('EMAIL_TAKEN')
      })
      const [{ submit }] = form(fields, onSubmit)

      await submit()
      expect(validate(fields.$email, true)).toBe(false)
      expect(fields.$email.$errors()).toEqual(['EMAIL_TAKEN'])

      onSubmit.mockImplementation(() => {})

      expect(await submit()).toBe(true)
      expect(fields.$email.$errors()).toEqual([])
    })

    it('should tell the errors of the fields and count the attempt at once', async () => {
      const fields = signUp()
      const $invalid = invalid(fields)
      const [{ submit }, $error, , $attempt] = form(fields, async () => {
        await Promise.resolve()

        throw new Error('EMAIL_TAKEN')
      })
      const fn = vi.fn()
      const stop = effect(() => {
        fn($attempt(), $invalid(), $error())
      })

      await submit()

      // A view moves focus to the field that takes the error as the attempt is counted
      expect(fn.mock.calls).toEqual([[0, undefined, null], [1, 'email', null]])
      stop()
    })

    it('should not tell the value of a field wrong', () => {
      const $email = field('ada@example.com', required(), refused('EMAIL_TAKEN'))

      expect(failures($email)()).toEqual([])
      expect(valid($email)()).toBe(true)
    })

    it('should keep the validators of a field', async () => {
      const $email = field('', required(), refused('EMAIL_TAKEN'))
      const onSubmit = vi.fn()
      const [{ submit }] = form({
        $email
      }, onSubmit)

      expect(await submit()).toBe(false)
      expect(onSubmit).not.toHaveBeenCalled()
      expect($email.$errors()).toEqual(['required'])
    })

    it('should give a set of fields the error it takes', async () => {
      const $rows = fieldset([
        {
          $name: field('Mint', required())
        }
      ], refused('ROWS_MANY'))
      const [{ submit }] = form({
        $rows
      }, () => {
        throw new Error('ROWS_MANY')
      })

      await submit()

      expect($rows.$errors()).toEqual(['ROWS_MANY'])
    })

    it('should not hand the error to the fields of a branch not chosen', async () => {
      const $kind = signal<'fruit' | 'water'>('water')
      const $ripeness = field('Ripe', refused('UNRIPE'))
      const branches = {
        fruit: {
          $ripeness
        },
        water: {}
      }
      const [{ submit }, $error] = form({
        details: () => branches[$kind()]
      }, () => {
        throw new Error('UNRIPE')
      })

      await submit()

      expect($ripeness.$errors()).toEqual([])
      expect($error()).toBe('UNRIPE')
    })

    it('should tell the errors of a code and of a read in the type of the field', () => {
      const $email = field('', required(), email(), refused('EMAIL_TAKEN'))
      const $password = field('', refused('PASSWORD_POLICY', 'policy'))
      const $name = field('', refused(error => error instanceof Error && error.message === 'TAKEN' && 'nameTaken'))

      expectTypeOf($email).toEqualTypeOf<Field<string, 'required' | 'email' | 'EMAIL_TAKEN'>>()
      expectTypeOf($password).toEqualTypeOf<Field<string, 'policy'>>()
      expectTypeOf($name).toEqualTypeOf<Field<string, 'nameTaken'>>()
    })

    it('should tell the message a pattern matches, or the error given, in the type of the field', () => {
      expectTypeOf(field('', refused(/^PASSWORD_/))).toEqualTypeOf<Field<string, string>>()
      expectTypeOf(field('', refused(/^PASSWORD_/, 'policy'))).toEqualTypeOf<Field<string, 'policy'>>()
    })

    describe('several on one field', () => {
      function account() {
        return field(
          'ada@example.com',
          required(),
          refused('EMAIL_TAKEN', 'taken'),
          refused('EMAIL_BLOCKED', 'blocked'),
          refused(refusalsOf('email'))
        )
      }

      it('should give the field the error of the one that takes it', async () => {
        const $email = account()
        const [{ submit }] = form({
          $email
        }, () => {
          throw new Error('EMAIL_BLOCKED')
        })

        await submit()

        expect($email.$errors()).toEqual(['blocked'])
      })

      it('should give the field the errors of every one that takes it', async () => {
        const $email = account()
        const [{ submit }] = form({
          $email
        }, () => {
          throw new ServerError('EMAIL_TAKEN', [
            {
              field: 'email',
              code: 'domainUnknown'
            }
          ])
        })

        await submit()

        expect($email.$errors()).toEqual(['taken', 'domainUnknown'])
      })

      it('should give the field the errors of a code and of a pattern that both take it', async () => {
        const $email = field(
          'ada@example.com',
          refused('EMAIL_TAKEN', 'taken'),
          refused(/^EMAIL_/, 'email')
        )
        const [{ submit }] = form({
          $email
        }, () => {
          throw new Error('EMAIL_TAKEN')
        })

        await submit()

        expect($email.$errors()).toEqual(['taken', 'email'])
      })

      it('should tell an error several of them take once', async () => {
        const $email = account()
        const [{ submit }] = form({
          $email
        }, () => {
          throw new ServerError('EMAIL_TAKEN', [
            {
              field: 'email',
              code: 'taken'
            }
          ])
        })

        await submit()

        expect($email.$errors()).toEqual(['taken'])
      })

      it('should tell an error none of them takes as the error of the form', async () => {
        const $email = account()
        const [{ submit }, $error] = form({
          $email
        }, () => {
          throw new ServerError('SIGN_UP_FAILED')
        })

        await submit()

        expect($email.$errors()).toEqual([])
        expect($error()).toBe('SIGN_UP_FAILED')
      })

      it('should tell the errors of all of them in the type of the field', () => {
        expectTypeOf(account()).toEqualTypeOf<Field<string, 'required' | Refusal['code']>>()
      })
    })
  })
})
