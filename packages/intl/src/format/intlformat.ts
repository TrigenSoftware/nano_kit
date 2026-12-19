import { identity } from '@nano_kit/store'
import type { Nullish } from '../utils.type.js'
import { cached } from '../utils.js'
import type { Format } from './format.type.js'

type IntlConstructor<T = unknown> = new (locale: string, options: any) => T

interface Formattable<O> {
  format: (value: unknown) => O
}

/**
 * Format of a value through one of the `Intl` constructors.
 */
export type IntlFormat<I, P, O = string> = Format<I, O, O | undefined, P> & {
  // What the format is made of: `range` makes a format of two values from it
  a: [Intl: IntlConstructor, options: P | undefined, parse: (value: I) => unknown]
}

const instances = /* @__PURE__ */ new Map<string, unknown>()

/**
 * Create a format of a value. Making an instance of an `Intl` constructor takes tens of microseconds, and a server makes
 * the formats anew for every request, so the instances are shared between all the formats.
 * @internal
 * @param Intl - Constructor of the instances.
 * @param options - Options of the constructor.
 * @param getRender - Function that returns the one formatting a value with the instance, `format` of it by default.
 * @param parse - Function that turns the value into one the instance takes.
 * @returns The format.
 */
/* @__NO_SIDE_EFFECTS__ */
export function intlformat<I, P extends object, O = string, T = unknown>(
  Intl: IntlConstructor<T>,
  options: P | undefined,
  getRender: (instance: T, options?: P) => (value: any) => O = instance => (instance as Formattable<O>).format,
  parse: (value: I) => unknown = identity
) {
  const create = (locale: string, options?: P) => {
    let key = Intl.name + locale

    for (const option in options) {
      key += option + (options[option] as string)
    }

    return getRender(cached(instances, key, () => new Intl(locale, options)) as T, options)
  }
  let shownLocale: string | undefined
  let render: (value: unknown) => O
  const format = (value: I | Nullish, locale: string, callOptions?: P) => {
    if (value === undefined || value === null) {
      return undefined
    }

    if (callOptions) {
      return create(locale, {
        ...options,
        ...callOptions
      })(parse(value))
    }

    if (locale !== shownLocale) {
      render = create(shownLocale = locale, options)
    }

    return render(parse(value))
  }

  format.a = [Intl, options, parse]

  return format as IntlFormat<I, P, O>
}

/**
 * Get the formatting function of an instance whose `format` is a plain method.
 * @internal
 * @param instance - The instance.
 * @returns Function that formats a value.
 */
/* @__NO_SIDE_EFFECTS__ */
export function bindFormat<T>(instance: { format(value: T): string }) {
  return (value: T) => instance.format(value)
}
