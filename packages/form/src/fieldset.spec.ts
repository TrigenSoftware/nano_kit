import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  deleteIndex,
  effect,
  isSignal,
  isWritable,
  push,
  signal,
  updateArray
} from '@nano_kit/store'
import {
  type Field,
  type Fieldset,
  failures,
  field
} from './field.js'
import {
  reset,
  validate,
  values
} from './fields.js'
import { fieldset } from './fieldset.js'
import {
  maxLength,
  required
} from './validators.js'

interface Contacts {
  phone: string
  email: string
}

function named(value: string) {
  return !value.trim() && 'nameRequired' as const
}

function row(name = '') {
  return {
    $name: field(name, named)
  }
}

function reachable(contacts: Contacts) {
  return !contacts.phone && !contacts.email && 'contactRequired' as const
}

function several(rows: unknown[]) {
  return rows.length < 2 && 'rowsFew' as const
}

describe('form', () => {
  describe('fieldset', () => {
    it('should be a field whose value is a structure of fields', () => {
      const first = row('Mint')
      const $rows = fieldset([first])

      expect(isSignal($rows)).toBe(true)
      expect(isWritable($rows)).toBe(true)
      expect($rows()).toHaveLength(1)
      expect($rows()[0]).toBe(first)
      expect($rows.$errors()).toEqual([])
    })

    it('should take the array functions of the store', () => {
      const first = row('Mint')
      const second = row('Basil')
      const $rows = fieldset([first])

      push($rows, second)
      expect($rows()).toHaveLength(2)
      expect($rows()[1]).toBe(second)

      updateArray($rows, (rows) => {
        rows.reverse()
      })
      expect($rows()[0]).toBe(second)

      deleteIndex($rows, 0)
      expect($rows()).toHaveLength(1)
      expect($rows()[0]).toBe(first)
    })

    it('should notify subscribers', () => {
      const $rows = fieldset([row('Mint')])
      const fn = vi.fn()
      const stop = effect(() => {
        fn($rows().length)
      })

      push($rows, row('Basil'))
      deleteIndex($rows, 0)

      expect(fn.mock.calls).toEqual([[1], [2], [1]])
      stop()
    })

    it('should give its validators the values of the structure', () => {
      const rule = vi.fn(reachable)
      const $phone = field('')
      const $contacts = fieldset({
        $phone,
        $email: field('')
      }, rule)

      validate($contacts)
      expect(rule).toHaveBeenLastCalledWith({
        phone: '',
        email: ''
      })

      $phone('555')
      validate($contacts)
      expect(rule).toHaveBeenLastCalledWith({
        phone: '555',
        email: ''
      })
    })

    it('should give every validator the same values until a field changes', () => {
      const first = vi.fn((_: Contacts) => false)
      const second = vi.fn((_: Contacts) => false)
      const $phone = field('')
      const $contacts = fieldset({
        $phone,
        $email: field('')
      }, first, second)
      const $failures = failures($contacts)

      $failures()
      expect(first.mock.calls[0][0]).toBe(second.mock.calls[0][0])

      $phone('555')
      $failures()
      expect(first.mock.calls[1][0]).toBe(second.mock.calls[1][0])
      expect(first.mock.calls[1][0]).not.toBe(first.mock.calls[0][0])
    })

    it('should tell the errors of its validators once it is checked', () => {
      const $phone = field('')
      const $contacts = fieldset({
        $phone,
        $email: field('')
      }, reachable)

      expect($contacts.$errors()).toEqual([])

      expect(validate($contacts)).toBe(false)
      expect($contacts.$errors()).toEqual(['contactRequired'])
      expect($phone.$errors()).toEqual([])
    })

    it('should follow the values of its fields while it is marked', () => {
      const $phone = field('')
      const $contacts = fieldset({
        $phone,
        $email: field('')
      }, reachable)

      validate($contacts)

      $phone('555')
      expect($contacts.$errors()).toEqual([])

      $phone('')
      expect($contacts.$errors()).toEqual(['contactRequired'])
    })

    it('should drop its errors as its structure is changed', () => {
      const $rows = fieldset([] as ReturnType<typeof row>[], several)

      validate($rows)
      expect($rows.$errors()).toEqual(['rowsFew'])

      push($rows, row('Mint'))
      expect($rows.$errors()).toEqual([])
      // The list is still short: the error is back with the next check
      expect(validate($rows)).toBe(false)
      expect($rows.$errors()).toEqual(['rowsFew'])
    })

    it('should tell what its validators say of the values right now', () => {
      const $rows = fieldset([row('Mint')], several)
      const $failures = failures($rows)

      expect($failures()).toEqual(['rowsFew'])

      push($rows, row('Basil'))
      expect($failures()).toEqual([])
    })

    it('should take the validators of the package for a list', () => {
      const $rows = fieldset([row('Mint')], required('rowsRequired'), maxLength(2, 'rowsMany'))

      expect(validate($rows)).toBe(true)

      push($rows, row('Basil'), row('Thyme'))
      expect(validate($rows)).toBe(false)
      expect($rows.$errors()).toEqual(['rowsMany'])

      // An empty list fails `required`, as an empty string does
      $rows([])
      expect(validate($rows)).toBe(false)
      expect($rows.$errors()).toEqual(['rowsRequired'])
    })

    it('should take a function that builds the structure and call it once for what it reads', () => {
      const $names = signal(['Mint'])
      const build = vi.fn(() => $names().map(name => row(name)))
      const $rows = fieldset(build)
      const [first] = $rows()

      expect(values($rows)()).toEqual([
        {
          name: 'Mint'
        }
      ])
      expect($rows()[0]).toBe(first)
      expect(build).toHaveBeenCalledTimes(1)

      $names(['Mint', 'Basil'])
      expect(values($rows)()).toEqual([
        {
          name: 'Mint'
        },
        {
          name: 'Basil'
        }
      ])
      expect(build).toHaveBeenCalledTimes(2)
    })

    it('should stop following what built it once it is changed, until a reset', () => {
      const $names = signal(['Mint'])
      const $rows = fieldset(() => $names().map(name => row(name)))

      push($rows, row('Basil'))
      $names(['Thyme'])
      expect(values($rows)()).toEqual([
        {
          name: 'Mint'
        },
        {
          name: 'Basil'
        }
      ])

      reset($rows)
      expect(values($rows)()).toEqual([
        {
          name: 'Thyme'
        }
      ])
    })

    it('should infer the types of the structure and the errors', () => {
      const $rows = fieldset([row()], several)
      const $built = fieldset(() => [row()])
      const $contacts = fieldset({
        $phone: field(''),
        $email: field('')
      }, (contacts) => {
        expectTypeOf(contacts).toEqualTypeOf<Contacts>()

        return !contacts.phone && 'phoneRequired'
      })

      expectTypeOf($rows).toEqualTypeOf<Fieldset<{ $name: Field<string, 'nameRequired'> }[], 'rowsFew'>>()
      expectTypeOf($rows()).toEqualTypeOf<{ $name: Field<string, 'nameRequired'> }[]>()
      expectTypeOf($rows.$errors()).toEqualTypeOf<readonly 'rowsFew'[]>()
      expectTypeOf($built).toEqualTypeOf<Fieldset<{ $name: Field<string, 'nameRequired'> }[]>>()
      expectTypeOf($contacts.$errors()).toEqualTypeOf<readonly 'phoneRequired'[]>()
      expectTypeOf(fieldset([row()], required('rowsRequired'), maxLength(2, 'rowsMany')).$errors())
        .toEqualTypeOf<readonly ('rowsRequired' | 'rowsMany')[]>()

      // A structure with fields created in place and a validator with its own types
      expectTypeOf(fieldset({
        $phone: field(''),
        $email: field('')
      }, reachable).$errors()).toEqualTypeOf<readonly 'contactRequired'[]>()

      // @ts-expect-error a validator of other values
      fieldset([row()], (value: string) => !value && 'required')
      fieldset({
        $phone: field('')
      // @ts-expect-error a validator of other values
      }, reachable)
    })
  })
})
