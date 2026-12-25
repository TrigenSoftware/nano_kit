import {
  type Accessor,
  type EmptyValue,
  type ReadableSignal,
  effect,
  mountable,
  onStart,
  signal
} from '@nano_kit/store'

/**
 * Creates a signal with the address of a file, such as one that a person has just chosen, to show it before it is sent.
 * The address lives while the signal has a subscriber and until the file changes, and the browser lets go of the file then.
 * @param $file - Accessor of the file, or of any other blob.
 * @returns A signal containing the address, `undefined` without a file or a subscriber.
 */
/* @__NO_SIDE_EFFECTS__ */
export function fileUrl($file: Accessor<Blob | EmptyValue>): ReadableSignal<string | undefined> {
  const $url = mountable(signal<string>())

  onStart($url, () => effect(() => {
    const file = $file()

    if (file) {
      const url = URL.createObjectURL(file)

      $url(url)

      return () => {
        URL.revokeObjectURL(url)
        // The next file writes its own in the same run, so subscribers never see the gap
        $url(undefined)
      }
    }
  }))

  return $url
}
