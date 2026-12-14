import {
  type Accessor,
  type AnyFn,
  type ReadableSignal,
  $get,
  action,
  batch,
  computed,
  isFunction
} from '@nano_kit/store'
import {
  type Field,
  type Fieldset,
  type Inner,
  $check,
  $passed,
  failures
} from './field.js'

type Key<K> = K extends `$${infer N}` ? N : K

/**
 * The values of fields in the shape of their structure: a field gives its
 * value, a set of fields and an accessor give the values of what they hold, an object
 * and an array give their own shape, with a leading `$` of a key dropped.
 */
export type Values<S> = S extends Fieldset<infer U, any>
  ? Values<U>
  : S extends Field<infer T, any>
    ? T
    : S extends Accessor<infer U>
      ? Values<U>
      : S extends readonly unknown[]
        ? { -readonly [I in keyof S]: Values<S[I]> }
        : S extends object
          ? { -readonly [K in keyof S as Key<K>]: Values<S[K]> }
          : S

/**
 * A part of the values of fields in the shape of their structure: any key may be left out.
 * It is what `changes` gives and what `fill` and `commit` take.
 */
export type Patch<S> = S extends Fieldset<infer U, any>
  ? Patch<U>
  : S extends Field<infer T, any>
    ? T
    : S extends Accessor<infer U>
      ? Patch<U>
      : S extends readonly unknown[]
        ? { -readonly [I in keyof S]?: Patch<S[I]> }
        : S extends object
          ? { -readonly [K in keyof S as Key<K>]?: Patch<S[K]> }
          : S

/**
 * The errors of fields by their paths.
 */
export type Errors = Record<string, readonly unknown[]>

// No change to tell of
const Same = {}

function name(key: string) {
  return key.replace(/^\$/, '')
}

// A field that holds a value, and neither a set of fields nor an accessor: nothing goes into it
function leaf(source: AnyFn) {
  return (source as Inner).$errors && !(source as Inner).node.s
}

/**
 * Call back with every field of a structure until a call returns something truthy.
 * A set of fields comes before the fields it holds.
 * @param source - Fields structure.
 * @param fn - Callback, gets the field and its path.
 * @param path - Path of the structure.
 * @returns Something truthy, if a call has stopped the walk.
 */
export function $each(
  source: unknown,
  fn: ($field: Inner, path: string) => unknown,
  path = ''
): unknown {
  if (isFunction(source)) {
    // A set and an accessor give the structure they hold
    return ((source as Inner).$errors && fn(source as Inner, path))
      || (!leaf(source) && $each(source(), fn, path))
  }

  if (source && typeof source === 'object') {
    for (const key in source) {
      if ($each((source as Record<string, unknown>)[key], fn, (path && `${path}.`) + name(key))) {
        return true
      }
    }
  }
}

// The walk of `values`: it goes into itself, which a signal cannot
function $read(source: unknown): unknown {
  if (isFunction(source)) {
    const value: unknown = source()

    return leaf(source) ? value : $read(value)
  }

  if (source && typeof source === 'object') {
    const result: Record<string, unknown> = Array.isArray(source) ? [] as never : {}

    for (const key in source) {
      result[name(key)] = $read((source as Record<string, unknown>)[key])
    }

    return result
  }

  return source
}

/**
 * Create a signal with the values of fields in the shape of their structure.
 * A leading `$` of a key is dropped. The values are the same object until a field changes.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function values<S>(fields: S): ReadableSignal<Values<S>> {
  return computed(() => $read(fields) as Values<S>)
}

function $dirty($field: Inner) {
  // `NaN`, what an input of a number holds while it is empty, is the same as itself here
  return !Object.is($field(), $get($field.node.i))
}

/**
 * Create a signal that tells whether any of fields differs from its initial value.
 * Values are compared as they are: a field that was typed in and cleared back is not dirty.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function dirty(fields: unknown): ReadableSignal<boolean> {
  return computed(() => Boolean($each(fields, $dirty)))
}

// The walk of `changes`: it goes into itself, which a signal cannot
function $change(source: unknown): unknown {
  if (isFunction(source)) {
    // A changed set goes whole, as a changed field does
    return (source as Inner).$errors && $dirty(source as Inner)
      ? $read(source)
      : leaf(source)
        ? Same
        : $change(source())
  }

  // A list that has a change goes whole: a part of a list tells nothing without the rest
  if (Array.isArray(source)) {
    return $each(source, $dirty) ? $read(source) : Same
  }

  if (source && typeof source === 'object') {
    const result: Record<string, unknown> = {}
    let changed = false

    for (const key in source) {
      const change = $change((source as Record<string, unknown>)[key])

      if (change !== Same) {
        result[name(key)] = change
        changed = true
      }
    }

    // A group with nothing changed in it is left out
    return changed ? result : Same
  }

  return Same
}

/**
 * Create a signal with the values of the fields that differ from their initial values,
 * in the shape of their structure. A list that has a change goes whole.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function changes<S>(fields: S): ReadableSignal<Patch<S>> {
  return computed(() => {
    const result = $change(fields)

    return (result === Same ? {} : result) as Patch<S>
  })
}

/**
 * Create a signal with the path of the first field that has errors.
 * A path is the keys that lead to the field, joined with dots: `rows.0.name`.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function invalid(fields: unknown): ReadableSignal<string | undefined> {
  return computed(() => {
    let found: string | undefined

    $each(fields, ($field, path) => $field.$errors().length && (found = path, true))

    return found
  })
}

/**
 * Create a signal with the errors fields ask to show, by the paths of the fields.
 * A field with no errors is left out.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function errors(fields: unknown): ReadableSignal<Errors> {
  return computed(() => {
    const found: Errors = {}

    $each(fields, ($field, path) => {
      const list = $field.$errors()

      if (list.length) {
        found[path] = list
      }
    })

    return found
  })
}

/**
 * Create a signal that tells whether every field passes its validators right now, checked or not.
 * A field with errors written from outside does not pass.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function valid(fields: unknown): ReadableSignal<boolean> {
  return computed(() => !$each(fields, $field => failures($field)().length || $field.$errors().length))
}

/**
 * Create a signal that tells whether every field was checked, has passed and has not been changed since.
 * A change of a field takes the answer back until the next check, as it drops the errors.
 * Errors written from outside are not a check.
 * @param fields - Fields structure.
 * @returns The signal.
 */
/* @__NO_SIDE_EFFECTS__ */
export function passed(fields: unknown): ReadableSignal<boolean> {
  return computed(() => !$each(fields, $field => !$passed($field)))
}

/**
 * Check fields. A failed field shows its errors until its value changes
 * or its validators pass.
 * @param fields - Fields structure.
 * @param keepErrors - Skip fields already showing errors and check the rest, including fields in a set.
 * @returns Whether all fields passed. A kept error counts as a failure.
 */
export const validate: {
  // A callback such as steps.map(validate) also receives the index.
  (fields: unknown): boolean
  (fields: unknown, keepErrors?: boolean): boolean
} = /* @__PURE__ */ action((fields: unknown, keepErrors?: boolean) => {
  let passed = true

  batch(() => $each(fields, ($field) => {
    if ((keepErrors === true && $field.$errors().length) || $check($field)) {
      passed = false
    }
  }))

  return passed
})

/**
 * Put fields back to their initial values and drop their errors.
 * @param fields - Fields structure.
 */
export const reset = /* @__PURE__ */ action((fields: unknown) => {
  batch(() => $each(fields, ($field) => {
    $field.node.d?.(undefined)
    $field.node.e?.(undefined)
  }))
})

/**
 * Drop the marks checks have left on fields, their errors with them, keeping their values:
 * the fields stand as before their first check.
 * @param fields - Fields structure.
 */
export const unmark = /* @__PURE__ */ action((fields: unknown) => {
  batch(() => $each(fields, ($field) => {
    $field.node.e?.(undefined)
  }))
})

function $write(source: unknown, value: unknown): void {
  if (isFunction(source)) {
    if (leaf(source)) {
      // A field with no value given is left as it is
      if (value !== undefined) {
        source(value)
      }
    } else {
      $write(source(), value)
    }
  } else if (source && typeof source === 'object' && value) {
    for (const key in source) {
      $write((source as Record<string, unknown>)[key], (value as Record<string, unknown>)[name(key)])
    }
  }
}

/**
 * Write values to fields in the shape of their structure, as an input does.
 * A field with no value given is left as it is.
 * @param fields - Fields structure.
 * @param values - The values.
 */
export const fill = /* @__PURE__ */ action(<S>(fields: S, values: Patch<S>) => {
  batch(() => $write(fields, values))
})

/**
 * Make the values of fields their initial values: the fields are not dirty anymore,
 * and a reset brings them back here. A field that followed a signal stops following it.
 * @param fields - Fields structure.
 * @param values - The values to write first.
 */
export const commit = /* @__PURE__ */ action(<S>(fields: S, values?: Patch<S>) => {
  batch(() => {
    $write(fields, values)
    $each(fields, ($field) => {
      $field.node.i = $field()
      $field.node.d?.(undefined)
    })
  })
})

/**
 * Write errors to fields by their paths, as a server tells them.
 * @param fields - Fields structure.
 * @param found - The errors by the paths of the fields: a list for a field, or one error.
 */
export const fail = /* @__PURE__ */ action((fields: unknown, found: Record<string, unknown>) => {
  batch(() => $each(fields, ($field, path) => {
    const error = found[path]

    if (error) {
      $field.$errors(([] as unknown[]).concat(error))
    }
  }))
})
