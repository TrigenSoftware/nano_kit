import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  type ReadableSignal,
  type SignalishValue,
  type WritableSignal,
  effect,
  signal,
  isSignal,
  computed,
  isWritable
} from 'agera'
import { push } from './array.js'
import { record } from './record.js'
import { toggleOf } from './toggle.js'

type Size = 'small' | 'medium' | 'large'

describe('kida', () => {
  describe('toggleOf', () => {
    describe('array', () => {
      it('should tell whether the array includes the value', () => {
        const $parts = signal(['leaves', 'soil'])
        const $leaves = toggleOf($parts, 'leaves')

        expect($leaves).toSatisfy(isSignal)
        expect($leaves()).toBe(true)
        expect(toggleOf($parts, 'roots')()).toBe(false)

        $parts(['soil'])

        expect($leaves()).toBe(false)
      })

      it('should add the value to the end when `true` is written and remove it when `false` is', () => {
        const $parts = signal(['leaves', 'soil'])
        const $leaves = toggleOf($parts, 'leaves')

        $leaves(false)

        expect($parts()).toEqual(['soil'])

        $leaves(true)

        expect($parts()).toEqual(['soil', 'leaves'])
      })

      it('should remove every occurrence of the value', () => {
        const $parts = signal(['leaves', 'soil', 'leaves'])

        toggleOf($parts, 'leaves')(false)

        expect($parts()).toEqual(['soil'])
      })

      it('should tell objects apart by reference', () => {
        const monstera = {
          name: 'Monstera'
        }
        const $plants = signal([monstera])

        toggleOf($plants, {
          name: 'Monstera'
        })(false)

        expect($plants()).toEqual([monstera])

        toggleOf($plants, monstera)(false)

        expect($plants()).toEqual([])
      })

      it('should leave the array as it is when nothing changes', () => {
        const parts = ['leaves']
        const $parts = signal(parts)

        toggleOf($parts, 'leaves')(true)
        toggleOf($parts, 'soil')(false)

        expect($parts()).toBe(parts)
      })

      it('should take a function of the previous value', () => {
        const $parts = signal(['leaves'])
        const $leaves = toggleOf($parts, 'leaves')
        const $soil = toggleOf($parts, 'soil')

        $leaves(leaves => leaves)
        $soil(soil => soil)

        expect($parts()).toEqual(['leaves'])

        $leaves(leaves => !leaves)
        $soil(soil => !soil)

        expect($parts()).toEqual(['soil'])
      })

      it('should notify only the listeners of the value that has changed', () => {
        const $parts = signal(['leaves'])
        const $leaves = toggleOf($parts, 'leaves')
        const $soil = toggleOf($parts, 'soil')
        const leavesListener = vi.fn()
        const soilListener = vi.fn()
        const off = effect(() => {
          leavesListener($leaves())
        })
        const offSoil = effect(() => {
          soilListener($soil())
        })

        $soil(true)

        expect(leavesListener).toHaveBeenCalledTimes(1)
        expect(soilListener).toHaveBeenCalledTimes(2)
        expect(soilListener).toHaveBeenLastCalledWith(true)

        off()
        offSoil()
      })

      it('should work with a dynamic value', () => {
        const $parts = signal(['leaves'])
        const $part = signal('soil')
        const $on = toggleOf($parts, $part)

        expect($on()).toBe(false)

        $on(true)

        expect($on()).toBe(true)

        $part('roots')

        expect($on()).toBe(false)

        $part('leaves')
        $on(false)

        expect($parts()).toEqual(['soil'])
      })

      it('should not subscribe the writing effect to the array and to the value', () => {
        const $parts = signal(['leaves'])
        const $part = signal('soil')
        const $on = toggleOf($parts, $part)
        const listener = vi.fn(() => {
          $on(true)
        })
        const off = effect(listener)

        push($parts, 'roots')
        $part('stem')

        expect(listener).toHaveBeenCalledTimes(1)

        off()
      })

      it('should write to an array inside of an object', () => {
        const $plant = record({
          name: 'Monstera',
          parts: ['leaves']
        })

        toggleOf($plant.$parts, 'soil')(true)

        expect($plant()).toEqual({
          name: 'Monstera',
          parts: ['leaves', 'soil']
        })
      })

      it('should be read-only when the array is', () => {
        const $parts = signal(['leaves'])
        const $leaves = toggleOf(computed(() => $parts()), 'leaves')

        expectTypeOf($leaves).toEqualTypeOf<ReadableSignal<boolean>>()
        expect($leaves()).toBe(true)
        expect(isWritable($leaves)).toBe(false)
        expect(isWritable(toggleOf($parts, 'leaves'))).toBe(true)
      })
    })

    describe('one value', () => {
      it('should tell whether the signal holds the value', () => {
        const $size = signal<Size>('small')
        const $small = toggleOf($size, 'small')

        expect($small).toSatisfy(isSignal)
        expect($small()).toBe(true)
        expect(toggleOf($size, 'large')()).toBe(false)

        $size('large')

        expect($small()).toBe(false)
      })

      it('should tell whether there is no value', () => {
        const $size = signal<Size>()
        const $any = toggleOf($size, undefined)

        expect($any()).toBe(true)

        $size('small')

        expect($any()).toBe(false)

        $any(true)

        expect($size()).toBeUndefined()
      })

      it('should set the value when `true` is written', () => {
        const $size = signal<Size>('small')
        const $large = toggleOf($size, 'large')

        $large(true)

        expect($size()).toBe('large')

        $large(true)

        expect($size()).toBe('large')
      })

      it('should clear the value to `undefined` when `false` is written', () => {
        const $size = signal<Size | undefined>('small')

        toggleOf($size, 'small')(false)

        expect($size()).toBeUndefined()
      })

      it('should leave another value as it is when `false` is written', () => {
        const $size = signal<Size | undefined>('small')

        toggleOf($size, 'large')(false)

        expect($size()).toBe('small')
      })

      it('should take a function of the previous value', () => {
        const $size = signal<Size | undefined>('small')
        const $small = toggleOf($size, 'small')
        const $large = toggleOf($size, 'large')

        $small(small => small)
        $large(large => large)

        expect($size()).toBe('small')

        $large(large => !large)

        expect($size()).toBe('large')

        $large(large => !large)

        expect($size()).toBeUndefined()
      })

      it('should notify only the listeners of the values that have changed', () => {
        const $size = signal<Size>('small')
        const sizes: Size[] = ['small', 'medium', 'large']
        const listeners = sizes.map(() => vi.fn())
        const offs = sizes.map((size, i) => {
          const $on = toggleOf($size, size)

          return effect(() => {
            listeners[i]($on())
          })
        })

        toggleOf($size, 'large')(true)

        expect(listeners.map(({ mock }) => mock.calls.flat())).toEqual([
          [true, false],
          [false],
          [false, true]
        ])

        offs.forEach((off) => {
          off()
        })
      })

      it('should work with a dynamic value', () => {
        const $size = signal<Size>('small')
        const $option = signal<Size>('large')
        const $on = toggleOf($size, $option)

        expect($on()).toBe(false)

        $option('small')

        expect($on()).toBe(true)

        $option('medium')
        $on(true)

        expect($size()).toBe('medium')
      })

      it('should be read-only when the signal is', () => {
        const $size = signal<Size>('small')
        const $small = toggleOf(computed(() => $size()), 'small')

        expectTypeOf($small).toEqualTypeOf<ReadableSignal<boolean>>()
        expect($small()).toBe(true)
        expect(isWritable($small)).toBe(false)
        expect(isWritable(toggleOf($size, 'small'))).toBe(true)
      })
    })

    it('should let `false` be written only where the signal can be cleared', () => {
      const $on = toggleOf(signal<Size>('small'), 'small')

      expectTypeOf(toggleOf(signal<Size[]>([]), 'small')).toEqualTypeOf<WritableSignal<boolean>>()
      expectTypeOf(toggleOf(signal<Size>(), 'small')).toEqualTypeOf<WritableSignal<boolean>>()
      expectTypeOf($on).toEqualTypeOf<((value: true) => void) & ReadableSignal<boolean>>()
      expectTypeOf<SignalishValue<typeof $on>>().toEqualTypeOf<boolean>()
      expect($on()).toBe(true)
    })

    it('should take the type parameter of a generic function', () => {
      const $size = signal<Size>('small')
      const $sizes = signal<Size[]>([])
      const choose = <T extends string>($one: WritableSignal<T>, $many: WritableSignal<T[]>, value: T) => {
        toggleOf($one, value)(true)
        toggleOf($many, value)(true)
      }

      choose($size, $sizes, 'large')

      expect($size()).toBe('large')
      expect($sizes()).toEqual(['large'])
    })

    it('should reject an array for one value and a value of another type', () => {
      const $size = signal<Size>('small')
      const $sizes = signal<Size[]>([])

      // What the types turn down is not run: `true` would put the value in place of the missing array
      expectTypeOf(() => {
        // @ts-expect-error the array may be missing
        toggleOf(signal<Size[]>(), 'small')
        // @ts-expect-error the signal holds one value or an array
        toggleOf(signal<Size | Size[]>('small'), 'small')
        // @ts-expect-error the value is the whole array
        toggleOf($sizes, ['small'])
        // @ts-expect-error the one value is an array
        toggleOf(signal<[number, number]>([0, 10]), [0, 10])
        // @ts-expect-error there is no such value
        toggleOf($sizes, 'tiny')
        // @ts-expect-error there is no such value
        toggleOf($size, 'tiny')
      }).toBeFunction()
    })
  })
})
