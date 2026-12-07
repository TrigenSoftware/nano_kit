import {
  afterEach,
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  cleanup,
  fireEvent,
  render
} from '@testing-library/svelte'
import { tick } from 'svelte'
import type { ReadableSignal } from '@nano_kit/store'
import {
  email,
  field,
  min,
  required,
  validate
} from '@nano_kit/form'
import {
  getCheckboxField,
  getFileField,
  getFormField,
  getNumberField,
  getRadioField,
  getTextField
} from './index.js'
import FieldFixture from '../test/FieldFixture.svelte'
import RadioFixture from '../test/RadioFixture.svelte'

function type(control: Element, value: string) {
  return fireEvent.input(control, {
    target: {
      value
    }
  })
}

describe('svelte-form', () => {
  afterEach(cleanup)

  describe('field', () => {
    describe('getFormField', () => {
      it('should tell the control whether the field has errors', async () => {
        const $name = field('', required())
        const { container } = render(FieldFixture, {
          props: {
            binding: getFormField($name),
            tag: 'button'
          }
        })
        const control = container.querySelector('button')!

        expect(control.getAttribute('aria-invalid')).toBe('false')

        validate($name)
        await tick()
        expect(control.getAttribute('aria-invalid')).toBe('true')

        $name('Ada')
        await tick()
        expect(control.getAttribute('aria-invalid')).toBe('false')
      })

      it('should check the field as the control is left and give its errors', async () => {
        const $name = field('', required())
        const { container } = render(FieldFixture, {
          props: {
            binding: getFormField($name),
            tag: 'button'
          }
        })

        expect(container.querySelector('output')!.textContent).toBe('')

        await fireEvent.blur(container.querySelector('button')!)
        expect(container.querySelector('output')!.textContent).toBe('required')
      })

      it('should pass the props on and call a given handler after its own', async () => {
        const $name = field('', required())
        const onblur = vi.fn(() => $name.$errors())
        const { container } = render(FieldFixture, {
          props: {
            binding: getFormField($name, {
              id: 'name',
              onblur
            }),
            tag: 'button'
          }
        })
        const control = container.querySelector('button')!

        expect(control.id).toBe('name')

        await fireEvent.blur(control)
        expect(onblur).toHaveBeenCalledTimes(1)
        // The field was checked by then
        expect(onblur).toHaveReturnedWith(['required'])
      })

      it('should give the errors of the field as its own signal', () => {
        const $name = field('', required())
        const [, $errors] = getFormField($name)

        expect($errors).toBe($name.$errors)
      })

      it('should infer the types of the props and the errors', () => {
        const [$props, $errors] = getFormField(field('', required(), email()), {
          id: 'email'
        })

        expectTypeOf($errors).toEqualTypeOf<ReadableSignal<readonly ('required' | 'email')[]>>()
        expectTypeOf($props().id).toEqualTypeOf<string>()
        expectTypeOf($props()['aria-invalid']).toEqualTypeOf<boolean>()
      })
    })

    describe('getTextField', () => {
      it('should show the value of the field and write what is typed', async () => {
        const $name = field('Ada')
        const { container } = render(FieldFixture, {
          props: {
            binding: getTextField($name)
          }
        })
        const input = container.querySelector('input')!

        expect(input.value).toBe('Ada')

        await type(input, 'Grace')
        expect($name()).toBe('Grace')
        expect(input.value).toBe('Grace')

        $name('Linus')
        await tick()
        expect(input.value).toBe('Linus')
      })

      it('should bind a textarea and a select', async () => {
        const $note = field('')
        const $plan = field<'free' | 'pro'>('free')
        const note = render(FieldFixture, {
          props: {
            binding: getTextField($note),
            tag: 'textarea'
          }
        })
        const plan = render(FieldFixture, {
          props: {
            binding: getTextField($plan),
            tag: 'select'
          }
        })

        await type(note.container.querySelector('textarea')!, 'Hello')
        expect($note()).toBe('Hello')

        await type(plan.container.querySelector('select')!, 'pro')
        expect($plan()).toBe('pro')
        expect(plan.container.querySelector('select')!.value).toBe('pro')
      })

      it('should check the field as the control is left and tell its errors', async () => {
        const $email = field('', required(), email())
        const { container } = render(FieldFixture, {
          props: {
            binding: getTextField($email)
          }
        })
        const input = container.querySelector('input')!
        const output = container.querySelector('output')!

        await type(input, 'ada')
        expect(output.textContent).toBe('')
        expect(input.getAttribute('aria-invalid')).toBe('false')

        await fireEvent.blur(input)
        expect(output.textContent).toBe('email')
        expect(input.getAttribute('aria-invalid')).toBe('true')

        // An error goes as its field is changed
        await type(input, 'ada@example.com')
        expect(output.textContent).toBe('')
      })

      it('should pass the props on and call the given handlers after its own', async () => {
        const $name = field('', required())
        const oninput = vi.fn(() => $name())
        const onblur = vi.fn(() => $name.$errors())
        const { container } = render(FieldFixture, {
          props: {
            binding: getTextField($name, {
              name: 'name',
              placeholder: 'Name',
              oninput,
              onblur
            })
          }
        })
        const input = container.querySelector('input')!

        expect(input.name).toBe('name')
        expect(input.placeholder).toBe('Name')

        await type(input, 'Ada')
        // The field holds the new value by then
        expect(oninput).toHaveReturnedWith('Ada')

        await type(input, '')
        await fireEvent.blur(input)
        expect(onblur).toHaveReturnedWith(['required'])
      })

      it('should infer the types of the props and the errors', () => {
        const [$props, $errors] = getTextField(field('', required()), {
          id: 'name'
        })

        expectTypeOf($props().value).toEqualTypeOf<string>()
        expectTypeOf($props().id).toEqualTypeOf<string>()
        expectTypeOf($errors).toEqualTypeOf<ReadableSignal<readonly 'required'[]>>()

        const [$planProps] = getTextField(field<'free' | 'pro'>('free'))

        expectTypeOf($planProps().value).toEqualTypeOf<'free' | 'pro'>()

        // @ts-expect-error a field of another value
        getTextField(field(1))
      })
    })

    describe('getNumberField', () => {
      it('should show the number of the field and write the number typed', async () => {
        const $amount = field<number | undefined>(1, required(), min(1))
        const { container } = render(FieldFixture, {
          props: {
            binding: getNumberField($amount)
          }
        })
        const input = container.querySelector('input')!

        expect(input.type).toBe('number')
        expect(input.value).toBe('1')

        await type(input, '5')
        expect($amount()).toBe(5)
        expect(input.value).toBe('5')
      })

      it('should take an input with no number in it for no value', async () => {
        const $amount = field<number | undefined>(1, required())
        const { container } = render(FieldFixture, {
          props: {
            binding: getNumberField($amount)
          }
        })
        const input = container.querySelector('input')!

        await type(input, '')
        expect($amount()).toBe(undefined)
        expect(input.value).toBe('')

        await fireEvent.blur(input)
        expect(container.querySelector('output')!.textContent).toBe('required')

        // A field with no value shows an empty input
        $amount(3)
        await tick()
        expect(input.value).toBe('3')
        $amount(undefined)
        await tick()
        expect(input.value).toBe('')
      })

      it('should let the props choose another type of the input', async () => {
        const $volume = field<number | undefined>(5)
        const oninput = vi.fn(() => $volume())
        const { container } = render(FieldFixture, {
          props: {
            binding: getNumberField($volume, {
              type: 'range',
              max: 10,
              oninput
            })
          }
        })
        const input = container.querySelector('input')!

        expect(input.type).toBe('range')
        expect(input.max).toBe('10')

        await type(input, '7')
        expect(oninput).toHaveReturnedWith(7)
      })
    })

    describe('getCheckboxField', () => {
      it('should show the flag of the field and write it as the box is ticked', async () => {
        const $agree = field(false, required())
        const oninput = vi.fn(() => $agree())
        const { container } = render(FieldFixture, {
          props: {
            binding: getCheckboxField($agree, {
              oninput
            })
          }
        })
        const input = container.querySelector('input')!

        expect(input.type).toBe('checkbox')
        expect(input.checked).toBe(false)

        await fireEvent.blur(input)
        expect(container.querySelector('output')!.textContent).toBe('required')

        await fireEvent.click(input)
        expect($agree()).toBe(true)
        expect(input.checked).toBe(true)
        expect(oninput).toHaveReturnedWith(true)

        $agree(false)
        await tick()
        expect(input.checked).toBe(false)
      })
    })

    describe('getRadioField', () => {
      it('should tick the button of the value the field holds and write a chosen one', async () => {
        const $plan = field<'free' | 'pro' | undefined>(undefined, required())
        const oninput = vi.fn(() => $plan())
        const { container } = render(RadioFixture, {
          props: {
            bindings: [
              getRadioField($plan, 'free', {
                name: 'plan',
                oninput
              }),
              getRadioField($plan, 'pro', {
                name: 'plan',
                oninput
              })
            ]
          }
        })
        const [free, pro] = container.querySelectorAll('input')

        expect(free.type).toBe('radio')
        expect(free.value).toBe('free')
        expect(free.name).toBe('plan')
        expect(free.checked).toBe(false)
        expect(pro.checked).toBe(false)

        await fireEvent.click(pro)
        expect($plan()).toBe('pro')
        expect(pro.checked).toBe(true)
        expect(free.checked).toBe(false)
        expect(oninput).toHaveReturnedWith('pro')

        $plan('free')
        await tick()
        expect(free.checked).toBe(true)
        expect(pro.checked).toBe(false)
      })

      it('should take values that are numbers', async () => {
        const $size = field(1)
        const { container } = render(RadioFixture, {
          props: {
            bindings: [getRadioField($size, 1), getRadioField($size, 2)]
          }
        })
        const [small, large] = container.querySelectorAll('input')

        expect(small.checked).toBe(true)

        await fireEvent.click(large)
        expect($size()).toBe(2)

        // @ts-expect-error a value the field does not hold
        getRadioField($size, 'huge')
      })
    })

    describe('getFileField', () => {
      it('should write the first of the chosen files', async () => {
        const $photo = field<File | undefined>(undefined, required())
        const photo = new File(['photo'], 'photo.png')
        const oninput = vi.fn(() => $photo())
        const { container } = render(FieldFixture, {
          props: {
            binding: getFileField($photo, {
              accept: 'image/*',
              oninput
            })
          }
        })
        const input = container.querySelector('input')!

        expect(input.type).toBe('file')
        expect(input.accept).toBe('image/*')

        await fireEvent.blur(input)
        expect(container.querySelector('output')!.textContent).toBe('required')

        await fireEvent.input(input, {
          target: {
            files: [photo]
          }
        })
        expect($photo()).toBe(photo)
        expect(oninput).toHaveReturnedWith(photo)

        await fireEvent.input(input, {
          target: {
            files: []
          }
        })
        expect($photo()).toBe(undefined)
      })
    })
  })
})
