import {
  type Accessor,
  computed
} from '@nano_kit/store'

export type Direction = 'ltr' | 'rtl'

// Scripts of living languages that run right to left
const rtlScripts = /Adlm|Arab|Armi|Hebr|Mand|Nkoo|Rohg|Samr|Syrc|Thaa|Yezi/

/**
 * Get the text direction of a locale by its script: the one it names, as `uz-Arab` does, or the usual one of its language.
 * @param locale - Locale.
 * @returns The direction.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getDirection(locale: string): Direction {
  return rtlScripts.test(new Intl.Locale(locale).maximize().script!) ? 'rtl' : 'ltr'
}

/**
 * Create a signal of the text direction.
 * @param $locale - Active locale.
 * @returns Signal of the direction.
 */
/* @__NO_SIDE_EFFECTS__ */
export function direction($locale: Accessor<string>) {
  return computed(() => getDirection($locale()))
}
