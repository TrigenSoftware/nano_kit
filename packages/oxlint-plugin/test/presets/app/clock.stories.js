import {
  onMounted,
  signal
} from '@nano_kit/store'

export const $ticks = signal(0)

export function Clock$() {
  const $now = signal(Date.now())

  onMounted($now, (mounted) => {
    if (mounted) {
      $now(Date.now())
    }
  })

  return $now
}

export const $clock = Clock$()
