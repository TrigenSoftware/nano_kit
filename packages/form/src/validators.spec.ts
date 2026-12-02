import {
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  type Field,
  type Validator,
  field
} from './field.js'
import { validate } from './fields.js'
import {
  email,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required
} from './validators.js'

describe('form', () => {
  describe('validators', () => {
    describe('required', () => {
      it('should fail what was not entered', () => {
        const validator = required()

        expect(validator(undefined)).toBe('required')
        expect(validator(null)).toBe('required')
        expect(validator(false)).toBe('required')
        expect(validator(NaN)).toBe('required')
        expect(validator('')).toBe('required')
        expect(validator('  ')).toBe('required')
        expect(validator([])).toBe('required')
      })

      it('should pass what was entered', () => {
        const validator = required()

        expect(validator('a')).toBeFalsy()
        expect(validator(0)).toBeFalsy()
        expect(validator(true)).toBeFalsy()
        expect(validator([0])).toBeFalsy()
        expect(validator({})).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(required('emailRequired')('')).toBe('emailRequired')
      })
    })

    describe('pattern', () => {
      it('should fail a string that does not match', () => {
        const validator = pattern(/^\d+$/)

        expect(validator('12a')).toBe('pattern')
        expect(validator('123')).toBeFalsy()
      })

      it('should pass an empty value', () => {
        const validator = pattern(/^\d+$/)

        expect(validator('')).toBeFalsy()
        expect(validator('  ')).toBeFalsy()
        expect(validator(undefined)).toBeFalsy()
        expect(validator(null)).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(pattern(/^\d+$/, 'digits')('a')).toBe('digits')
      })
    })

    describe('email', () => {
      it('should pass an email address', () => {
        const validator = email()

        expect(validator('dan@example.com')).toBeFalsy()
        expect(validator('dan.o+tag@mail.example.co')).toBeFalsy()
        expect(validator('dan@localhost')).toBeFalsy()
      })

      it('should fail what is not an email address', () => {
        const validator = email()

        expect(validator('dan')).toBe('email')
        expect(validator('dan@')).toBe('email')
        expect(validator('@example.com')).toBe('email')
        expect(validator('dan @example.com')).toBe('email')
        expect(validator('dan@example..com')).toBe('email')
      })

      it('should pass an empty value', () => {
        expect(email()('')).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(email('emailInvalid')('dan')).toBe('emailInvalid')
      })
    })

    describe('min', () => {
      it('should fail a number less than the limit', () => {
        const validator = min(1)

        expect(validator(0)).toBe('min')
        expect(validator(1)).toBeFalsy()
        expect(validator(2)).toBeFalsy()
      })

      it('should pass an empty value', () => {
        const validator = min(1)

        expect(validator(undefined)).toBeFalsy()
        expect(validator(null)).toBeFalsy()
        expect(validator(NaN)).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(min(1, 'amountMin')(0)).toBe('amountMin')
      })
    })

    describe('max', () => {
      it('should fail a number greater than the limit', () => {
        const validator = max(10)

        expect(validator(11)).toBe('max')
        expect(validator(10)).toBeFalsy()
        expect(validator(9)).toBeFalsy()
      })

      it('should pass an empty value', () => {
        expect(max(10)(undefined)).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(max(10, 'amountMax')(11)).toBe('amountMax')
      })
    })

    describe('minLength', () => {
      it('should fail a string shorter than the limit', () => {
        const validator = minLength(3)

        expect(validator('ab')).toBe('minLength')
        expect(validator('abc')).toBeFalsy()
      })

      it('should fail a list shorter than the limit', () => {
        const validator = minLength(2)

        expect(validator([1])).toBe('minLength')
        expect(validator([1, 2])).toBeFalsy()
      })

      it('should pass an empty value', () => {
        const validator = minLength(3)

        expect(validator('')).toBeFalsy()
        expect(validator([])).toBeFalsy()
        expect(validator(undefined)).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(minLength(8, 'passwordShort')('secret')).toBe('passwordShort')
      })
    })

    describe('maxLength', () => {
      it('should fail a string longer than the limit', () => {
        const validator = maxLength(3)

        expect(validator('abcd')).toBe('maxLength')
        expect(validator('abc')).toBeFalsy()
      })

      it('should fail a list longer than the limit', () => {
        const validator = maxLength(2)

        expect(validator([1, 2, 3])).toBe('maxLength')
        expect(validator([1, 2])).toBeFalsy()
      })

      it('should pass an empty value', () => {
        expect(maxLength(3)(undefined)).toBeFalsy()
      })

      it('should tell the error it was given', () => {
        expect(maxLength(200, 'bioLong')('a'.repeat(201))).toBe('bioLong')
      })
    })

    describe('with a field', () => {
      it('should tell the errors of every rule that fails', () => {
        const $email = field('', required(), email())
        const $password = field('secret', required(), minLength(8), pattern(/\d/, 'digit'))

        validate({
          $email,
          $password
        })

        expect($email.$errors()).toEqual(['required'])
        expect($password.$errors()).toEqual(['minLength', 'digit'])
      })

      it('should check an optional field once it is filled', () => {
        const $email = field('', email())

        expect(validate($email)).toBe(true)

        $email('dan')
        expect(validate($email)).toBe(false)
        expect($email.$errors()).toEqual(['email'])
      })

      it('should ask a list for an item', () => {
        const $tags = field<string[]>([], required(), maxLength(2))

        validate($tags)
        expect($tags.$errors()).toEqual(['required'])

        $tags(['a', 'b', 'c'])
        validate($tags)
        expect($tags.$errors()).toEqual(['maxLength'])
      })

      it('should infer the errors of a field from its validators', () => {
        const $email = field('', required(), email('emailInvalid'))
        const $amount = field(undefined as number | undefined, required('amountRequired'), min(1), max(10))
        const $tags = field([] as string[], minLength(1), maxLength(5, 'tagsMany'))

        expectTypeOf($email).toEqualTypeOf<Field<string, 'required' | 'emailInvalid'>>()
        expectTypeOf($amount).toEqualTypeOf<Field<number | undefined, 'amountRequired' | 'min' | 'max'>>()
        expectTypeOf($tags).toEqualTypeOf<Field<string[], 'minLength' | 'tagsMany'>>()
        expectTypeOf(required()).toEqualTypeOf<Validator<unknown, 'required'>>()

        // A rule that was given no error tells its own name, whatever stands beside it
        expectTypeOf(field('', required('nameRequired'), email(), pattern(/a/), minLength(1), maxLength(2)))
          .toEqualTypeOf<Field<string, 'nameRequired' | 'email' | 'pattern' | 'minLength' | 'maxLength'>>()
        expectTypeOf(field(0, min(1, 'low'), max(2), required()))
          .toEqualTypeOf<Field<number, 'low' | 'max' | 'required'>>()

        // @ts-expect-error a rule of a string for a number
        field(0, email())
        // @ts-expect-error a rule of a number for a string
        field('', min(1))
        // @ts-expect-error a rule of a length for a number
        field(0, minLength(1))
      })
    })
  })
})
