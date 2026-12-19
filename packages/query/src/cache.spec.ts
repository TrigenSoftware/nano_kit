import {
  vi,
  describe,
  it,
  expect
} from 'vitest'
import {
  effect,
  signal,
  waitTasks
} from '@nano_kit/store'
import {
  client,
  eachKeyBuilder,
  operationKey,
  queryKey
} from './index.js'

const UserKey = queryKey<[id: number, name: string], string>('user')
const CountKey = queryKey<[name: string], number>('count')

describe('query', () => {
  describe('cache', () => {
    describe('queryKey', () => {
      it('should be a key of the whole shard', () => {
        expect(UserKey.shard).toBe('user')
        expect(UserKey.key).toBeUndefined()
      })

      it('should build a key without parameters', () => {
        expect(UserKey()).toEqual({
          shard: 'user',
          key: '[]',
          params: []
        })
      })

      it('should build a key with stringified parameters', () => {
        expect(UserKey(42, 'Dan')).toEqual({
          shard: 'user',
          key: '[42,"Dan"]',
          params: [42, 'Dan']
        })
      })

      it('should leave filtered parameters out of the key alone', () => {
        const FilteredKey = queryKey<[id: number, force: boolean], string>('filtered', ([id]) => [id])

        expect(FilteredKey(42, true)).toEqual({
          shard: 'filtered',
          key: '[42]',
          params: [42, true]
        })
      })

      it('should warn about a parameter that serializes to null', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const CallbackKey = queryKey<[callback: () => void], unknown>('callback')

        CallbackKey(() => {})

        expect(warn).toHaveBeenCalledTimes(1)
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('function'))

        warn.mockRestore()
      })
    })

    describe('eachKeyBuilder', () => {
      it('should call back with the builders themselves and nothing else', () => {
        const EachKey = queryKey<[id: number], string>('each')
        const EachCallKey = operationKey<[], [id: number], string>('eachCall')
        const callback = vi.fn()

        eachKeyBuilder(callback)

        expect(callback.mock.calls).toContainEqual([EachKey])
        expect(callback.mock.calls).toContainEqual([EachCallKey])
        expect(callback.mock.calls.filter(([key]) => key === EachKey)).toHaveLength(1)
      })

      it('should batch the changes made by the callback', () => {
        const { $data } = client()
        const seen: unknown[] = []

        $data(UserKey(1, 'Dan'), 'Dan')
        $data(CountKey('a'), 1)

        const off = effect(() => {
          seen.push([$data(UserKey(1, 'Dan')), $data(CountKey('a'))])
        })

        eachKeyBuilder(key => key !== CountKey && $data(key, null))
        eachKeyBuilder(key => (key === UserKey || key === CountKey) && $data(key, 2))

        expect(seen).toEqual([
          ['Dan', 1],
          [null, 1],
          [2, 2]
        ])

        off()
      })
    })

    describe('$data', () => {
      it('should read null for a key with no data', () => {
        const { $data } = client()

        expect($data(CountKey('a'))).toBe(null)
      })

      it('should write data', () => {
        const { $data } = client()

        $data(CountKey('a'), 42)

        expect($data(CountKey('a'))).toBe(42)
      })

      it('should wake the readers on a write', () => {
        const { $data } = client()
        const seen: unknown[] = []
        const off = effect(() => {
          seen.push($data(CountKey('a')))
        })

        $data(CountKey('a'), 42)

        expect(seen).toEqual([null, 42])

        off()
      })

      it('should give a reducer the data and the parameters of the key it was called with', () => {
        const { $data } = client()
        const FilteredKey = queryKey<[search: string, page: number], string>('filteredData', ([search]) => [search])

        $data(FilteredKey('mint', 1), 'page')
        $data(FilteredKey('mint', 2), (data, [search, page]) => `${data} ${search} ${page}`)

        expect($data(FilteredKey('mint', 1))).toBe('page mint 2')
      })

      it('should give a reducer of a whole shard the parameters of every entry', () => {
        const { $data } = client()

        $data(UserKey(1, 'Ann'), 'user')
        $data(UserKey(2, 'Bob'), 'user')
        $data(UserKey, (data, [id, name]) => `${data} ${id} ${name}`)

        expect([$data(UserKey(1, 'Ann')), $data(UserKey(2, 'Bob'))]).toEqual(['user 1 Ann', 'user 2 Bob'])
      })

      it('should give a reducer of a whole shard the parameters of the last request', async () => {
        const { query, $data } = client()
        const FilteredKey = queryKey<[search: string, page: number], string>('requestedData', ([search]) => [search])

        $data(FilteredKey('mint', 1), 'written')

        const [$page] = query(FilteredKey, ['mint', 2], () => Promise.resolve('page'))
        const off = effect(() => {
          $page()
        })

        await waitTasks($page)
        $data(FilteredKey, (data, [, page]) => `${data} ${page}`)

        expect($page()).toBe('page 2')

        off()
      })

      it('should not subscribe the writing effect to the data and to what a reducer reads', () => {
        const { $data } = client()
        const $unrelated = signal(1)
        let runs = 0
        const off = effect(() => {
          runs++
          $data(CountKey('a'), () => $unrelated())
        })

        $unrelated(2)
        $data(CountKey('a'), 3)

        expect(runs).toBe(1)

        off()
      })

      it('should revert a write', () => {
        const { $data } = client()

        $data(CountKey('a'), 42)

        const revert = $data(CountKey('a'), 100)

        expect($data(CountKey('a'))).toBe(100)

        revert()

        expect($data(CountKey('a'))).toBe(42)
      })

      it('should bring back an entry invalidated after the write', () => {
        const { $data, invalidate } = client()

        $data(CountKey('a'), 42)

        const revert = $data(CountKey('a'), 100)

        invalidate(CountKey('a'))
        revert()

        expect($data(CountKey('a'))).toBe(42)
      })

      it('should revert every entry of a shard to its own data', () => {
        const { $data } = client()

        $data(CountKey('a'), 1)
        $data(CountKey('b'), 2)

        const revert = $data(CountKey, 100)

        expect([$data(CountKey('a')), $data(CountKey('b'))]).toEqual([100, 100])

        revert()

        expect([$data(CountKey('a')), $data(CountKey('b'))]).toEqual([1, 2])
      })

      it('should wake a reader of several entries once when a shard is written and reverted', () => {
        const { $data } = client()

        $data(CountKey('a'), 1)
        $data(CountKey('b'), 2)

        const seen: unknown[] = []
        const off = effect(() => {
          seen.push([$data(CountKey('a')), $data(CountKey('b'))])
        })
        const revert = $data(CountKey, 100)

        revert()

        expect(seen).toEqual([[1, 2], [100, 100], [1, 2]])

        off()
      })

      it('should not revert an entry added to a shard after the write', () => {
        const { $data } = client()

        $data(CountKey('a'), 1)

        const revert = $data(CountKey, 100)

        $data(CountKey('b'), 2)
        revert()

        expect([$data(CountKey('a')), $data(CountKey('b'))]).toEqual([1, 2])
      })

      describe('undo', () => {
        it('should get the current and the previous data', () => {
          const { $data } = client()
          const undo = vi.fn((current: number | null) => current)

          $data(CountKey('a'), 1)

          const revert = $data(CountKey('a'), 2, undo)

          $data(CountKey('a'), 3)
          revert()

          expect(undo).toHaveBeenCalledTimes(1)
          expect(undo).toHaveBeenCalledWith(3, 1)
        })

        it('should undo changes in any order', () => {
          const { $data } = client()
          const add = (count: number) => $data(
            CountKey('a'),
            value => (value ?? 0) + count,
            value => (value ?? 0) - count
          )

          $data(CountKey('a'), 0)

          const revertOne = add(1)
          const revertTen = add(10)

          revertOne()

          expect($data(CountKey('a'))).toBe(10)

          revertTen()

          expect($data(CountKey('a'))).toBe(0)
        })

        it('should get the previous data of its own for every entry of a shard', () => {
          const { $data } = client()

          $data(CountKey('a'), 1)
          $data(CountKey('b'), 2)

          const revert = $data(CountKey, 100, (_, prev) => prev)

          revert()

          expect([$data(CountKey('a')), $data(CountKey('b'))]).toEqual([1, 2])
        })
      })
    })

    describe('$error', () => {
      it('should read null for a key that only holds data', () => {
        const { $data, $error } = client()

        $data(CountKey('a'), 1)

        expect($error(CountKey('a'))).toBe(null)
      })

      it('should wake its readers alone on a write', () => {
        const { $data, $error } = client()
        const errors: unknown[] = []
        let dataRuns = 0
        const offError = effect(() => {
          errors.push($error(CountKey('a')))
        })
        const offData = effect(() => {
          $data(CountKey('a'))
          dataRuns++
        })

        $error(CountKey('a'), 'failed')

        expect(errors).toEqual([null, 'failed'])
        expect(dataRuns).toBe(1)

        offError()
        offData()
      })

      it('should revert every entry of a shard to its own error', () => {
        const { $error } = client()

        $error(CountKey('a'), 'first')
        $error(CountKey('b'), 'second')

        const revert = $error(CountKey, 'both')

        expect([$error(CountKey('a')), $error(CountKey('b'))]).toEqual(['both', 'both'])

        revert()

        expect([$error(CountKey('a')), $error(CountKey('b'))]).toEqual(['first', 'second'])
      })
    })
  })
})
