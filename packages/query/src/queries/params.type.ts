import type {
  Accessor,
  Signalish
} from '@nano_kit/store'

declare const skip: unique symbol

/**
 * A query parameter wrapped in `required()`: it gives the value, or an internal mark while there is none.
 */
export type RequiredParam<T> = Accessor<T | typeof skip>

/** The parameters of a query: a value, a signal or a `required()` one in place of each parameter of the key. */
export type SignalishParams<T extends unknown[]> = T extends [infer First, ...infer Rest]
  ? [Signalish<First> | RequiredParam<First>, ...SignalishParams<Rest>]
  : []
