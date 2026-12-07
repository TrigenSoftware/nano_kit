'use client'
import type {
  ChangeEvent,
  ChangeEventHandler,
  FocusEventHandler
} from 'react'
import { useSignal } from '@nano_kit/react'
import {
  type Field,
  validate
} from '@nano_kit/form'
import { chain } from './utils.js'

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

/**
 * The handlers of a control the hooks put their own before.
 */
export interface FieldHandlers {
  onBlur?: FocusEventHandler | undefined
  onChange?: ChangeEventHandler | undefined
}

/**
 * What every hook of a field gives to its control.
 */
export interface FormFieldProps {
  'aria-invalid': boolean
  onBlur: FocusEventHandler
}

// Write what a control holds to its field as the control is changed
function change<T>(
  $field: (value: T) => void,
  props: FieldHandlers | undefined,
  read: (control: HTMLInputElement) => T
) {
  return chain((event: ChangeEvent<HTMLInputElement>) => {
    $field(read(event.currentTarget))
  }, props?.onChange) as ChangeEventHandler<Control>
}

/**
 * Bind a field to a control: the control tells whether the field has errors, and the field is checked
 * as the control is left. The value and what changes it are up to the control.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the hook.
 * @returns A tuple of the props of the control and the errors of the field.
 */
export function useFormField<T, E, P extends object = object>(
  $field: Field<T, E>,
  props?: P & FieldHandlers
) {
  const errors = useSignal($field.$errors)

  return [
    {
      ...props as P,
      'aria-invalid': errors.length > 0,
      onBlur: chain<Parameters<FocusEventHandler>>((event) => {
        // Focus that moves between the parts of a control does not leave it
        if (!event.currentTarget.contains(event.relatedTarget)) {
          validate($field)
        }
      }, props?.onBlur)
    } as P & FormFieldProps,
    errors
  ] as const
}

/**
 * Bind a field of a string to an input, a textarea or a select. A field of a union of strings takes a select
 * whose options are its strings.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the hook.
 * @returns A tuple of the props of the control and the errors of the field.
 */
export function useTextField<T extends string, E, P extends object = object>(
  $field: Field<T, E>,
  props?: P & FieldHandlers
) {
  const value = useSignal($field)
  const [fieldProps, errors] = useFormField($field, props)

  return [
    {
      ...fieldProps,
      value,
      onChange: change($field, props, control => control.value as T)
    },
    errors
  ] as const
}

/**
 * Bind a field of a number to an input of a number. An input with no number in it is no value: `undefined`.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the hook.
 * @returns A tuple of the props of the control and the errors of the field.
 */
export function useNumberField<E, P extends object = object>(
  $field: Field<number | undefined, E>,
  props?: P & FieldHandlers
) {
  const value = useSignal($field)
  const [fieldProps, errors] = useFormField($field, props)

  return [
    {
      type: 'number',
      ...fieldProps,
      value: value ?? '',
      // An input with no number in it tells `NaN`
      onChange: change($field, props, control => (
        Number.isNaN(control.valueAsNumber) ? undefined : control.valueAsNumber
      ))
    },
    errors
  ] as const
}

/**
 * Bind a field of a flag to a checkbox.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the hook.
 * @returns A tuple of the props of the control and the errors of the field.
 */
export function useCheckboxField<E, P extends object = object>(
  $field: Field<boolean, E>,
  props?: P & FieldHandlers
) {
  const checked = useSignal($field)
  const [fieldProps, errors] = useFormField($field, props)

  return [
    {
      type: 'checkbox',
      ...fieldProps,
      checked,
      onChange: change($field, props, control => control.checked)
    },
    errors
  ] as const
}

/**
 * Bind a field to one of the radio buttons that choose its value.
 * @param $field - The field.
 * @param value - The value the radio button stands for.
 * @param props - Props to pass to the control. A handler among them is called after the one of the hook.
 * @returns A tuple of the props of the control and the errors of the field.
 */
export function useRadioField<T extends string | number | undefined, E, P extends object = object>(
  $field: Field<T, E>,
  value: Exclude<T, undefined>,
  props?: P & FieldHandlers
) {
  const chosen = useSignal($field)
  const [fieldProps, errors] = useFormField($field, props)

  return [
    {
      type: 'radio',
      ...fieldProps,
      value,
      checked: chosen === value,
      onChange: change($field, props, () => value)
    },
    errors
  ] as const
}

/**
 * Bind a field of a file to an input of a file. The first of the chosen files is taken.
 * @param $field - The field.
 * @param props - Props to pass to the control. A handler among them is called after the one of the hook.
 * @returns A tuple of the props of the control and the errors of the field.
 */
export function useFileField<E, P extends object = object>(
  $field: Field<File | undefined, E>,
  props?: P & FieldHandlers
) {
  const [fieldProps, errors] = useFormField($field, props)

  return [
    {
      type: 'file',
      ...fieldProps,
      onChange: change($field, props, control => control.files?.[0])
    },
    errors
  ] as const
}
