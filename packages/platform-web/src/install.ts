import {
  type WritableSignal,
  signal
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
 * It listens to the browser from its import on. Import it or `promptInstall` in code that loads with the page, not only
 * in the chunk of a lazy page: the browser makes its offer right after the page has loaded and does not repeat it.
 */
export const $installState: WritableSignal<InstallState | undefined> = /* @__PURE__ */ (() => {
  // Runs as the module loads. A bundler drops it, listeners and all, where nothing uses the signal
  const $state = signal<InstallState | undefined>()

  if (typeof window !== 'undefined') {
    $state('onbeforeinstallprompt' in window ? 'unavailable' : 'unsupported')

    window.addEventListener('beforeinstallprompt', (event) => {
      promptEvent = event as BeforeInstallPromptEvent
      $state('available')
    })
    window.addEventListener('appinstalled', () => {
      $state('installed')
    })
  }

  return $state
})()

/**
 * Asks the user to install the app, in the dialog of the browser. Call it on a press of the user.
 * @returns The answer of the user, `undefined` if `$installState` is not `available`.
 */
export async function promptInstall(): Promise<InstallOutcome | undefined> {
  const event = promptEvent

  // The signal goes first: without it Rollup finds nothing that sets the event and drops the rest of the function
  if ($installState() !== 'available' || !event) {
    return undefined
  }

  // An event asks once. After a refusal the browser sends another one
  $installState('unavailable')
  await event.prompt()

  return (await event.userChoice).outcome
}
