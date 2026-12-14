import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  type ReadableSignal,
  computed,
  deleteIndex,
  effect,
  push,
  signal
} from '@nano_kit/store'
import { field } from './field.js'
import {
  type Errors,
  type Patch,
  type Values,
  changes,
  commit,
  dirty,
  errors,
  fail,
  fill,
  invalid,
  passed,
  reset,
  unmark,
  valid,
  validate,
  values
} from './fields.js'
import { fieldset } from './fieldset.js'

function required(value: string) {
  return !value.trim() && 'required' as const
}

function garden() {
  const $type = signal<'water' | 'fruit'>('water')
  const byType = {
    water: {},
    fruit: {
      $ripeness: field('', required)
    }
  }

  return {
    $type,
    fruit: byType.fruit,
    fields: {
      $name: field('', required),
      links: {
        $website: field('', required)
      },
      $rows: [
        {
          $title: field('Mint', required)
        },
        {
          $title: field('', required)
        }
      ],
      // Only the fields of the chosen type
      details: computed(() => byType[$type()])
    }
  }
}

function row(title = '') {
  return {
    $title: field(title, required)
  }
}

function several(rows: unknown[]) {
  return rows.length < 2 && 'rowsFew' as const
}

function order() {
  const $rows = fieldset([row('Mint'), row('Basil')], several)

  return {
    $rows,
    fields: {
      $customer: field('Ann', required),
      $rows
    }
  }
}

describe('form', () => {
  describe('fields', () => {
    describe('values', () => {
      it('should give the values in the shape of the structure', () => {
        const { fields } = garden()

        expect(values(fields)()).toEqual({
          name: '',
          links: {
            website: ''
          },
          rows: [
            {
              title: 'Mint'
            },
            {
              title: ''
            }
          ],
          details: {}
        })
      })

      it('should give the value of a single field', () => {
        expect(values(field('Dan'))()).toBe('Dan')
      })

      it('should leave what is not a field as it is', () => {
        expect(values({
          id: 7,
          none: null,
          $name: field('Dan')
        })()).toEqual({
          id: 7,
          none: null,
          name: 'Dan'
        })
      })

      it('should not look inside the value of a field', () => {
        const place = {
          $name: 'Courtyard'
        }

        expect(values({
          $place: field(place)
        })()).toEqual({
          place
        })
      })

      it('should give the same values until a field changes', () => {
        const { fields } = garden()
        const $values = values(fields)
        const before = $values()

        expect($values()).toBe(before)

        fields.$name('Courtyard')

        expect($values()).not.toBe(before)
        expect($values().name).toBe('Courtyard')
      })

      it('should notify subscribers', () => {
        const fields = {
          $name: field('')
        }
        const $values = values(fields)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($values())
        })

        fields.$name('Dan')

        expect(fn.mock.calls).toEqual([
          [
            {
              name: ''
            }
          ],
          [
            {
              name: 'Dan'
            }
          ]
        ])
        stop()
      })

      it('should give the fields of the branch an accessor returns', () => {
        const {
          $type,
          fields
        } = garden()

        $type('fruit')

        expect(values(fields)()).toMatchObject({
          details: {
            ripeness: ''
          }
        })
      })

      it('should give the values of what a set of fields holds', () => {
        const { fields, $rows } = order()
        const $values = values(fields)

        expect($values()).toEqual({
          customer: 'Ann',
          rows: [
            {
              title: 'Mint'
            },
            {
              title: 'Basil'
            }
          ]
        })

        deleteIndex($rows, 0)
        expect($values()).toEqual({
          customer: 'Ann',
          rows: [
            {
              title: 'Basil'
            }
          ]
        })
      })
    })

    describe('validate', () => {
      it('should check every field of a structure', () => {
        const { fields } = garden()

        expect(validate(fields)).toBe(false)
        expect(fields.$name.$errors()).toEqual(['required'])
        expect(fields.links.$website.$errors()).toEqual(['required'])
        expect(fields.$rows[0].$title.$errors()).toEqual([])
        expect(fields.$rows[1].$title.$errors()).toEqual(['required'])
      })

      it('should tell that every field has passed', () => {
        const fields = {
          $name: field('Dan', required)
        }

        expect(validate(fields)).toBe(true)
        expect(fields.$name.$errors()).toEqual([])
      })

      it('should pass over what is not a field', () => {
        expect(validate({
          id: 7,
          none: null,
          $name: field('Dan', required)
        })).toBe(true)
      })

      it('should check every step when passed directly to map', () => {
        const $email = field('ada@example.com')

        $email.$errors(['taken'])

        expect([field('Ada'), $email].map(validate)).toEqual([true, true])
        expect($email.$errors()).toEqual([])
      })

      it('should check a single field', () => {
        const $name = field('', required)
        const $other = field('', required)

        expect(validate($name)).toBe(false)
        expect($name.$errors()).toEqual(['required'])
        expect($other.$errors()).toEqual([])
      })

      it('should keep errors on individual fields and check the rest of a set', () => {
        const $email = field('ada@example.com')
        const $name = field('', required)
        const $account = fieldset({
          $email,
          $name
        })

        fail($account, {
          email: 'taken'
        })

        expect(validate($account, true)).toBe(false)
        expect($email.$errors()).toEqual(['taken'])
        expect($name.$errors()).toEqual(['required'])

        $name('Ada')

        expect(validate($account, true)).toBe(false)
        expect(passed($name)()).toBe(true)
        expect(passed($email)()).toBe(false)
        expect(validate($account)).toBe(true)
        expect($email.$errors()).toEqual([])
      })

      it('should check the fields of the branch an accessor returns', () => {
        const {
          $type,
          fields
        } = garden()

        fields.$name('Courtyard')
        fields.links.$website('https://example.com')
        fields.$rows[1].$title('Basil')

        // The fields of the other type are not asked
        expect(validate(fields)).toBe(true)

        $type('fruit')
        expect(validate(fields)).toBe(false)
      })

      it('should tell the errors of all the fields at once', () => {
        const { fields } = garden()
        const fn = vi.fn()
        const stop = effect(() => {
          fn([...fields.$name.$errors(), ...fields.links.$website.$errors()])
        })

        validate(fields)

        expect(fn.mock.calls).toEqual([[[]], [['required', 'required']]])
        stop()
      })

      it('should not subscribe the one who calls it', () => {
        const $name = field('', required)
        const fn = vi.fn()
        const stop = effect(() => {
          fn(validate($name))
        })

        $name('Dan')

        expect(fn).toHaveBeenCalledTimes(1)
        stop()
      })

      it('should check a set of fields and the fields it holds', () => {
        const { fields, $rows } = order()

        expect(validate(fields)).toBe(true)

        $rows()[1].$title('')
        expect(validate(fields)).toBe(false)
        expect($rows.$errors()).toEqual([])
        expect($rows()[1].$title.$errors()).toEqual(['required'])

        deleteIndex($rows, 1)
        expect(validate(fields)).toBe(false)
        expect($rows.$errors()).toEqual(['rowsFew'])
        expect($rows()[0].$title.$errors()).toEqual([])
      })
    })

    describe('invalid', () => {
      it('should tell nothing while no field has errors', () => {
        const { fields } = garden()

        expect(invalid(fields)()).toBeUndefined()
      })

      it('should tell the path of the first field that has errors', () => {
        const { fields } = garden()
        const $invalid = invalid(fields)

        validate(fields)
        expect($invalid()).toBe('name')

        fields.$name('Courtyard')
        expect($invalid()).toBe('links.website')

        fields.links.$website('https://example.com')
        expect($invalid()).toBe('rows.1.title')

        fields.$rows[1].$title('Basil')
        expect($invalid()).toBeUndefined()
      })

      it('should tell an empty path for a single field', () => {
        const $name = field('', required)
        const $invalid = invalid($name)

        validate($name)
        expect($invalid()).toBe('')
      })

      it('should see the errors written from outside', () => {
        const fields = {
          $email: field<string, 'taken'>('dan@example.com')
        }
        const $invalid = invalid(fields)

        fields.$email.$errors(['taken'])
        expect($invalid()).toBe('email')
      })

      it('should tell the path within the branch an accessor returns', () => {
        const {
          $type,
          fields
        } = garden()
        const $invalid = invalid(fields.details)

        $type('fruit')
        validate(fields)
        expect($invalid()).toBe('ripeness')

        $type('water')
        expect($invalid()).toBeUndefined()
      })

      it('should notify subscribers', () => {
        const { fields } = garden()
        const $invalid = invalid(fields)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($invalid())
        })

        validate(fields)
        fields.$name('Courtyard')

        expect(fn.mock.calls).toEqual([[undefined], ['name'], ['links.website']])
        stop()
      })

      it('should be a readable signal of a path', () => {
        expectTypeOf(invalid({})).toEqualTypeOf<ReadableSignal<string | undefined>>()
      })

      it('should tell the path of a set of fields before the paths of its fields', () => {
        const { fields, $rows } = order()
        const $invalid = invalid(fields)

        $rows([row()])
        validate(fields)
        expect($invalid()).toBe('rows')

        push($rows, row('Thyme'))
        validate(fields)
        expect($invalid()).toBe('rows.0.title')
      })

      it('should tell an empty path for a set of fields given whole', () => {
        const { $rows } = order()

        $rows([])
        validate($rows)

        expect(invalid($rows)()).toBe('')
      })
    })

    describe('reset', () => {
      it('should put the fields back to their initial values', () => {
        const { fields } = garden()

        fields.$name('Courtyard')
        fields.$rows[0].$title('Basil')
        reset(fields)

        expect(values(fields)()).toMatchObject({
          name: '',
          rows: [
            {
              title: 'Mint'
            },
            {
              title: ''
            }
          ]
        })
      })

      it('should drop the errors of the fields', () => {
        const fields = {
          $name: field('', required),
          $email: field<string, 'taken'>('dan@example.com')
        }

        validate(fields)
        fields.$email.$errors(['taken'])
        reset(fields)

        expect(fields.$name.$errors()).toEqual([])
        expect(fields.$email.$errors()).toEqual([])
      })

      it('should make a field follow its initial value again', () => {
        const $known = signal('dan@example.com')
        const $email = field($known)

        $email('other@example.com')
        reset($email)
        $known('den@example.com')

        expect($email()).toBe('den@example.com')
      })

      it('should reset a single field', () => {
        const fields = {
          $email: field(''),
          $password: field('')
        }

        fields.$email('dan@example.com')
        fields.$password('secret')
        reset(fields.$password)

        expect(values(fields)()).toEqual({
          email: 'dan@example.com',
          password: ''
        })
      })

      it('should leave the fields that were never touched as they are', () => {
        const fields = {
          $name: field('Dan', required)
        }

        reset(fields)

        expect(fields.$name()).toBe('Dan')
        expect(fields.$name.$errors()).toEqual([])
      })

      it('should notify subscribers once', () => {
        const fields = {
          $name: field('', required),
          $email: field('', required)
        }
        const $values = values(fields)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($values())
        })

        fields.$name('Dan')
        fields.$email('dan@example.com')
        reset(fields)

        expect(fn).toHaveBeenCalledTimes(4)
        stop()
      })

      it('should bring back the structure a set of fields was created with', () => {
        const { fields, $rows } = order()
        const [first, second] = $rows()

        first.$title('Thyme')
        $rows([first])
        validate(fields)
        expect($rows.$errors()).toEqual(['rowsFew'])

        reset(fields)

        expect($rows()).toHaveLength(2)
        expect($rows()[0]).toBe(first)
        expect($rows()[1]).toBe(second)
        expect(first.$title()).toBe('Mint')
        expect($rows.$errors()).toEqual([])
      })
    })

    describe('unmark', () => {
      it('should drop the errors of the fields and keep their values', () => {
        const fields = {
          $name: field('', required),
          $email: field('', required)
        }
        const $dirty = dirty(fields)

        fields.$email('dan@example.com')
        fields.$email('')
        fields.$name('Dan')
        fields.$name('')
        validate(fields)
        unmark(fields)

        expect(fields.$name.$errors()).toEqual([])
        expect(fields.$email.$errors()).toEqual([])
        expect(values(fields)()).toEqual({
          name: '',
          email: ''
        })

        fields.$name('Dan')
        validate(fields.$email)
        unmark(fields)

        expect(fields.$name()).toBe('Dan')
        expect($dirty()).toBe(true)
      })

      it('should drop the errors written from outside', () => {
        const fields = {
          $email: field<string, 'taken'>('dan@example.com'),
          $name: field<string, 'taken'>('Dan')
        }

        fields.$email.$errors(['taken'])
        fail(fields, {
          name: 'taken'
        })
        unmark(fields)

        expect(fields.$email.$errors()).toEqual([])
        expect(fields.$name.$errors()).toEqual([])
        expect(fields.$email()).toBe('dan@example.com')
      })

      it('should take back the mark of a check that has passed', () => {
        const $name = field('Dan', required)
        const $passed = passed($name)

        validate($name)
        expect($passed()).toBe(true)

        unmark($name)
        expect($passed()).toBe(false)
        expect($name()).toBe('Dan')
      })

      it('should let a field that was not written follow its initial value', () => {
        const $known = signal('dan@example.com')
        const fields = {
          $email: field($known, required),
          $name: field('', required)
        }

        fields.$name('Dan')
        validate(fields)
        unmark(fields)
        $known('den@example.com')

        expect(fields.$email()).toBe('den@example.com')
        expect(fields.$name()).toBe('Dan')
      })

      it('should let the next check mark the fields again', () => {
        const $name = field('', required)

        validate($name)
        unmark($name)

        expect(validate($name)).toBe(false)
        expect($name.$errors()).toEqual(['required'])
      })

      it('should drop the errors of a set of fields and keep its rows', () => {
        const { fields, $rows } = order()
        const [first] = $rows()

        first.$title('')
        $rows([first])
        validate(fields)
        expect($rows.$errors()).toEqual(['rowsFew'])
        expect(first.$title.$errors()).toEqual(['required'])

        unmark(fields)

        expect($rows()).toEqual([first])
        expect(first.$title()).toBe('')
        expect($rows.$errors()).toEqual([])
        expect(first.$title.$errors()).toEqual([])
      })

      it('should notify subscribers once', () => {
        const fields = {
          $name: field('', required),
          $email: field('', required)
        }
        const $errors = errors(fields)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($errors())
        })

        validate(fields)
        unmark(fields)

        expect(fn).toHaveBeenCalledTimes(3)
        expect(fn).toHaveBeenLastCalledWith({})
        stop()
      })
    })

    describe('dirty', () => {
      it('should tell whether a field differs from its initial value', () => {
        const { fields } = garden()
        const $dirty = dirty(fields)

        expect($dirty()).toBe(false)

        fields.links.$website('https://example.com')
        expect($dirty()).toBe(true)
      })

      it('should not be dirty once a field is back to its initial value', () => {
        const $name = field('Dan')
        const $dirty = dirty($name)

        $name('Den')
        $name('Dan')

        expect($dirty()).toBe(false)
      })

      it('should take a field that holds NaN, as an empty input of a number does, for the same value', () => {
        const $amount = field(Number.NaN)
        const $dirty = dirty($amount)

        expect($dirty()).toBe(false)

        $amount(5)
        expect($dirty()).toBe(true)

        $amount(Number.NaN)
        expect($dirty()).toBe(false)

        // An input that was cleared and saved
        $amount(5)
        commit($amount)
        $amount(Number.NaN)
        commit($amount)
        expect($dirty()).toBe(false)
      })

      it('should compare with a reactive initial value as it is now', () => {
        const $known = signal('Dan')
        const $name = field($known)
        const $dirty = dirty($name)

        $name('Den')
        expect($dirty()).toBe(true)

        // What was typed in has been saved elsewhere
        $known('Den')
        expect($dirty()).toBe(false)
      })

      it('should not be dirty after a reset', () => {
        const { fields } = garden()
        const $dirty = dirty(fields)

        fields.$name('Courtyard')
        reset(fields)

        expect($dirty()).toBe(false)
      })

      it('should see the fields of the branch an accessor returns', () => {
        const {
          $type,
          fruit,
          fields
        } = garden()
        const $dirty = dirty(fields)

        $type('fruit')
        fruit.$ripeness('ripe')
        expect($dirty()).toBe(true)

        // The field of the other type keeps what was entered, but it is not in the form now
        $type('water')
        expect($dirty()).toBe(false)
      })

      it('should notify subscribers', () => {
        const $name = field('')
        const $dirty = dirty($name)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($dirty())
        })

        $name('D')
        $name('Da')
        $name('')

        expect(fn.mock.calls).toEqual([[false], [true], [false]])
        stop()
      })

      it('should tell of a set of fields that holds another structure', () => {
        const { fields, $rows } = order()
        const $dirty = dirty(fields)

        expect($dirty()).toBe(false)

        push($rows, row())
        expect($dirty()).toBe(true)

        // The same rows, yet in another list
        deleteIndex($rows, 2)
        expect($dirty()).toBe(true)

        reset(fields)
        expect($dirty()).toBe(false)
      })

      it('should see the fields a set of fields holds', () => {
        const { fields, $rows } = order()
        const $dirty = dirty(fields)

        $rows()[1].$title('Thyme')
        expect($dirty()).toBe(true)

        $rows()[1].$title('Basil')
        expect($dirty()).toBe(false)
      })
    })

    describe('changes', () => {
      it('should leave out a field that holds NaN as it did at first', () => {
        const fields = {
          $name: field('Mint'),
          $amount: field(Number.NaN)
        }
        const $changes = changes(fields)

        expect($changes()).toEqual({})

        fields.$amount(2)
        expect($changes()).toEqual({
          amount: 2
        })

        fields.$amount(Number.NaN)
        expect($changes()).toEqual({})
      })

      it('should give nothing while no field is changed', () => {
        const { fields } = garden()

        expect(changes(fields)()).toEqual({})
      })

      it('should give the values of the changed fields in the shape of the structure', () => {
        const { fields } = garden()
        const $changes = changes(fields)

        fields.$name('Courtyard')
        expect($changes()).toEqual({
          name: 'Courtyard'
        })

        fields.links.$website('https://example.com')
        expect($changes()).toEqual({
          name: 'Courtyard',
          links: {
            website: 'https://example.com'
          }
        })
      })

      it('should give a list that has a change whole', () => {
        const { fields } = garden()

        fields.$rows[1].$title('Basil')

        expect(changes(fields)()).toEqual({
          rows: [
            {
              title: 'Mint'
            },
            {
              title: 'Basil'
            }
          ]
        })
      })

      it('should tell a field that was cleared', () => {
        const fields = {
          $place: field<string | undefined>('Courtyard')
        }

        fields.$place(undefined)

        expect(changes(fields)()).toEqual({
          place: undefined
        })
        expect('place' in changes(fields)()).toBe(true)
      })

      it('should leave out what is not a field', () => {
        const fields = {
          id: 7,
          $name: field('')
        }

        fields.$name('Dan')

        expect(changes(fields)()).toEqual({
          name: 'Dan'
        })
      })

      it('should give the changed fields of the branch an accessor returns', () => {
        const {
          $type,
          fruit,
          fields
        } = garden()

        $type('fruit')
        fruit.$ripeness('ripe')

        expect(changes(fields)()).toEqual({
          details: {
            ripeness: 'ripe'
          }
        })
      })

      it('should forget a change that was taken back', () => {
        const { fields } = garden()
        const $changes = changes(fields)

        fields.$name('Courtyard')
        fields.$name('')

        expect($changes()).toEqual({})
      })

      it('should give a set of fields that holds another structure whole', () => {
        const { fields, $rows } = order()
        const $changes = changes(fields)

        deleteIndex($rows, 0)
        expect($changes()).toEqual({
          rows: [
            {
              title: 'Basil'
            }
          ]
        })

        $rows([])
        expect($changes()).toEqual({
          rows: []
        })
      })

      it('should give a list of a set of fields whole when a field of it is changed', () => {
        const { fields, $rows } = order()

        $rows()[1].$title('Thyme')

        expect(changes(fields)()).toEqual({
          rows: [
            {
              title: 'Mint'
            },
            {
              title: 'Thyme'
            }
          ]
        })
      })

      it('should give the changed fields of a set of fields that is a group', () => {
        const $phone = field('')
        const $changes = changes({
          $contacts: fieldset({
            $phone,
            $email: field('')
          })
        })

        expect($changes()).toEqual({})

        $phone('555')
        expect($changes()).toEqual({
          contacts: {
            phone: '555'
          }
        })
      })
    })

    describe('fill', () => {
      it('should write the values in the shape of the structure', () => {
        const { fields } = garden()

        fill(fields, {
          name: 'Courtyard',
          links: {
            website: 'https://example.com'
          },
          rows: [
            {
              title: 'Basil'
            }
          ]
        })

        expect(values(fields)()).toMatchObject({
          name: 'Courtyard',
          links: {
            website: 'https://example.com'
          },
          rows: [
            {
              title: 'Basil'
            },
            {
              title: ''
            }
          ]
        })
      })

      it('should leave a field with no value given as it is', () => {
        const fields = {
          $email: field('dan@example.com'),
          $password: field('secret')
        }

        fill(fields, {
          email: 'den@example.com'
        })

        expect(values(fields)()).toEqual({
          email: 'den@example.com',
          password: 'secret'
        })
      })

      it('should write as an input does: the fields get dirty and lose their errors', () => {
        const fields = {
          $name: field('', required)
        }

        validate(fields)
        fill(fields, {
          name: 'Dan'
        })

        expect(dirty(fields)()).toBe(true)
        expect(fields.$name.$errors()).toEqual([])
      })

      it('should write to the fields of the branch an accessor returns', () => {
        const {
          $type,
          fields
        } = garden()

        $type('fruit')
        fill(fields, {
          details: {
            ripeness: 'ripe'
          }
        })

        expect(values(fields)().details).toEqual({
          ripeness: 'ripe'
        })
      })

      it('should notify subscribers once', () => {
        const { fields } = garden()
        const $values = values(fields)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($values())
        })

        fill(fields, {
          name: 'Courtyard',
          links: {
            website: 'https://example.com'
          }
        })

        expect(fn).toHaveBeenCalledTimes(2)
        stop()
      })

      it('should write a single field', () => {
        const $name = field('')

        fill($name, 'Dan')
        expect($name()).toBe('Dan')
      })

      it('should write to the rows a set of fields has', () => {
        const { fields, $rows } = order()
        const rows = $rows()

        fill(fields, {
          rows: [
            {
              title: 'Thyme'
            },
            {},
            {
              title: 'Sage'
            }
          ]
        })

        // The rows are made by the one who owns the set
        expect($rows()).toBe(rows)
        expect(values(fields)()).toEqual({
          customer: 'Ann',
          rows: [
            {
              title: 'Thyme'
            },
            {
              title: 'Basil'
            }
          ]
        })
      })
    })

    describe('commit', () => {
      it('should make the values of the fields their initial values', () => {
        const { fields } = garden()
        const $dirty = dirty(fields)

        fields.$name('Courtyard')
        commit(fields)

        expect($dirty()).toBe(false)
        expect(changes(fields)()).toEqual({})
        expect(fields.$name()).toBe('Courtyard')
      })

      it('should make a reset bring the fields back to what was committed', () => {
        const $name = field('')

        $name('Dan')
        commit($name)
        $name('Den')
        reset($name)

        expect($name()).toBe('Dan')
      })

      it('should write the values it is given first', () => {
        const fields = {
          $name: field(''),
          $email: field('')
        }
        const $dirty = dirty(fields)

        fields.$email('typed@example.com')
        // What the server has answered with is where the form starts from now
        commit(fields, {
          name: 'Dan',
          email: 'dan@example.com'
        })

        expect(values(fields)()).toEqual({
          name: 'Dan',
          email: 'dan@example.com'
        })
        expect($dirty()).toBe(false)
      })

      it('should keep the errors of the fields it has not changed', () => {
        const $name = field('', required)

        validate($name)
        commit($name)

        expect($name.$errors()).toEqual(['required'])
      })

      it('should make a field stop following the signal it was created with', () => {
        const $known = signal('Dan')
        const $name = field($known)

        commit($name)
        $known('Den')

        expect($name()).toBe('Dan')
      })

      it('should tell the readers of dirtiness', () => {
        const $name = field('')
        const $dirty = dirty($name)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($dirty())
        })

        $name('Dan')
        commit($name)

        expect(fn.mock.calls).toEqual([[false], [true], [false]])
        stop()
      })

      it('should make the structure a set of fields holds its initial one', () => {
        const { fields, $rows } = order()
        const $dirty = dirty(fields)

        push($rows, row('Thyme'))
        expect($dirty()).toBe(true)

        commit(fields)
        expect($dirty()).toBe(false)

        $rows([])
        reset(fields)
        expect(values($rows)()).toEqual([
          {
            title: 'Mint'
          },
          {
            title: 'Basil'
          },
          {
            title: 'Thyme'
          }
        ])
      })
    })

    describe('valid', () => {
      it('should tell whether every field passes its validators, checked or not', () => {
        const { fields } = garden()
        const $valid = valid(fields)

        expect($valid()).toBe(false)
        // Nothing was checked: no field asks to show an error
        expect(invalid(fields)()).toBeUndefined()

        fields.$name('Courtyard')
        fields.links.$website('https://example.com')
        fields.$rows[1].$title('Basil')

        expect($valid()).toBe(true)
      })

      it('should not pass a field with errors written from outside', () => {
        const fields = {
          $email: field<string, 'required' | 'taken'>('dan@example.com', required)
        }
        const $valid = valid(fields)

        fields.$email.$errors(['taken'])
        expect($valid()).toBe(false)

        fields.$email('den@example.com')
        expect($valid()).toBe(true)
      })

      it('should see the fields of the branch an accessor returns', () => {
        const {
          $type,
          fields
        } = garden()
        const $valid = valid(fields.details)

        expect($valid()).toBe(true)

        $type('fruit')
        expect($valid()).toBe(false)
      })

      it('should run the validators of the changed field alone', () => {
        const name = vi.fn(required)
        const email = vi.fn(required)
        const fields = {
          $name: field('Dan', name),
          $email: field('dan@example.com', email)
        }
        const $valid = valid(fields)
        const stop = effect(() => {
          $valid()
        })

        fields.$email('den@example.com')

        expect(name).toHaveBeenCalledTimes(1)
        expect(email).toHaveBeenCalledTimes(2)
        stop()
      })

      it('should notify subscribers', () => {
        const $name = field('', required)
        const $valid = valid($name)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($valid())
        })

        $name('D')
        $name('Da')
        $name('')

        expect(fn.mock.calls).toEqual([[false], [true], [false]])
        stop()
      })

      it('should not pass while a validator of a set of fields fails', () => {
        const { fields, $rows } = order()
        const $valid = valid(fields)

        expect($valid()).toBe(true)

        deleteIndex($rows, 0)
        expect($valid()).toBe(false)
      })
    })

    describe('passed', () => {
      it('should not tell of a field that was not checked', () => {
        const $name = field('Dan', required)

        expect(passed($name)()).toBe(false)
      })

      it('should tell of a field a check has passed', () => {
        const $name = field('Dan', required)
        const $passed = passed($name)

        validate($name)

        expect($passed()).toBe(true)
      })

      it('should not tell of a field a check has failed', () => {
        const $name = field('', required)
        const $passed = passed($name)

        validate($name)

        expect($passed()).toBe(false)
        expect($name.$errors()).toEqual(['required'])
      })

      it('should take the answer back once the field is changed, until the next check', () => {
        const $name = field('', required)
        const $passed = passed($name)

        $name('Dan')
        expect($passed()).toBe(false)

        validate($name)
        expect($passed()).toBe(true)

        $name('Den')
        expect($passed()).toBe(false)

        validate($name)
        expect($passed()).toBe(true)
      })

      it('should take the answer back after a reset', () => {
        const $name = field('Dan', required)
        const $passed = passed($name)

        validate($name)
        reset($name)

        expect($passed()).toBe(false)
      })

      it('should not tell of a field its validators would fail by now', () => {
        const $password = field('secret')
        const $again = field('secret', value => value !== $password() && 'mismatch')
        const $passed = passed($again)

        validate($again)
        expect($passed()).toBe(true)

        $password('other')
        expect($passed()).toBe(false)
        // The field was not checked again: it shows nothing
        expect($again.$errors()).toEqual([])

        $password('secret')
        expect($passed()).toBe(true)
      })

      it('should not take errors written from outside for a check', () => {
        const $email = field<string, 'required' | 'taken'>('dan@example.com', required)
        const $passed = passed($email)

        $email.$errors([])
        expect($passed()).toBe(false)

        // A writer with nothing to add gives the list back as it is
        $email.$errors(list => list)
        expect($passed()).toBe(false)

        validate($email)
        $email.$errors(['taken'])
        expect($passed()).toBe(false)

        // Taking the errors away is not a check either
        $email.$errors([])
        expect($passed()).toBe(false)
      })

      it('should tell of every field of a structure', () => {
        const { fields } = garden()
        const $passed = passed(fields)

        fields.$name('Courtyard')
        fields.links.$website('https://example.com')
        validate(fields)
        // A row has no title
        expect($passed()).toBe(false)

        fields.$rows[1].$title('Basil')
        validate(fields.$rows)
        expect($passed()).toBe(true)

        fields.$name('Garden')
        expect($passed()).toBe(false)
      })

      it('should see the fields of the branch an accessor returns', () => {
        const {
          $type,
          fruit,
          fields
        } = garden()
        const $passed = passed(fields.details)

        $type('fruit')
        expect($passed()).toBe(false)

        fruit.$ripeness('ripe')
        validate(fields.details)
        expect($passed()).toBe(true)
      })

      it('should notify subscribers', () => {
        const $name = field('Dan', required)
        const $passed = passed($name)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($passed())
        })

        validate($name)
        $name('Den')
        validate($name)

        expect(fn.mock.calls).toEqual([[false], [true], [false], [true]])
        stop()
      })

      it('should tell of a set of fields and of the fields it holds', () => {
        const { $rows } = order()
        const $passed = passed($rows)

        expect($passed()).toBe(false)

        validate($rows)
        expect($passed()).toBe(true)

        // The set was changed, and the new row was not checked
        push($rows, row('Thyme'))
        expect($passed()).toBe(false)

        validate($rows)
        expect($passed()).toBe(true)

        $rows()[2].$title('Sage')
        expect($passed()).toBe(false)
      })
    })

    describe('errors', () => {
      it('should give nothing while no field has errors', () => {
        const { fields } = garden()

        expect(errors(fields)()).toEqual({})
      })

      it('should give the errors by the paths of the fields', () => {
        const { fields } = garden()
        const $errors = errors(fields)

        validate(fields)

        expect($errors()).toEqual({
          name: ['required'],
          'links.website': ['required'],
          'rows.1.title': ['required']
        })

        fields.$name('Courtyard')
        expect($errors()).toEqual({
          'links.website': ['required'],
          'rows.1.title': ['required']
        })
      })

      it('should give the errors written from outside', () => {
        const fields = {
          $email: field<string, 'taken'>('dan@example.com')
        }

        fields.$email.$errors(['taken'])

        expect(errors(fields)()).toEqual({
          email: ['taken']
        })
      })

      it('should be a readable signal of errors by paths', () => {
        expectTypeOf(errors({})).toEqualTypeOf<ReadableSignal<Errors>>()
      })

      it('should give the errors of a set of fields by its path', () => {
        const { fields, $rows } = order()

        $rows([row()])
        validate(fields)

        expect(errors(fields)()).toEqual({
          rows: ['rowsFew'],
          'rows.0.title': ['required']
        })
      })
    })

    describe('fail', () => {
      it('should write the errors to the fields by their paths', () => {
        const { fields } = garden()

        fail(fields, {
          name: ['taken', 'long'],
          'links.website': 'unreachable',
          'rows.1.title': ['taken']
        })

        expect(fields.$name.$errors()).toEqual(['taken', 'long'])
        expect(fields.links.$website.$errors()).toEqual(['unreachable'])
        expect(fields.$rows[1].$title.$errors()).toEqual(['taken'])
        expect(fields.$rows[0].$title.$errors()).toEqual([])
        expect(invalid(fields)()).toBe('name')
      })

      it('should leave the fields it was told nothing of as they are', () => {
        const fields = {
          $name: field('', required),
          $email: field('', required)
        }

        validate(fields)
        fail(fields, {
          email: 'taken',
          name: null,
          other: 'unknown'
        })

        expect(fields.$name.$errors()).toEqual(['required'])
        expect(fields.$email.$errors()).toEqual(['taken'])
      })

      it('should drop the errors of a field it was given an empty list for', () => {
        const $name = field('', required)

        validate($name)
        fail({
          $name
        }, {
          name: []
        })

        expect($name.$errors()).toEqual([])
      })

      it('should write errors that go as the field is changed', () => {
        const fields = {
          $email: field('dan@example.com')
        }

        fail(fields, {
          email: 'taken'
        })
        fields.$email('den@example.com')

        expect(fields.$email.$errors()).toEqual([])
      })

      it('should tell the errors of all the fields at once', () => {
        const { fields } = garden()
        const $errors = errors(fields)
        const fn = vi.fn()
        const stop = effect(() => {
          fn($errors())
        })

        fail(fields, {
          name: 'taken',
          'links.website': 'unreachable'
        })

        expect(fn).toHaveBeenCalledTimes(2)
        stop()
      })

      it('should write the errors to a set of fields by its path', () => {
        const { fields, $rows } = order()

        fail(fields, {
          rows: 'rowsTaken',
          'rows.1.title': 'titleTaken'
        })

        expect($rows.$errors()).toEqual(['rowsTaken'])
        expect($rows()[0].$title.$errors()).toEqual([])
        expect($rows()[1].$title.$errors()).toEqual(['titleTaken'])
      })
    })

    describe('Patch', () => {
      it('should give the types of a part of the values', () => {
        const { fields } = garden()

        expectTypeOf(changes(fields)).toEqualTypeOf<ReadableSignal<Patch<typeof fields>>>()
        expectTypeOf<Patch<typeof fields>>().toEqualTypeOf<{
          name?: string
          links?: {
            website?: string
          }
          rows?: ({
            title?: string
          } | undefined)[]
          details?: {} | {
            ripeness?: string
          }
        }>()

        fill(fields, {
          links: {}
        })
        fill(fields, {
          // @ts-expect-error a value of another type
          name: 1
        })
        fill(fields, {
          // @ts-expect-error an unknown field
          other: ''
        })
        commit(fields, {
          name: 'Courtyard'
        })
      })

      it('should give the types of a part of the values a set of fields holds', () => {
        const { fields } = order()

        expectTypeOf<Patch<typeof fields>>().toEqualTypeOf<{
          customer?: string
          rows?: ({
            title?: string
          } | undefined)[]
        }>()
      })
    })

    describe('Values', () => {
      it('should give the types of the values in the shape of the structure', () => {
        const { fields } = garden()

        expectTypeOf<Values<typeof fields>>().toEqualTypeOf<{
          name: string
          links: {
            website: string
          }
          rows: {
            title: string
          }[]
          details: {} | {
            ripeness: string
          }
        }>()
      })

      it('should give the type of the value of a single field', () => {
        const $place = field<{ $name: string } | undefined>(undefined)

        expectTypeOf<Values<typeof $place>>().toEqualTypeOf<{ $name: string } | undefined>()
      })

      it('should leave the type of what is not a field as it is', () => {
        expectTypeOf<Values<{
          id: number
          $name: ReturnType<typeof field<string>>
        }>>().toEqualTypeOf<{
          id: number
          name: string
        }>()
      })

      it('should give the types of the values a set of fields holds', () => {
        const { fields, $rows } = order()

        expectTypeOf<Values<typeof fields>>().toEqualTypeOf<{
          customer: string
          rows: {
            title: string
          }[]
        }>()
        expectTypeOf(values($rows)).toEqualTypeOf<ReadableSignal<{ title: string }[]>>()
      })
    })
  })
})
