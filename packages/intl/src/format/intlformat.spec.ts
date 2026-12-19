import {
  describe,
  expect,
  it
} from 'vitest'
import { intlformat } from './intlformat.js'

// Counts the instances by giving the number of each in place of a text
function countedConstructor(name: string) {
  let count = 0
  const Constructor = class {
    number = ++count

    format = () => this.number
  }

  Object.defineProperty(Constructor, 'name', {
    value: name
  })

  return Constructor
}

describe('intl', () => {
  describe('format', () => {
    describe('intlformat', () => {
      it('should share an instance between formats with the same options', () => {
        const Constructor = countedConstructor('Shared')
        const options = () => ({
          style: 'percent'
        })

        expect(intlformat(Constructor, options())(1, 'en-US')).toBe(1)
        expect(intlformat(Constructor, options())(1, 'en-US')).toBe(1)
        expect(intlformat(Constructor, options())(1, 'de-DE')).toBe(2)
        expect(intlformat(Constructor, undefined)(1, 'en-US')).toBe(3)
      })

      it('should share an instance with a call that takes the same options', () => {
        const Constructor = countedConstructor('Called')
        const format = intlformat<number, Partial<Record<'style' | 'currency', string>>, number>(Constructor, {
          style: 'currency'
        })

        expect(format(1, 'en-US', {
          currency: 'USD'
        })).toBe(1)
        expect(format(1, 'en-US', {
          currency: 'EUR'
        })).toBe(2)
        expect(format(1, 'en-US', {
          currency: 'USD'
        })).toBe(1)
        expect(format(1, 'en-US')).toBe(3)
      })

      it('should tell the constructors apart', () => {
        const First = countedConstructor('First')
        const Second = countedConstructor('Second')

        expect(intlformat(First, undefined)(1, 'en-US')).toBe(1)
        expect(intlformat(First, {})(1, 'en-US')).toBe(1)
        expect(intlformat(Second, undefined)(1, 'en-US')).toBe(1)
      })

      it('should not keep every instance when the options are always new', () => {
        const Constructor = countedConstructor('Bounded')
        const create = (id: number) => intlformat<number, Record<'id', number>, number>(Constructor, {
          id
        })(1, 'en-US')

        expect(create(0)).toBe(1)
        expect(create(0)).toBe(1)

        for (let id = 1; id <= 600; id++) {
          create(id)
        }

        expect(create(0)).toBe(602)
      })
    })
  })
})
