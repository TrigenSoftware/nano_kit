import {
  type WritableSignal,
  external
} from '@nano_kit/store'

/**
 * - `unsupported` - The browser never lets a page ask, as Safari and Firefox.
 * - `unavailable` - The browser lets pages ask, but there is nothing to ask with now.
 * - `available` - `promptInstall()` asks the user.
 * - `installed` - The app has been installed while the page is open.
 */
export type InstallState = 'unsupported' | 'unavailable' | 'available' | 'installed'

export type InstallOutcome = 'accepted' | 'dismissed'

// Only Chromium has it, so the DOM types of TypeScript do not
interface BeforeInstallPromptEvent extends Event {
  readonly userChoice: Promise<{
    outcome: InstallOutcome
  }>
  prompt(): Promise<unknown>
}

let promptEvent: BeforeInstallPromptEvent | undefined

/**
 * A signal containing whether the page can ask the user to install the app.
 * It listens to the browser from its first read on, so read it at the top level of a module that the client entry
 * imports, not in a component: the browser makes its offer right after the page has loaded and does not repeat it.
 */
export const $installState: WritableSignal<InstallState | undefined> = /* @__PURE__ */ external(($state) => {
  if (typeof window === 'undefined') {
    return
  }

  $state('onbeforeinstallprompt' in window ? 'unavailable' : 'unsupported')

  // Never removed: an offer that comes while nobody reads the signal would be lost
  window.addEventListener('beforeinstallprompt', (event) => {
    promptEvent = event as BeforeInstallPromptEvent
    $state('available')
  })
  window.addEventListener('appinstalled', () => {
    promptEvent = undefined
    $state('installed')
  })
})

/**
 * Asks the user to install the app, in the dialog of the browser. Call it on a press of the user.
 * @returns The answer of the user, `undefined` if `$installState` is not `available`.
 */
export async function promptInstall(): Promise<InstallOutcome | undefined> {
  const event = promptEvent

  if (!event) {
    return undefined
  }

  // An event asks once. After a refusal the browser sends another one
  promptEvent = undefined
  $installState('unavailable')
  await event.prompt()

  return (await event.userChoice).outcome
}
