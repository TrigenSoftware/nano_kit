import {
  vi,
  describe,
  it,
  expect,
  expectTypeOf
} from 'vitest'
import {
  render,
  fireEvent,
  act
} from '@testing-library/preact'
import {
  type Field,
  email,
  field,
  min,
  required,
  validate
} from '@nano_kit/form'
import { useSignal } from '@nano_kit/preact'
import {
  useCheckboxField,
  useFileField,
  useFormField,
  useNumberField,
  useRadioField,
  useTextField
} from './field.js'

// Preact renders later than an event is handled: the event is fired together with the render it leads to.
// A control is left with `focusOut`: `@nano_kit/preact` brings `preact/compat`, which listens to it for `onBlur`
function fire(event: 'focusOut' | 'click' | 'input', control: Element, init?: object) {
  act(() => {
    fireEvent[event](control, init)
  })
}

function type(control: Element, value: string) {
  fire('input', control, {
    target: {
      value
    }
  })
}

describe('preact-form', () => {
  describe('field', () => {
    describe('useFormField', () => {
      it('should tell the control whether the field has errors', () => {
        const $name = field('', required())

        function Test() {
          const [props] = useFormField($name)

          return (
            <button
              {...props}
              type='button'
            />
          )
        }

        const { container } = render(
          <Test/>
        )
        const control = container.firstElementChild!

        expect(control.getAttribute('aria-invalid')).toBe('false')

        act(() => {
          validate($name)
        })
        expect(control.getAttribute('aria-invalid')).toBe('true')

        act(() => $name('Ada'))
        expect(control.getAttribute('aria-invalid')).toBe('false')
      })

      it('should check the field as the control is left', () => {
        const $name = field('', required())

        function Test() {
          const [props, errors] = useFormField($name)

          return (
            <>
              <button
                {...props}
                type='button'
              />
              <output>
                {errors.join(',')}
              </output>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )

        expect(container.querySelector('output')!.textContent).toBe('')

        fire('focusOut', container.firstElementChild!)
        expect(container.querySelector('output')!.textContent).toBe('required')
      })

      it('should check the field only as focus leaves the control, not as it moves inside', () => {
        const $password = field('', required())

        function Test() {
          const [props, errors] = useFormField($password)

          return (
            <>
              <div {...props}>
                <input type='password'/>
                <button type='button'>
                  Show
                </button>
              </div>
              <output>
                {errors.join(',')}
              </output>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!
        const button = container.querySelector('button')!
        const output = container.querySelector('output')!

        fire('focusOut', input, {
          relatedTarget: button
        })
        expect(output.textContent).toBe('')

        fire('focusOut', button, {
          relatedTarget: document.body
        })
        expect(output.textContent).toBe('required')
      })

      it('should pass the props on and call a given handler after its own', () => {
        const $name = field('', required())
        const onBlur = vi.fn(() => $name.$errors())

        function Test() {
          const [props] = useFormField($name, {
            id: 'name',
            onBlur
          })

          return (
            <button
              {...props}
              type='button'
            />
          )
        }

        const { container } = render(
          <Test/>
        )
        const control = container.firstElementChild!

        expect(control.id).toBe('name')

        fire('focusOut', control)
        expect(onBlur).toHaveBeenCalledTimes(1)
        // The field was checked by then
        expect(onBlur).toHaveReturnedWith(['required'])
      })

      it('should leave the value and what changes it to the control', () => {
        const $country = field('', required())

        function Select(props: {
          value: string
          'aria-invalid': boolean
          onValueChange(value: string): void
          onBlur(event: FocusEvent): void
        }) {
          return (
            <button
              aria-invalid={props['aria-invalid']}
              onClick={() => props.onValueChange('France')}
              onBlur={props.onBlur}
            >
              {props.value}
            </button>
          )
        }

        function Test() {
          const [props] = useFormField($country)
          const country = useSignal($country)

          return (
            <Select
              {...props}
              value={country}
              onValueChange={$country}
            />
          )
        }

        const { container } = render(
          <Test/>
        )
        const control = container.querySelector('button')!

        fire('click', control)
        expect($country()).toBe('France')
        expect(control.textContent).toBe('France')
      })

      it('should infer the type of the errors', () => {
        function Test() {
          const [props, errors] = useFormField(field('', required(), email()), {
            id: 'email'
          })

          expectTypeOf(errors).toEqualTypeOf<readonly ('required' | 'email')[]>()
          expectTypeOf(props.id).toEqualTypeOf<string>()
          expectTypeOf(props['aria-invalid']).toEqualTypeOf<boolean>()

          return null
        }

        render(
          <Test/>
        )
      })
    })

    describe('useTextField', () => {
      it('should show the value of the field and write what is typed', () => {
        const $name = field('Ada')

        function Test() {
          const [props] = useTextField($name)

          return <input {...props}/>
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        expect(input.value).toBe('Ada')

        type(input, 'Grace')
        expect($name()).toBe('Grace')
        expect(input.value).toBe('Grace')

        act(() => $name('Linus'))
        expect(input.value).toBe('Linus')
      })

      it('should bind a textarea and a select', () => {
        const $note = field('')
        const $plan = field<'free' | 'pro'>('free')

        function Test() {
          const [note] = useTextField($note)
          const [plan] = useTextField($plan)

          return (
            <>
              <textarea {...note}/>
              <select {...plan}>
                <option value='free'>
                  Free
                </option>
                <option value='pro'>
                  Pro
                </option>
              </select>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )

        type(container.querySelector('textarea')!, 'Hello')
        expect($note()).toBe('Hello')

        type(container.querySelector('select')!, 'pro')
        expect($plan()).toBe('pro')
        expect(container.querySelector('select')!.value).toBe('pro')
      })

      it('should check the field as the control is left and tell its errors', () => {
        const $email = field('', required(), email())

        function Test() {
          const [props, errors] = useTextField($email)

          return (
            <>
              <input {...props}/>
              <output>
                {errors.join(',')}
              </output>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!
        const output = container.querySelector('output')!

        type(input, 'ada')
        expect(output.textContent).toBe('')
        expect(input.getAttribute('aria-invalid')).toBe('false')

        fire('focusOut', input)
        expect(output.textContent).toBe('email')
        expect(input.getAttribute('aria-invalid')).toBe('true')

        // An error goes as its field is changed
        type(input, 'ada@example.com')
        expect(output.textContent).toBe('')
      })

      it('should pass the props on and call the given handlers after its own', () => {
        const $name = field('', required())
        const onInput = vi.fn(() => $name())
        const onBlur = vi.fn(() => $name.$errors())

        function Test() {
          const [props] = useTextField($name, {
            name: 'name',
            placeholder: 'Name',
            onInput,
            onBlur
          })

          return <input {...props}/>
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        expect(input.name).toBe('name')
        expect(input.placeholder).toBe('Name')

        type(input, 'Ada')
        // The field holds the new value by then
        expect(onInput).toHaveReturnedWith('Ada')

        type(input, '')
        fire('focusOut', input)
        expect(onBlur).toHaveReturnedWith(['required'])
      })

      it('should infer the types of the props and the errors', () => {
        function Test({ $field }: { $field: Field<string, 'required'> }) {
          const [props, errors] = useTextField($field, {
            id: 'name'
          })

          expectTypeOf(props.value).toEqualTypeOf<string>()
          expectTypeOf(props.id).toEqualTypeOf<string>()
          expectTypeOf(errors).toEqualTypeOf<readonly 'required'[]>()

          const [planProps] = useTextField(field<'free' | 'pro'>('free'))

          expectTypeOf(planProps.value).toEqualTypeOf<'free' | 'pro'>()

          // @ts-expect-error a field of another value
          useTextField(field(1))

          return <input {...props}/>
        }

        render(
          <Test $field={field('', required())}/>
        )
      })
    })

    describe('useNumberField', () => {
      it('should show the number of the field and write the number typed', () => {
        const $amount = field<number | undefined>(1, required(), min(1))

        function Test() {
          const [props] = useNumberField($amount)

          return <input {...props}/>
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        expect(input.type).toBe('number')
        expect(input.value).toBe('1')

        type(input, '5')
        expect($amount()).toBe(5)
        expect(input.value).toBe('5')
      })

      it('should take an input with no number in it for no value', () => {
        const $amount = field<number | undefined>(1, required())

        function Test() {
          const [props, errors] = useNumberField($amount)

          return (
            <>
              <input {...props}/>
              <output>
                {errors.join(',')}
              </output>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        type(input, '')
        expect($amount()).toBe(undefined)
        expect(input.value).toBe('')

        fire('focusOut', input)
        expect(container.querySelector('output')!.textContent).toBe('required')

        // A field with no value shows an empty input
        act(() => $amount(3))
        expect(input.value).toBe('3')
        act(() => $amount(undefined))
        expect(input.value).toBe('')
      })

      it('should let the props choose another type of the input', () => {
        const $volume = field<number | undefined>(5)
        const onInput = vi.fn(() => $volume())

        function Test() {
          const [props] = useNumberField($volume, {
            type: 'range',
            max: 10,
            onInput
          })

          return <input {...props}/>
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        expect(input.type).toBe('range')
        expect(input.max).toBe('10')

        type(input, '7')
        expect(onInput).toHaveReturnedWith(7)
      })
    })

    describe('useCheckboxField', () => {
      it('should show the flag of the field and write it as the box is ticked', () => {
        const $agree = field(false, required())
        const onInput = vi.fn(() => $agree())

        function Test() {
          const [props, errors] = useCheckboxField($agree, {
            onInput
          })

          return (
            <>
              <input {...props}/>
              <output>
                {errors.join(',')}
              </output>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        expect(input.type).toBe('checkbox')
        expect(input.checked).toBe(false)

        fire('focusOut', input)
        expect(container.querySelector('output')!.textContent).toBe('required')

        fire('click', input)
        expect($agree()).toBe(true)
        expect(input.checked).toBe(true)
        expect(onInput).toHaveReturnedWith(true)

        act(() => $agree(false))
        expect(input.checked).toBe(false)
      })
    })

    describe('useRadioField', () => {
      it('should tick the button of the value the field holds and write a chosen one', () => {
        const $plan = field<'free' | 'pro' | undefined>(undefined, required())
        const onInput = vi.fn(() => $plan())

        function Option({ value }: { value: 'free' | 'pro' }) {
          const [props] = useRadioField($plan, value, {
            name: 'plan',
            onInput
          })

          return <input {...props}/>
        }

        function Test() {
          return (
            <>
              <Option value='free'/>
              <Option value='pro'/>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const [free, pro] = container.querySelectorAll('input')

        expect(free.type).toBe('radio')
        expect(free.value).toBe('free')
        expect(free.name).toBe('plan')
        expect(free.checked).toBe(false)
        expect(pro.checked).toBe(false)

        fire('click', pro)
        expect($plan()).toBe('pro')
        expect(pro.checked).toBe(true)
        expect(free.checked).toBe(false)
        expect(onInput).toHaveReturnedWith('pro')

        act(() => $plan('free'))
        expect(free.checked).toBe(true)
        expect(pro.checked).toBe(false)
      })

      it('should take values that are numbers', () => {
        const $size = field(1)

        function Test() {
          const [small] = useRadioField($size, 1)
          const [large] = useRadioField($size, 2)

          // @ts-expect-error a value the field does not hold
          useRadioField($size, 'huge')

          return (
            <>
              <input {...small}/>
              <input {...large}/>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const [small, large] = container.querySelectorAll('input')

        expect(small.checked).toBe(true)

        fire('click', large)
        expect($size()).toBe(2)
      })
    })

    describe('useFileField', () => {
      it('should write the first of the chosen files', () => {
        const $photo = field<File | undefined>(undefined, required())
        const photo = new File(['photo'], 'photo.png')
        const onInput = vi.fn(() => $photo())

        function Test() {
          const [props, errors] = useFileField($photo, {
            accept: 'image/*',
            onInput
          })

          return (
            <>
              <input {...props}/>
              <output>
                {errors.join(',')}
              </output>
            </>
          )
        }

        const { container } = render(
          <Test/>
        )
        const input = container.querySelector('input')!

        expect(input.type).toBe('file')
        expect(input.accept).toBe('image/*')

        fire('focusOut', input)
        expect(container.querySelector('output')!.textContent).toBe('required')

        fire('input', input, {
          target: {
            files: [photo]
          }
        })
        expect($photo()).toBe(photo)
        expect(onInput).toHaveReturnedWith(photo)

        fire('input', input, {
          target: {
            files: []
          }
        })
        expect($photo()).toBe(undefined)
      })
    })
  })
})
