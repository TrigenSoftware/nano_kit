import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  push,
  signal,
  updateArray
} from '@nano_kit/store'
import {
  type Validator,
  failures,
  field
} from './field.js'
import {
  errors,
  passed,
  reset,
  valid,
  validate
} from './fields.js'
import { fieldset } from './fieldset.js'
import { form } from './form.js'
import { schema } from './schema.js'
import { required } from './validators.js'

interface Problem {
  message: string
  path?: (PropertyKey | { key: PropertyKey })[]
}

interface Registration {
  email: string
  password: string
  again: string
}

interface Named {
  name: string
}

// A schema as a library gives it: what the specification asks for
function standard<I>(check: (value: I) => (Problem | false)[]) {
  return {
    '~standard': {
      version: 1 as const,
      vendor: 'test',
      validate: vi.fn((value: unknown): { issues?: Problem[] } => {
        const issues = check(value as I).filter(Boolean) as Problem[]

        return issues.length
          ? {
            issues
          }
          : {}
      }),
      types: undefined as {
        input: I
        output: I
      } | undefined
    }
  }
}

function registration() {
  return standard<Registration>(values => [
    !values.email.includes('@') && {
      message: 'emailInvalid',
      path: ['email']
    },
    values.password.length < 8 && {
      message: 'passwordShort',
      path: ['password']
    },
    values.password !== values.again && {
      message: 'mismatch',
      path: ['again']
    }
  ])
}

function account(email = '', password = '', again = '') {
  return {
    $email: field(email),
    $password: field(password),
    $again: field(again)
  }
}

// Every row of a list is to have a name
function names() {
  return standard<Named[]>(rows => rows.map((row, index) => !row.name && {
    message: 'nameRequired',
    path: [index, 'name']
  }))
}

function row(name = '') {
  return {
    $name: field(name)
  }
}

describe('form', () => {
  describe('schema', () => {
    it('should tell a field the messages of the problems of the schema', () => {
      const $age = field(1.5, schema(standard<number>(value => [
        !Number.isInteger(value) && {
          message: 'ageInteger'
        },
        value < 18 && {
          message: 'ageAdult'
        }
      ])))

      expect(validate($age)).toBe(false)
      expect($age.$errors()).toEqual(['ageInteger', 'ageAdult'])

      $age(18)
      expect(validate($age)).toBe(true)
      expect($age.$errors()).toEqual([])
    })

    it('should stand beside the other validators of a field', () => {
      const $name = field('', required('nameRequired'), schema(standard<string>(value => [
        value.length < 3 && {
          message: 'nameShort'
        }
      ])))

      expect(validate($name)).toBe(false)
      expect($name.$errors()).toEqual(['nameRequired', 'nameShort'])
    })

    it('should let every value pass when the schema answers later', () => {
      const late = {
        '~standard': {
          validate: () => Promise.resolve({
            issues: [
              {
                message: 'late'
              }
            ]
          })
        }
      }
      const $name = field('', schema(late))

      expect(validate($name)).toBe(true)
      expect($name.$errors()).toEqual([])
    })

    describe('on a set of fields', () => {
      it('should hand the problems to the fields by their paths', () => {
        const fields = account('', 'secret', 'secret')
        const $fields = fieldset(fields, schema(registration()))

        expect(validate($fields)).toBe(false)
        expect(fields.$email.$errors()).toEqual(['emailInvalid'])
        expect(fields.$password.$errors()).toEqual(['passwordShort'])
        expect(fields.$again.$errors()).toEqual([])
        expect($fields.$errors()).toEqual([])
        expect(errors($fields)()).toEqual({
          email: ['emailInvalid'],
          password: ['passwordShort']
        })
      })

      it('should pass the values the schema takes', () => {
        const $fields = fieldset(account('ann@example.com', 'secret12', 'secret12'), schema(registration()))

        expect(validate($fields)).toBe(true)
        expect(errors($fields)()).toEqual({})
      })

      it('should let a field that is checked alone know the schema', () => {
        const fields = account()

        fieldset(fields, schema(registration()))

        expect(validate(fields.$email)).toBe(false)
        expect(fields.$email.$errors()).toEqual(['emailInvalid'])
        // The others were not checked: they show nothing
        expect(fields.$password.$errors()).toEqual([])
      })

      it('should follow the values of the other fields', () => {
        const fields = account('ann@example.com', 'secret12')
        const $fields = fieldset(fields, schema(registration()))

        expect(validate($fields)).toBe(false)
        expect(fields.$again.$errors()).toEqual(['mismatch'])

        // The other field is fixed: the error goes without a new check
        fields.$password('')
        expect(fields.$again.$errors()).toEqual([])

        fields.$password('secret12')
        expect(fields.$again.$errors()).toEqual(['mismatch'])
      })

      it('should tell the problems of a field after the errors of its own validators', () => {
        const fields = {
          ...account(),
          $email: field('', required('emailRequired'))
        }
        const $fields = fieldset(fields, schema(registration()))

        validate($fields)
        expect(fields.$email.$errors()).toEqual(['emailRequired', 'emailInvalid'])
      })

      it('should count in the readings of the fields', () => {
        const fields = account('', 'secret12', 'secret12')
        const $fields = fieldset(fields, schema(registration()))
        const $valid = valid($fields)
        const $passed = passed($fields)

        expect($valid()).toBe(false)
        expect(failures(fields.$email)()).toEqual(['emailInvalid'])

        validate($fields)
        expect($passed()).toBe(false)

        fields.$email('ann@example.com')
        expect($valid()).toBe(true)

        validate($fields)
        expect($passed()).toBe(true)
      })

      it('should give a field the problems of the paths under its own', () => {
        const $address = field({
          city: ''
        })
        const $fields = fieldset({
          $address
        }, schema(standard<{ address: { city: string } }>(values => [
          !values.address.city && {
            message: 'cityRequired',
            path: ['address', 'city']
          }
        ])))

        expect(validate($fields)).toBe(false)
        expect($address.$errors()).toEqual(['cityRequired'])
        expect($fields.$errors()).toEqual([])
      })

      it('should give a set inside the problems of its own path and its fields the ones under it', () => {
        const first = row()
        const $rows = fieldset([first])
        const $fields = fieldset({
          $rows
        }, schema(standard<{ rows: Named[] }>(values => [
          values.rows.length < 2 && {
            message: 'rowsFew',
            path: ['rows']
          },
          !values.rows[0].name && {
            message: 'nameRequired',
            path: ['rows', 0, 'name']
          }
        ])))

        expect(validate($fields)).toBe(false)
        expect($rows.$errors()).toEqual(['rowsFew'])
        expect(first.$name.$errors()).toEqual(['nameRequired'])
        expect($fields.$errors()).toEqual([])
      })

      it('should tell itself the problems no field has taken', () => {
        const $fields = fieldset(account(), schema(standard<Registration>(() => [
          {
            message: 'formInvalid'
          },
          {
            message: 'phoneRequired',
            path: ['phone']
          }
        ])))

        expect(validate($fields)).toBe(false)
        expect($fields.$errors()).toEqual(['formInvalid', 'phoneRequired'])
        expect(errors($fields)()).toEqual({
          '': ['formInvalid', 'phoneRequired']
        })
      })

      it('should read a path written with segments', () => {
        const fields = account()
        const $fields = fieldset(fields, schema(standard<Registration>(() => [
          {
            message: 'emailInvalid',
            path: [
              {
                key: 'email'
              }
            ]
          }
        ])))

        validate($fields)
        expect(fields.$email.$errors()).toEqual(['emailInvalid'])
      })

      it('should hand the problems to the rows of a list', () => {
        const first = row('Mint')
        const second = row()
        const $rows = fieldset([first, second], schema(names()))

        expect(validate($rows)).toBe(false)
        expect(first.$name.$errors()).toEqual([])
        expect(second.$name.$errors()).toEqual(['nameRequired'])
        expect(errors($rows)()).toEqual({
          '1.name': ['nameRequired']
        })
      })

      it('should hand the problems to a row added later with the next check of the set', () => {
        const added = row()
        const $rows = fieldset([row('Mint')], schema(names()))

        expect(validate($rows)).toBe(true)

        push($rows, added)
        expect(validate($rows)).toBe(false)
        expect(added.$name.$errors()).toEqual(['nameRequired'])

        added.$name('Basil')
        expect(validate($rows)).toBe(true)
      })

      it('should hand the problems to a row that was checked alone before the set has seen it', () => {
        const added = row()
        const $rows = fieldset([row('Mint')], schema(names()))

        push($rows, added)
        // The set has not been checked since the row was added: the row knows no schema yet
        expect(validate(added.$name)).toBe(true)

        expect(validate($rows)).toBe(false)
        expect(added.$name.$errors()).toEqual(['nameRequired'])
      })

      it('should follow a row to its new place in the list', () => {
        const first = row()
        const second = row('Basil')
        const $rows = fieldset([first, second], schema(names()))

        validate($rows)
        expect(errors($rows)()).toEqual({
          '0.name': ['nameRequired']
        })

        updateArray($rows, (rows) => {
          rows.reverse()
        })
        expect(first.$name.$errors()).toEqual(['nameRequired'])
        expect(second.$name.$errors()).toEqual([])
        expect(errors($rows)()).toEqual({
          '1.name': ['nameRequired']
        })
      })

      it('should let a field learn of the schemas of two sets', () => {
        const fields = account()
        const $account = fieldset(fields, schema(registration()))
        const $fields = fieldset({
          $account
        }, schema(standard<{ account: Registration }>(values => [
          !values.account.email.endsWith('.org') && {
            message: 'emailForeign',
            path: ['account', 'email']
          }
        ])))

        expect(validate($fields)).toBe(false)
        expect(fields.$email.$errors()).toEqual(['emailInvalid', 'emailForeign'])

        fields.$email('ann@example.com')
        validate($fields)
        expect(fields.$email.$errors()).toEqual(['emailForeign'])
      })

      it('should hand the problems to the fields behind an accessor', () => {
        const $company = field('')
        const $business = signal(false)
        const $fields = fieldset({
          details: () => ($business()
            ? {
              $company
            }
            : {})
        }, schema(standard<{ details: { company?: string } }>(values => [
          values.details.company === '' && {
            message: 'companyRequired',
            path: ['details', 'company']
          }
        ])))

        expect(validate($fields)).toBe(true)

        $business(true)
        expect(validate($fields)).toBe(false)
        expect($company.$errors()).toEqual(['companyRequired'])
      })

      it('should take a function that builds the structure', () => {
        const first = row()

        fieldset(() => [first], schema(names()))

        expect(validate(first.$name)).toBe(false)
        expect(first.$name.$errors()).toEqual(['nameRequired'])
      })

      it('should ask the schema as the set is created and keep the answer until a value changes', () => {
        const rules = registration()
        const fields = account()

        fieldset(fields, schema(rules))
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(1)

        validate(fields.$email)
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(1)

        fields.$email('ann')
        fields.$email('ann@example.com')
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(1)

        validate(fields.$email)
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(2)
      })

      it('should ask the schema once for the values, whatever the count of the fields', () => {
        const rules = registration()
        const fields = account()
        const $fields = fieldset(fields, schema(rules))

        validate($fields)
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(1)
        expect(rules['~standard'].validate).toHaveBeenLastCalledWith({
          email: '',
          password: '',
          again: ''
        })

        validate($fields)
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(1)

        fields.$email('ann@example.com')
        validate($fields)
        expect(rules['~standard'].validate).toHaveBeenCalledTimes(2)
      })

      it('should stand beside the other validators of the set', () => {
        const fields = account('ann@example.com', 'secret12', 'secret12')
        const $fields = fieldset(
          fields,
          values => values.email.endsWith('@example.com') && 'emailReserved' as const,
          schema(registration())
        )

        expect(validate($fields)).toBe(false)
        expect($fields.$errors()).toEqual(['emailReserved'])

        fields.$again('')
        expect(validate($fields)).toBe(false)
        expect(fields.$again.$errors()).toEqual(['mismatch'])
      })

      it('should let a reset drop the problems', () => {
        const fields = account()
        const $fields = fieldset(fields, schema(registration()))

        validate($fields)
        reset($fields)
        expect(errors($fields)()).toEqual({})
      })

      it('should stop a submit of a form until the schema takes the values', async () => {
        const onSubmit = vi.fn()
        const fields = account('ann@example.com', 'secret12')
        const $fields = fieldset(fields, schema(registration()))
        const [{ submit }] = form($fields, onSubmit)

        expect(await submit()).toBe(false)
        expect(fields.$again.$errors()).toEqual(['mismatch'])
        expect(onSubmit).not.toHaveBeenCalled()

        fields.$again('secret12')
        expect(await submit()).toBe(true)
        expect(onSubmit).toHaveBeenCalledWith({
          email: 'ann@example.com',
          password: 'secret12',
          again: 'secret12'
        })
      })
    })

    it('should infer the types of the values and the errors', () => {
      const $fields = fieldset(account(), schema(registration()))

      expectTypeOf(schema(registration())).toEqualTypeOf<Validator<Registration, string>>()
      expectTypeOf($fields.$errors()).toEqualTypeOf<readonly string[]>()
      expectTypeOf(field(18, schema(standard<number>(() => []))).$errors()).toEqualTypeOf<readonly string[]>()
      // A structure with fields created in place
      expectTypeOf(fieldset({
        $email: field(''),
        $password: field(''),
        $again: field('')
      }, schema(registration())).$errors()).toEqualTypeOf<readonly string[]>()

      // What the types turn down is not run: the schema would get the values it is not written for
      expectTypeOf(() => {
        // @ts-expect-error a schema of other values
        field('', schema(standard<number>(() => [])))
        fieldset({
          $email: field('')
        // @ts-expect-error the set has no fields the schema asks for
        }, schema(registration()))
      }).toBeFunction()
    })
  })
})
