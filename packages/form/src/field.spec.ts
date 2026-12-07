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
  effect,
  isSignal,
  isWritable,
  mountable,
  onMount,
  signal
} from '@nano_kit/store'
import {
  type Field,
  $check,
  failures,
  field
} from './field.js'

interface Garden {
  name: string
}

function required(value: string) {
  return !value.trim() && 'required' as const
}

describe('form', () => {
  describe('field', () => {
    it('should be a writable signal', () => {
      const $name = field('')

      expect(isSignal($name)).toBe(true)
      expect(isWritable($name)).toBe(true)
      expect($name()).toBe('')

      $name('Dan')
      expect($name()).toBe('Dan')

      $name(name => `${name}!`)
      expect($name()).toBe('Dan!')
    })

    it('should notify subscribers', () => {
      const $name = field('')
      const fn = vi.fn()
      const stop = effect(() => {
        fn($name())
      })

      $name('a')
      $name('a')
      $name('b')

      expect(fn.mock.calls).toEqual([[''], ['a'], ['b']])
      stop()
    })

    it('should follow a reactive initial value until it is written', () => {
      const $garden = signal<Garden | null>(null)
      const $name = field(() => $garden()?.name ?? '')

      expect($name()).toBe('')

      $garden({
        name: 'Courtyard'
      })
      expect($name()).toBe('Courtyard')

      $name('Yard')
      $garden({
        name: 'Changed elsewhere'
      })
      expect($name()).toBe('Yard')
    })

    it('should take a signal as an initial value', () => {
      const $known = signal('dan@example.com')
      const $email = field($known)

      expect($email()).toBe('dan@example.com')

      $email('other@example.com')
      expect($known()).toBe('dan@example.com')
    })

    it('should hold a value of undefined that was written', () => {
      const $place = field<string | undefined>('Courtyard')

      $place(undefined)
      expect($place()).toBeUndefined()
    })

    it('should have no errors until it is checked', () => {
      const validator = vi.fn(required)
      const $name = field('', validator)

      expect($name.$errors()).toEqual([])
      expect(validator).not.toHaveBeenCalled()

      expect($check($name)).toBe(true)
      expect($name.$errors()).toEqual(['required'])
    })

    it('should tell the errors of every failed validator', () => {
      const $password = field(
        '',
        value => value.length < 8 && 'short',
        value => !/\d/.test(value) && 'digit',
        value => !/[A-Z]/.test(value) && 'upper'
      )

      $check($password)
      expect($password.$errors()).toEqual(['short', 'digit', 'upper'])

      $password('Password')
      $check($password)
      expect($password.$errors()).toEqual(['digit'])

      $password('Password1')
      expect($check($password)).toBe(false)
      expect($password.$errors()).toEqual([])
    })

    it('should tell an error that several validators give once', () => {
      const $email = field(
        '',
        required,
        value => !value.includes('@') && 'invalid',
        value => (value.length < 3 ? ['invalid', 'required', 'short'] as const : [])
      )

      $check($email)
      expect($email.$errors()).toEqual(['required', 'invalid', 'short'])
    })

    it('should take a list of errors from a validator', () => {
      const $name = field(
        '',
        required,
        value => (value.length < 3 ? ['short', 'weak'] as const : [])
      )

      $check($name)
      expect($name.$errors()).toEqual(['required', 'short', 'weak'])
    })

    it('should take an empty list from a validator for no error', () => {
      const $name = field('', (): string[] => [])

      expect($check($name)).toBe(false)
      expect($name.$errors()).toEqual([])
    })

    it('should drop its errors as it is changed', () => {
      const $name = field('', required)

      $check($name)
      expect($name.$errors()).toEqual(['required'])

      $name(' ')
      expect($name.$errors()).toEqual([])
    })

    it('should keep its errors when the same value is written', () => {
      const $name = field('', required)

      $check($name)
      $name('')
      expect($name.$errors()).toEqual(['required'])
    })

    it('should follow the signals its validators read while it is marked', () => {
      const $password = field('')
      const $again = field('', value => value !== $password() && 'mismatch')
      const fn = vi.fn()
      const stop = effect(() => {
        fn($again.$errors())
      })

      $password('secret')
      expect(fn).toHaveBeenCalledTimes(1)

      $check($again)
      expect($again.$errors()).toEqual(['mismatch'])

      // The other field is fixed: the error goes without a new check
      $password('')
      expect($again.$errors()).toEqual([])

      $password('secret')
      expect($again.$errors()).toEqual(['mismatch'])
      expect(fn.mock.calls).toEqual([[[]], [['mismatch']], [[]], [['mismatch']]])
      stop()
    })

    it('should follow its initial value while it is marked', () => {
      const $garden = signal<Garden | null>(null)
      const $name = field(() => $garden()?.name ?? '', required)

      $check($name)
      expect($name.$errors()).toEqual(['required'])

      // The garden has come: there is a name now, and nothing to ask for
      $garden({
        name: 'Courtyard'
      })
      expect($name.$errors()).toEqual([])
    })

    it('should not start telling errors between checks', () => {
      const $password = field('secret')
      const $again = field('secret', value => value !== $password() && 'mismatch')

      // It passes, so it is not marked
      expect($check($again)).toBe(false)

      $password('other')
      expect($again.$errors()).toEqual([])

      expect($check($again)).toBe(true)
      expect($again.$errors()).toEqual(['mismatch'])
    })

    it('should not run validators while nothing reads the errors', () => {
      const validator = vi.fn(required)
      const $name = field('', validator)

      $check($name)
      expect(validator).toHaveBeenCalledTimes(1)

      $name('a')
      $name('b')
      expect(validator).toHaveBeenCalledTimes(1)
    })

    it('should keep what its validators read in use while its errors are read', () => {
      const $tags = mountable(signal(['herbs']))
      const mounted = vi.fn()

      onMount($tags, () => {
        mounted(true)

        return () => mounted(false)
      })

      const $name = field('', value => $tags().includes(value) && 'taken')
      const stop = effect(() => {
        $name.$errors()
      })

      // The tags a name is checked against are asked for as the field is shown, before any check
      expect(mounted).toHaveBeenCalledWith(true)
      stop()
    })

    it('should take errors written from outside until it is changed', () => {
      const $email = field<string, 'required' | 'taken'>('dan@example.com', required)

      $email.$errors(['taken'])
      expect($email.$errors()).toEqual(['taken'])

      $email('other@example.com')
      expect($email.$errors()).toEqual([])
    })

    it('should take a function of its errors', () => {
      const $email = field<string, 'required' | 'taken'>('', required)

      $check($email)
      $email.$errors(errors => [...errors, 'taken'])
      expect($email.$errors()).toEqual(['required', 'taken'])
    })

    it('should let the next check replace errors written from outside', () => {
      const $email = field<string, 'required' | 'taken'>('dan@example.com', required)

      $email.$errors(['taken'])
      expect($check($email)).toBe(false)
      expect($email.$errors()).toEqual([])
    })

    it('should notify subscribers of the errors', () => {
      const $name = field('', required)
      const fn = vi.fn()
      const stop = effect(() => {
        fn($name.$errors())
      })

      $check($name)
      $name('Dan')

      expect(fn.mock.calls).toEqual([[[]], [['required']], [[]]])
      stop()
    })

    it('should give the same list while the errors are the same', () => {
      const $name = field('', required)
      const $other = field('')
      const none = $name.$errors()

      expect($other.$errors()).toBe(none)

      $check($name)

      const errors = $name.$errors()

      expect($name.$errors()).toBe(errors)

      $name('Dan')
      expect($name.$errors()).toBe(none)
    })

    it('should take an empty list written from outside for nothing to show', () => {
      const $name = field('', required)
      const none = $name.$errors()

      $check($name)
      $name.$errors([])

      expect($name.$errors()).toBe(none)
    })

    it('should not wake the readers of the errors when there is still nothing to show', () => {
      const $name = field('Dan', required)
      const fn = vi.fn()
      const stop = effect(() => {
        fn($name.$errors())
      })

      $check($name)
      $name.$errors([])
      $name('Den')

      expect(fn).toHaveBeenCalledTimes(1)
      stop()
    })

    it('should keep nothing but the errors on itself', () => {
      const $name = field('', required)

      $check($name)
      $name('Dan')

      expect(Object.keys($name)).toEqual([...Object.keys(signal('')), '$errors'])
    })

    it('should infer the types of the value and the errors', () => {
      const $password = field('')
      const $email = field('', required, value => !value.includes('@') && 'invalid')
      const $again = field('', value => value !== $password() && 'mismatch')
      const $place = field<Garden | undefined, 'placeRequired'>(undefined)
      const $name = field(() => $place()?.name ?? '', required)

      expectTypeOf($password).toEqualTypeOf<Field<string>>()
      expectTypeOf($email).toEqualTypeOf<Field<string, 'required' | 'invalid'>>()
      expectTypeOf($email.$errors).toEqualTypeOf<WritableSignal<readonly ('required' | 'invalid')[]>>()
      expectTypeOf($again).toEqualTypeOf<Field<string, 'mismatch'>>()
      expectTypeOf($place).toEqualTypeOf<Field<Garden | undefined, 'placeRequired'>>()
      expectTypeOf($name).toEqualTypeOf<Field<string, 'required'>>()

      // @ts-expect-error a value of another type
      $email(1)
      // @ts-expect-error an unknown error
      $place.$errors(['other'])
      // @ts-expect-error a validator of another value type
      field(0, required)
    })

    describe('failures', () => {
      it('should tell what the validators say of a field that was not checked', () => {
        const $password = field(
          '',
          value => value.length < 8 && 'short',
          value => !/\d/.test(value) && 'digit'
        )
        const $unmet = failures($password)

        expect($unmet()).toEqual(['short', 'digit'])
        expect($password.$errors()).toEqual([])
      })

      it('should follow the value as it is typed in', () => {
        const $password = field(
          '',
          value => value.length < 8 && 'short',
          value => !/\d/.test(value) && 'digit'
        )
        const $unmet = failures($password)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($unmet())
        })

        $password('password')
        $password('password1')

        expect(fn.mock.calls).toEqual([[['short', 'digit']], [['digit']], [[]]])
        stop()
      })

      it('should follow the signals the validators read', () => {
        const $password = field('secret')
        const $again = field('secret', value => value !== $password() && 'mismatch')
        const $unmet = failures($again)

        expect($unmet()).toEqual([])

        $password('other')
        expect($unmet()).toEqual(['mismatch'])
      })

      it('should not tell the errors written from outside', () => {
        const $email = field<string, 'required' | 'taken'>('dan@example.com', required)

        $email.$errors(['taken'])

        expect(failures($email)()).toEqual([])
      })

      it('should be one signal for a field', () => {
        const $name = field('', required)

        expect(failures($name)).toBe(failures($name))
        expect(failures($name)).not.toBe(failures(field('', required)))
      })

      it('should run the validators once for all who read them', () => {
        const validator = vi.fn(required)
        const $name = field('', validator)
        const $unmet = failures($name)
        const stop = effect(() => {
          $unmet()
          $name.$errors()
        })

        $check($name)
        expect(validator).toHaveBeenCalledTimes(1)

        $name('D')
        $check($name)
        expect(validator).toHaveBeenCalledTimes(2)
        stop()
      })

      it('should infer the type of the errors', () => {
        const $email = field('', required, value => !value.includes('@') && 'invalid')

        expectTypeOf(failures($email)).toEqualTypeOf<ReadableSignal<readonly ('required' | 'invalid')[]>>()
      })
    })
  })
})
