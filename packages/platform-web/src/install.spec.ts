import {
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi
} from 'vitest'
import type * as Install from './install.js'
import {
  type InstallOutcome,
  $installState,
  promptInstall
} from './install.js'

// Headless Chromium has no app to install and never sends the events itself
function offerInstall(outcome: InstallOutcome) {
  const prompt = vi.fn(() => Promise.resolve())

  window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), {
    prompt,
    userChoice: Promise.resolve({
      outcome
    })
  }))

  return prompt
}

// The module as another page has it: with no offer yet
function openPage(name: string): Promise<typeof Install> {
  return import(/* @vite-ignore */ `./install.ts?page=${name}`)
}

describe('platform-web', () => {
  describe('install', () => {
    beforeEach(() => {
      // Takes away the offer of the previous test
      $installState('unavailable')
    })

    describe('$installState', () => {
      it('should be unavailable until the browser makes its offer', async () => {
        const { $installState } = await openPage('supported')

        expect($installState()).toBe('unavailable')

        offerInstall('accepted')

        expect($installState()).toBe('available')
      })

      it('should be unsupported where the browser makes no offers', async () => {
        const property = Object.getOwnPropertyDescriptor(window, 'onbeforeinstallprompt')!

        Reflect.deleteProperty(window, 'onbeforeinstallprompt')
        onTestFinished(() => {
          Object.defineProperty(window, 'onbeforeinstallprompt', property)
        })

        const { $installState } = await openPage('unsupported')

        expect($installState()).toBe('unsupported')
      })

      it('should be available if the offer came before the first read', async () => {
        const { $installState } = await openPage('unread')

        offerInstall('accepted')

        expect($installState()).toBe('available')
      })

      it('should be installed once the app is installed by the menu of the browser', async () => {
        const prompt = offerInstall('accepted')

        window.dispatchEvent(new Event('appinstalled'))

        expect($installState()).toBe('installed')
        expect(await promptInstall()).toBeUndefined()
        expect(prompt).not.toHaveBeenCalled()
      })
    })

    describe('promptInstall', () => {
      it.each([
        'accepted',
        'dismissed'
      ] as const)('should ask the user and return that it was %s', async (outcome) => {
        const prompt = offerInstall(outcome)

        expect(await promptInstall()).toBe(outcome)
        expect(prompt).toHaveBeenCalledOnce()
      })

      it('should ask once per offer', async () => {
        const prompt = offerInstall('dismissed')
        const asking = promptInstall()

        expect($installState()).toBe('unavailable')
        expect(await promptInstall()).toBeUndefined()
        expect(await asking).toBe('dismissed')
        expect(prompt).toHaveBeenCalledOnce()
      })

      it('should ask again with the offer that comes after a refusal', async () => {
        offerInstall('dismissed')
        await promptInstall()
        offerInstall('accepted')

        expect($installState()).toBe('available')
        expect(await promptInstall()).toBe('accepted')
      })

      it('should return nothing without an offer', async () => {
        expect(await promptInstall()).toBeUndefined()
      })

      it('should return nothing if the app has set the state itself', async () => {
        const { $installState, promptInstall } = await openPage('set')

        $installState('available')

        expect(await promptInstall()).toBeUndefined()
      })
    })
  })
})
