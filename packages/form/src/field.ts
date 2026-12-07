import {
  type Accessor,
  type FalsyValue,
  type ReadableSignal,
  type Signalish,
  type SignalNode,
  type WritableSignal,
  $get,
  batch,
  computed,
  external,
  mountable,
  nextValue,
  onMount,
  start,
  untracked
} from '@nano_kit/store'

/**
 * A pure function that tells what is wrong with a value, or nothing when the
 * value is fine. It may read other signals, and it may tell several errors at once.
 */
export type Validator<T = any, E = unknown> = (value: T) => E | readonly E[] | FalsyValue

export interface Field<T, E = unknown> extends WritableSignal<T> {
  /**
   * What the field asks to show: the errors of its failed validators once a
   * check has found any, or the errors written here. Empty when there is
   * nothing to show. A change of the field drops them.
   */
  $errors: WritableSignal<readonly E[]>
}

export type AnyField = Field<any, any>

declare const set: unique symbol

/**
 * A set of fields: a field whose value is a structure of fields.
 */
export interface Fieldset<S, E = unknown> extends Field<S, E> {
  /**
   * A mark for the types: the functions of the package go into a set.
   */
  readonly [set]: true
}

/**
 * What the package keeps for a field, on its node.
 */
export interface FieldNode extends SignalNode {
  /**
   * Initial value, static or reactive.
   */
  i: unknown
  /**
   * What was written over the initial value, boxed. It is there once the field has been read or written.
   */
  d?: WritableSignal<unknown>
  /**
   * Nothing, the mark a check has left or the errors written from outside. It is there once the errors have been read or written.
   */
  e?: WritableSignal<readonly unknown[] | undefined>
  /**
   * What the validators say of the value right now. It is there once they have been asked.
   */
  f?: ReadableSignal<readonly unknown[]>
  /**
   * Validators.
   */
  v: Validator[]
  /**
   * Whether the field is a set: its value is a structure of fields.
   */
  s?: true
}

/**
 * A field as the package sees it.
 */
export interface Inner extends AnyField {
  node: FieldNode
}

/**
 * A validator that may have its own way to stand on a set of fields.
 */
export interface SetValidator extends Validator {
  /**
   * Stand on a set of fields.
   * @param $set - The set.
   * @param $values - The signal with the values of the set.
   * @returns The validator that tells the errors of the set itself.
   */
  b?: ($set: Inner, $values: Accessor<unknown>) => Validator
}

// What a check leaves where a list of errors would be. The marks are not lists,
// so nothing written from outside can be taken for one of them
// A failed field tells the errors of its validators
const Failed = false as unknown as readonly never[]
// A passed field tells nothing
const Passed = true as unknown as readonly never[]
// Nothing to show. One list for every field, so that readers see no change
const None: readonly never[] = []

/**
 * Get the signal with what the validators of a field say of its value right now, whether the field
 * was checked or not. Errors written from outside are not there. A field has one such signal.
 * @param $field - The field.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function failures<E>($field: Field<any, E>): ReadableSignal<readonly E[]> {
  const { node } = $field as Inner

  // One signal for all who ask: the validators run once for a value
  return (node.f ??= computed(() => {
    const value: unknown = $field()
    let found: readonly unknown[] = None

    for (const validate of node.v) {
      const error = validate(value)

      if (error) {
        // A validator that tells several errors gives a list of them
        found = found.concat(error)
      }
    }

    // Validators may tell the same error: it is told once
    return found.length ? [...new Set(found)] : None
  })) as ReadableSignal<readonly E[]>
}

/**
 * Check a field and mark it with what was found, until it is changed. A field that
 * fails tells the errors of its validators, following what they read.
 * @param $field - The field.
 * @returns Whether a validator has failed.
 */
export function $check($field: AnyField) {
  const failed = failures<unknown>($field)().length > 0

  $field.$errors(failed ? Failed : Passed)

  return failed
}

/**
 * Tell whether a check has passed a field that has not been changed since.
 * A field its validators would fail by now does not count.
 * @param $field - The field.
 * @returns Whether the field stands as passed.
 */
export function $passed($field: Inner) {
  // The state of the errors is there once the errors have been read
  $field.$errors()

  return $field.node.e!() === Passed && !failures<unknown>($field)().length
}

/**
 * Create a form field: a writable signal with validators.
 * @param initial - Initial value, static or reactive. The field follows it until it is written.
 * @param validators - Validators, every failed one gives the field an error.
 * @returns The field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function field<T, const E = unknown>(
  initial: Signalish<T>,
  ...validators: Validator<NoInfer<T>, E>[]
): Field<T, E> {
  const $field = external<unknown>(($draft, ops) => {
    $field.node.d = $draft

    ops.get = () => {
      const draft = $draft() as [unknown] | undefined

      return draft ? draft[0] : $get($field.node.i)
    }

    ops.set = (value) => {
      const prev: unknown = untracked($field)
      const next = nextValue(prev, value)

      // The same value keeps the errors: nothing was fixed
      if (prev !== next) {
        batch(() => {
          $draft([next])
          $field.node.e?.(undefined)
        })
      }
    }
  }) as Inner

  $field.node.i = initial
  $field.node.v = validators
  $field.$errors = external<readonly unknown[] | undefined>(($state, ops) => {
    // The same list for the same errors: readers are not woken up for nothing
    const $shown = computed(() => {
      const state = $state()

      // An empty list written from outside is the same nothing to show
      return state === Failed
        ? failures<unknown>($field)()
        : state?.length
          ? state
          : None
    })

    // While the errors are in use, as the field is shown, so is what the validators read: data a
    // rule checks against loads with the field, not at its first check
    onMount(mountable($state), () => start(failures<unknown>($field)))

    $field.node.e = $state
    ops.get = $shown
    ops.set = value => $state(nextValue(untracked($shown), value))
  }) as WritableSignal<readonly unknown[]>

  return $field
}
