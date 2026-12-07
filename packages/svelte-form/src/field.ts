import type {
  FocusEventHandler,
  FormEventHandler
} from 'svelte/elements'
import {
  type ReadableSignal,
  computed
} from '@nano_kit/store'
import {
  type Field,
  validate
} from '@nano_kit/form'
import { chain } from './utils.js'

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

/**
 * The handlers of a control the functions put their own before.
 */
export interface FieldHandlers {
  onblur?: FocusEventHandler<EventTarget> | null | undefined
  oninput?: FormEventHandler<EventTarget> | null | undefined
}

/**
 * What every binding of a field gives to its control.
 */
export interface FormFieldProps {
  'aria-invalid': boolean
  onblur: FocusEventHandler<EventTarget>
}

type Binding<P, E> = readonly [
  $props: ReadableSignal<P>,
  $errors: ReadableSignal<readonly E[]>
]

// Write what a control holds to its field as the control is changed
function input<T>(
  $field: (value: T) => void,
  props: FieldHandlers | undefined,
  read: (control: HTMLInputElement) => T
) {
  return chain((event: Parameters<FormEventHandler<HTMLInputElement>>[0]) => {
    $field(read(event.currentTarget))
  }, props?.oninput ?? undefined) as FormEventHandler<Control>
}

// One signal with the props of a control: the ones that came, the ones of its kind and the ones of every field.
// What a kind of a control starts with, like its type, gives way to the props that came
function bind<T, E, R>(
  $field: Field<T, E>,
  props: FieldHandlers | undefined,
  $bound?: () => object,
  defaults?: object
) {
  const onblur = chain<Parameters<FocusEventHandler<EventTarget>>>(() => {
    validate($field)
  }, props?.onblur ?? undefined)

  return [
    computed(() => ({
      ...defaults,
      ...props,
      ...$bound?.(),
      'aria-invalid': $field.$errors().length > 0,
      onblur
    }) as R),
    $field.$errors
  ] as const
}

/**
 * Bind a field to a control: the control tells whether the field has errors, and the field is checked
 * as the control is left. The value and what changes it are up to the control.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the binding.
 * @returns A tuple of the signal with the props of the control and the signal with the errors of the field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getFormField<T, E, P extends object = object>(
  $field: Field<T, E>,
  props?: P & FieldHandlers
): Binding<P & FormFieldProps, E> {
  return bind($field, props)
}

/**
 * Bind a field of a string to an input, a textarea or a select. A field of a union of strings takes a select
 * whose options are its strings.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the binding.
 * @returns A tuple of the signal with the props of the control and the signal with the errors of the field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getTextField<T extends string, E, P extends object = object>(
  $field: Field<T, E>,
  props?: P & FieldHandlers
): Binding<P & FormFieldProps & {
  value: T
  oninput: FormEventHandler<Control>
}, E> {
  const oninput = input($field, props, control => control.value as T)

  return bind($field, props, () => ({
    value: $field(),
    oninput
  }))
}

/**
 * Bind a field of a number to an input of a number. An input with no number in it is no value: `undefined`.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the binding.
 * @returns A tuple of the signal with the props of the control and the signal with the errors of the field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getNumberField<E, P extends object = object>(
  $field: Field<number | undefined, E>,
  props?: P & FieldHandlers
): Binding<P & FormFieldProps & {
  type: string
  value: number | ''
  oninput: FormEventHandler<Control>
}, E> {
  // An input with no number in it tells `NaN`
  const oninput = input($field, props, control => (
    Number.isNaN(control.valueAsNumber) ? undefined : control.valueAsNumber
  ))

  return bind($field, props, () => ({
    value: $field() ?? '',
    oninput
  }), {
    type: 'number'
  })
}

/**
 * Bind a field of a flag to a checkbox.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the binding.
 * @returns A tuple of the signal with the props of the control and the signal with the errors of the field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getCheckboxField<E, P extends object = object>(
  $field: Field<boolean, E>,
  props?: P & FieldHandlers
): Binding<P & FormFieldProps & {
  type: string
  checked: boolean
  oninput: FormEventHandler<Control>
}, E> {
  const oninput = input($field, props, control => control.checked)

  return bind($field, props, () => ({
    checked: $field(),
    oninput
  }), {
    type: 'checkbox'
  })
}

/**
 * Bind a field to one of the radio buttons that choose its value.
 * @param $field - The field.
 * @param value - The value the radio button stands for.
 * @param props - Props to pass to the control. A handler among them is called after the one of the binding.
 * @returns A tuple of the signal with the props of the control and the signal with the errors of the field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getRadioField<T extends string | number | undefined, E, P extends object = object>(
  $field: Field<T, E>,
  value: Exclude<T, undefined>,
  props?: P & FieldHandlers
): Binding<P & FormFieldProps & {
  type: string
  value: Exclude<T, undefined>
  checked: boolean
  oninput: FormEventHandler<Control>
}, E> {
  const oninput = input($field, props, () => value)

  return bind($field, props, () => ({
    value,
    checked: $field() === value,
    oninput
  }), {
    type: 'radio'
  })
}

/**
 * Bind a field of a file to an input of a file. The first of the chosen files is taken.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the binding.
 * @returns A tuple of the signal with the props of the control and the signal with the errors of the field.
 */
/* @__NO_SIDE_EFFECTS__ */
export function getFileField<E, P extends object = object>(
  $field: Field<File | undefined, E>,
  props?: P & FieldHandlers
): Binding<P & FormFieldProps & {
  type: string
  oninput: FormEventHandler<Control>
}, E> {
  const oninput = input($field, props, control => control.files?.[0])

  return bind($field, props, () => ({
    oninput
  }), {
    type: 'file'
  })
}
