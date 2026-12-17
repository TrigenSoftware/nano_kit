import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  type ReadableSignal,
  batch,
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  type CacheKey,
  client,
  preserve,
  queryKey,
  required
} from './index.js'

const PlantsKey = queryKey<[garden: string, search: string], string[]>('preservePlants')
const gardens: Record<string, string[]> = {
  a: ['rose', 'tulip', 'zinnia'],
  b: ['fern']
}
const findPlants = (garden: string, search: string) => (
  search === '!'
    ? Promise.reject(new Error('Bad search'))
    : Promise.resolve(gardens[garden].filter(plant => plant.includes(search)))
)

/**
 * Shows the plants of a garden.
 * @param keep - The predicate of `preserve`.
 * @returns What the query and `preserve` over it give.
 */
function show(keep?: (params: Partial<[string, string]>, preservedParams: [string, string]) => boolean) {
  const { query, invalidate } = client()
  const $garden = signal<string | undefined>('a')
  const $search = signal('')
  const [$data, $error, , $key] = query(PlantsKey, [required($garden), $search], findPlants)
  const [$plants, $plantsKey, $preserved] = preserve($data, $key, keep)
  const off = effect(() => {
    $plants()
  })

  return {
    off,
    invalidate,
    $garden,
    $search,
    $data,
    $error,
    $key,
    $plants,
    $plantsKey,
    $preserved
  }
}

describe('query', () => {
  describe('preserve', () => {
    it('should show the data and the key of the previous key while the current one loads', async () => {
      const { off, $search, $data, $key, $plants, $plantsKey, $preserved } = show()

      await waitTasks($data)

      const prevKey = $key()

      $search('z')

      expect($plants()).toEqual(['rose', 'tulip', 'zinnia'])
      expect($plantsKey()).toBe(prevKey)
      expect($preserved()).toBe(true)

      off()
    })

    it('should show the data and the key of the current key once its data comes', async () => {
      const { off, $search, $data, $key, $plants, $plantsKey, $preserved } = show()

      await waitTasks($data)
      $search('z')
      await waitTasks($data)

      expect($plants()).toEqual(['zinnia'])
      expect($plantsKey()).toBe($key())
      expect($preserved()).toBe(false)

      off()
    })

    it('should preserve nothing when there was no data', () => {
      const { off, $search, $key, $plants, $plantsKey, $preserved } = show()

      $search('z')

      expect($plants()).toBe(null)
      expect($plantsKey()).toBe($key())
      expect($preserved()).toBe(false)

      off()
    })

    it('should not preserve the data that the shown key itself loses', async () => {
      const { off, invalidate, $data, $plants, $preserved } = show()

      await waitTasks($data)
      invalidate(PlantsKey)

      expect($plants()).toBe(null)
      expect($preserved()).toBe(false)

      off()
    })

    it('should not take the same key built again for another one', () => {
      const $data = signal<string | null>('data')
      const $key = signal(PlantsKey('a', ''))
      const [$shown, , $preserved] = preserve($data, $key)
      const off = effect(() => {
        $shown()
      })

      batch(() => {
        $data(null)
        $key(PlantsKey('a', ''))
      })

      expect($shown()).toBe(null)
      expect($preserved()).toBe(false)

      off()
    })

    it('should ask the predicate by the current parameters and the ones of the preserved data', async () => {
      const keep = vi.fn(() => true)
      const { off, $search, $data } = show(keep)

      await waitTasks($data)
      $search('z')
      $search('zi')

      expect(keep).toHaveBeenLastCalledWith(['a', 'zi'], ['a', ''])

      off()
    })

    it('should give the predicate no parameters while the query is skipped', async () => {
      const keep = vi.fn(() => true)
      const { off, $garden, $data } = show(keep)

      await waitTasks($data)
      $garden(undefined)

      expect(keep).toHaveBeenLastCalledWith([], ['a', ''])

      off()
    })

    it('should not preserve the data that the predicate rejects', async () => {
      const { off, $garden, $data, $key, $plants, $plantsKey, $preserved } = show(
        ([garden], [preservedGarden]) => garden === preservedGarden
      )

      await waitTasks($data)
      $garden('b')

      expect($plants()).toBe(null)
      expect($plantsKey()).toBe($key())
      expect($preserved()).toBe(false)

      off()
    })

    it('should drop the preserved data once a signal of the predicate rejects it', async () => {
      const { off, $search, $data, $error, $plants } = show(() => !$error())

      await waitTasks($data)
      $search('!')

      expect($plants()).not.toBe(null)

      await waitTasks($data)

      expect($error()).toBe('Bad search')
      expect($plants()).toBe(null)

      off()
    })

    it('should type what it shows by the query', () => {
      const { off, $plants, $plantsKey } = show()

      expectTypeOf($plants).toEqualTypeOf<ReadableSignal<string[] | null>>()
      expectTypeOf($plantsKey).toEqualTypeOf<ReadableSignal<CacheKey<[garden: string, search: string], string[]>>>()

      off()
    })
  })
})
