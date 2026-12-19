import {
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  append,
  drop,
  map,
  prepend,
  restore,
  sort
} from './index.js'

type List = number[] | null

const ascending = (a: number, b: number) => a - b

describe('query', () => {
  describe('array', () => {
    describe('append', () => {
      it('should add a value to the end', () => {
        expect(append([1, 2], 3)).toEqual([1, 2, 3])
      })

      it('should make an array of the value when there is none', () => {
        expect(append<List>(null, 1)).toEqual([1])
      })

      it('should keep the type of the value', () => {
        expectTypeOf(append(null as List, 1)).toEqualTypeOf<List>()
      })
    })

    describe('prepend', () => {
      it('should add a value to the start', () => {
        expect(prepend([2, 3], 1)).toEqual([1, 2, 3])
      })

      it('should make an array of the value when there is none', () => {
        expect(prepend<List>(null, 1)).toEqual([1])
      })
    })

    describe('drop', () => {
      it('should remove the matching values', () => {
        expect(drop([1, 2, 3, 2], value => value === 2)).toEqual([1, 3])
      })

      it('should pass the index to the predicate', () => {
        expect(drop([5, 5, 5], (_, index) => index === 1)).toEqual([5, 5])
      })

      it('should keep the empty value', () => {
        expect(drop<List>(null, () => true)).toBe(null)
      })
    })

    describe('map', () => {
      it('should map every value with its index', () => {
        expect(map([1, 2, 3], (value, index) => value * 10 + index)).toEqual([10, 21, 32])
      })

      it('should keep the empty value', () => {
        expect(map<List>(null, value => value * 2)).toBe(null)
      })
    })

    describe('sort', () => {
      it('should sort values', () => {
        expect(sort([3, 1, 2], ascending)).toEqual([1, 2, 3])
      })

      it('should not change the array', () => {
        const array = [3, 1, 2]

        sort(array, ascending)

        expect(array).toEqual([3, 1, 2])
      })

      it('should keep the empty value', () => {
        expect(sort<List>(null, ascending)).toBe(null)
      })
    })

    describe('restore', () => {
      const isTwo = (value: number) => value === 2
      const isEven = (value: number) => value % 2 === 0

      it('should put a value back at its previous index', () => {
        expect(restore([1, 3], [1, 2, 3], isTwo)).toEqual([1, 2, 3])
      })

      it('should keep values written since', () => {
        expect(restore([1, 3, 4], [1, 2, 3], isTwo)).toEqual([1, 2, 3, 4])
      })

      it('should put back every removed value', () => {
        expect(restore([1, 3, 5], [1, 2, 3, 4, 5, 6], isEven)).toEqual([1, 2, 3, 4, 5, 6])
      })

      it('should put a value back into an empty array', () => {
        expect(restore([], [2], isTwo)).toEqual([2])
      })

      it('should put a value at the end when the array became shorter', () => {
        expect(restore([1], [1, 3, 4, 2], isTwo)).toEqual([1, 2])
      })

      it('should not change the arrays', () => {
        const array = [1, 3]
        const prev = [1, 2, 3]

        restore(array, prev, isTwo)

        expect([array, prev]).toEqual([[1, 3], [1, 2, 3]])
      })

      it('should keep the array when it holds the value again', () => {
        const array = [2, 1, 3]

        expect(restore(array, [1, 2, 3], isTwo)).toBe(array)
      })

      it('should keep the array when the previous one did not hold the value', () => {
        const array = [1, 3]

        expect(restore(array, [1, 3], isTwo)).toBe(array)
      })

      it('should keep the array when there is no previous one', () => {
        const array = [1, 3]

        expect(restore<List>(array, null, isTwo)).toBe(array)
      })

      it('should keep the empty value', () => {
        expect(restore<List>(null, [1, 2, 3], isTwo)).toBe(null)
      })
    })
  })
})
