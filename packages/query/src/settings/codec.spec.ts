import {
  vi,
  describe,
  it,
  expect
} from 'vitest'
import {
  type AnyAccessor,
  type Codec,
  StaticHydrator,
  effect,
  waitTasks
} from '@nano_kit/store'
import {
  client,
  codec,
  hydratable,
  queryKey
} from '../index.js'

const ID = '@nano_kit/query'
const DateKey = queryKey<[], Date>('codecDate')
const DateCodec: Codec<Date, number> = {
  encode: date => date.getTime(),
  decode: time => (time === null ? null : new Date(time))
}
const date = new Date(2026, 0, 1)

describe('query', () => {
  describe('settings', () => {
    describe('codec', () => {
      it('should encode the data that leaves the cache and decode it on the way back', async () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(codec(DateCodec), hydratable(null, hydratables))
        const [$date] = server.query(DateKey, [], () => Promise.resolve(date))

        effect(() => {
          $date()
        })
        await waitTasks($date)

        const dehydrated = hydratables.get(ID)!()

        expect(JSON.stringify(dehydrated)).toContain(`,${date.getTime()},`)

        const browser = client(codec(DateCodec), hydratable(new StaticHydrator([[ID, dehydrated]])))

        expect(browser.$data(DateKey())).toEqual(date)
      })

      it('should not encode a key that has no data', () => {
        const hydratables = new Map<string, AnyAccessor>()
        const server = client(codec(DateCodec), hydratable(null, hydratables))

        server.$error(DateKey(), 'failed')

        const browser = client(codec(DateCodec), hydratable(new StaticHydrator([[ID, hydratables.get(ID)!()]])))

        expect(browser.$data(DateKey())).toBeNull()
        expect(browser.$error(DateKey())).toBe('failed')
      })

      it('should leave the data in the cache as it is', () => {
        const encode = vi.fn()
        const { $data } = client(codec({
          encode,
          decode: encode
        }))

        $data(DateKey(), date)

        expect($data(DateKey())).toBe(date)
        expect(encode).not.toHaveBeenCalled()
      })
    })
  })
})
