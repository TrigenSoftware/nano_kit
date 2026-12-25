import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest'
import {
  effect,
  signal
} from '@nano_kit/store'
import { fileUrl } from './file.js'

async function read(url: string | undefined) {
  return (await fetch(url!)).text()
}

describe('platform-web', () => {
  describe('file', () => {
    describe('fileUrl', () => {
      afterEach(() => {
        vi.restoreAllMocks()
      })

      it('should give the address of the file', async () => {
        const $file = signal<File | null>(new File(['Monstera'], 'plant.txt'))
        const $url = fileUrl($file)
        const off = effect(() => {
          $url()
        })

        expect(await read($url())).toBe('Monstera')

        off()
      })

      it('should give nothing without a file', () => {
        const $file = signal<File | null>(null)
        const $url = fileUrl($file)
        const onUrl = vi.fn()
        const off = effect(() => {
          onUrl($url())
        })

        expect(onUrl).toHaveBeenCalledExactlyOnceWith(undefined)

        off()
      })

      it('should give the address of the next file at once and let go of the file before', async () => {
        const $file = signal<File | null>(new File(['Monstera'], 'plant.txt'))
        const $url = fileUrl($file)
        const urls: (string | undefined)[] = []
        const off = effect(() => {
          urls.push($url())
        })
        const before = $url()

        urls.length = 0
        $file(new File(['Ficus'], 'plant.txt'))

        // One change, with no gap between the two
        expect(urls).toEqual([$url()])
        expect(await read($url())).toBe('Ficus')
        await expect(read(before)).rejects.toThrow('Failed to fetch')

        $file(null)

        expect($url()).toBeUndefined()

        off()
      })

      it('should let go of the file when the last subscriber leaves', async () => {
        const $file = signal<File | null>(new File(['Monstera'], 'plant.txt'))
        const $url = fileUrl($file)
        const off = effect(() => {
          $url()
        })
        const url = $url()

        off()

        await expect(read(url)).rejects.toThrow('Failed to fetch')
        expect($url()).toBeUndefined()
      })

      it('should never give a subscriber that comes later the address that is gone', async () => {
        const $file = signal<File | null>(new File(['Monstera'], 'plant.txt'))
        const $url = fileUrl($file)

        effect(() => {
          $url()
        })()

        const urls: (string | undefined)[] = []
        const off = effect(() => {
          urls.push($url())
        })

        expect(urls).toEqual([undefined, $url()])
        expect(await read($url())).toBe('Monstera')

        off()
      })

      it('should make no address without a subscriber', () => {
        const createObjectURL = vi.spyOn(URL, 'createObjectURL')
        const $url = fileUrl(signal(new File(['Monstera'], 'plant.txt')))

        expect($url()).toBeUndefined()
        expect(createObjectURL).not.toHaveBeenCalled()
      })
    })
  })
})
