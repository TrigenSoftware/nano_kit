import type {
  Accessor,
  Signalish
} from '@nano_kit/store'

/**
 * The intersection of the members of a union.
 * @internal
 */
export type UnionToIntersection<U> = (
  U extends unknown ? (value: U) => void : never
) extends (value: infer I) => void ? I : never

/**
 * A missing value.
 * @internal
 */
export type Nullish = null | undefined

/**
 * An object whose fields take a plain value and a signal alike.
 * @internal
 */
export type SignalishProps<T> = {
  [K in keyof T]: Signalish<T[K]>
}

// Unlike `SignalishValue`, it keeps a value typed by both `params` and `plural` as their common type
type ReadValue<T> = Exclude<T, Accessor<any>>

/**
 * Values of a call, read from signals and accessors.
 */
export type ReadValues<V> = V extends Accessor<infer T>
  ? T
  : V extends Record<string, unknown>
    ? {
      [K in keyof V]: ReadValue<V[K]>
    }
    : V
