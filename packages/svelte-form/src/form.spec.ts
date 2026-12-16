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
import type {
  ReadableSignal,
  WritableSignal
} from '@nano_kit/store'
import {
  type Form,
  email,
  field,
  form,
  required
} from '@nano_kit/form'
import {
  type FormHandlers,
  getForm,
  getFormField,
  getTextField
} from './index.js'
import FormFixture from '../test/FormFixture.svelte'
import PostFixture from '../test/PostFixture.svelte'
import SplitFormFixture from '../test/SplitFormFixture.svelte'

interface Credentials {
  email: string
  password: string
}

function login(onSubmit: (credentials: Credentials) => unknown = vi.fn()) {
  const fields = {
    $email: field('', required(), email()),
    $password: field('', required())
  }
  const loginForm = form(fields, onSubmit)

  return {
    fields,
    onSubmit,
    loginForm
  }
}

// The props of the fixture: the form and the bindings of its two fields
function bound(
  fields: ReturnType<typeof login>['fields'],
  loginForm: Form,
  given?: FormHandlers
) {
  return {
    props: {
      loginForm,
      email: getTextField(fields.$email),
      password: getTextField(fields.$password),
      given
    }
  }
}

// Let an attempt get over, and Svelte bring the page up to date after it
function settled() {
  return new Promise(resolve => setTimeout(resolve, 0))
}

async function submit(element: HTMLFormElement) {
  const passed = await fireEvent.submit(element)

  await settled()

  return passed
}

describe('svelte-form', () => {
  afterEach(cleanup)

  describe('form', () => {
    describe('getForm', () => {
      it('should give the form element what it needs', () => {
        const { fields, loginForm } = login()
        const { container } = render(FormFixture, bound(fields, loginForm))
        const element = container.querySelector('form')!

        expect(element.noValidate).toBe(true)
        // How the wait is told is up to the view
        expect(element.hasAttribute('aria-busy')).toBe(false)
        expect(container.querySelector('output')!.textContent).toBe('0:')
      })

      it('should run an attempt of the form as the element is submitted', async () => {
        const {
          fields,
          loginForm,
          onSubmit
        } = login()
        const { container } = render(FormFixture, bound(fields, loginForm))

        fields.$email('ada@example.com')
        fields.$password('secret')

        // The browser is not let to submit the form
        expect(await submit(container.querySelector('form')!)).toBe(false)
        expect(onSubmit).toHaveBeenCalledWith({
          email: 'ada@example.com',
          password: 'secret'
        })
        expect(container.querySelector('output')!.textContent).toBe('1:')
      })

      it('should tell while a submit is going', async () => {
        let answer = () => {}
        const { fields, loginForm } = login(() => new Promise<void>((resolve) => {
          answer = resolve
        }))
        const { container } = render(FormFixture, bound(fields, loginForm))
        const element = container.querySelector('form')!
        const button = container.querySelector('button')!

        fields.$email('ada@example.com')
        fields.$password('secret')
        await submit(element)

        expect(button.disabled).toBe(true)
        expect(element.hasAttribute('aria-busy')).toBe(false)

        answer()
        await settled()
        expect(button.disabled).toBe(false)
      })

      it('should give the error of the last attempt', async () => {
        const { fields, loginForm } = login(() => Promise.reject(new Error('WRONG_CREDENTIALS')))
        const { container } = render(FormFixture, bound(fields, loginForm))

        fields.$email('ada@example.com')
        fields.$password('secret')
        await submit(container.querySelector('form')!)

        expect(container.querySelector('output')!.textContent).toBe('1:WRONG_CREDENTIALS')
      })

      it('should submit with the given arguments', async () => {
        const onSubmit = vi.fn((_: { title: string }, _published: boolean) => {})
        const postForm = form({
          $title: field('Hello')
        }, onSubmit)
        const { container } = render(PostFixture, {
          props: {
            postForm
          }
        })

        await submit(container.querySelector('form')!)
        expect(onSubmit).toHaveBeenLastCalledWith({
          title: 'Hello'
        }, false)

        await fireEvent.click(container.querySelectorAll('button')[1])
        await settled()
        expect(onSubmit).toHaveBeenLastCalledWith({
          title: 'Hello'
        }, true)
      })

      it('should reset the form as the element is reset', async () => {
        const { fields, loginForm } = login(() => Promise.reject(new Error('WRONG_CREDENTIALS')))
        const { container } = render(FormFixture, bound(fields, loginForm))
        const element = container.querySelector('form')!
        const input = container.querySelector<HTMLInputElement>('input[name=email]')!

        await fireEvent.input(input, {
          target: {
            value: 'ada@example.com'
          }
        })
        fields.$password('secret')
        await submit(element)
        expect(container.querySelector('output')!.textContent).toBe('1:WRONG_CREDENTIALS')

        // The controls show the fields: the browser is not let to reset them on its own
        expect(await fireEvent.reset(element)).toBe(false)
        expect(fields.$email()).toBe('')
        expect(input.value).toBe('')
        expect(container.querySelector('output')!.textContent).toBe('1:')
      })

      it('should move focus to the first control that asks for a fix once an attempt is over', async () => {
        const {
          fields,
          loginForm,
          onSubmit
        } = login()
        const { container } = render(FormFixture, bound(fields, loginForm))
        const element = container.querySelector('form')!

        fields.$email('ada@example.com')
        await submit(element)

        expect(onSubmit).not.toHaveBeenCalled()
        expect(document.activeElement).toBe(container.querySelector('input[name=password]'))

        fields.$email('ada')
        await submit(element)
        expect(document.activeElement).toBe(container.querySelector('input[name=email]'))
      })

      it('should move focus to a control that stands outside the form element and belongs to it', async () => {
        const { fields, loginForm } = login()
        const { container } = render(SplitFormFixture, {
          loginForm,
          email: getTextField(fields.$email),
          password: getFormField(fields.$password)
        })

        await submit(container.querySelector('form')!)
        expect(document.activeElement).toBe(container.querySelector('input[name=email]'))
      })

      it('should move focus to a control that is not one of a form to the browser', async () => {
        const { fields, loginForm } = login()
        const { container } = render(SplitFormFixture, {
          loginForm,
          email: getTextField(fields.$email),
          password: getFormField(fields.$password)
        })

        fields.$email('ada@example.com')
        await submit(container.querySelector('form')!)
        expect(document.activeElement).toBe(container.querySelector('[role=textbox]'))
      })

      it('should not move focus to a control of another form', async () => {
        const first = login()
        const second = login()

        render(FormFixture, bound(first.fields, first.loginForm))
        render(FormFixture, bound(second.fields, second.loginForm))

        const [firstElement, secondElement] = document.querySelectorAll('form')

        await submit(firstElement)
        await submit(secondElement)
        expect(document.activeElement).toBe(secondElement.querySelector('input[name=email]'))
      })

      it('should focus the field with a server error and keep the error when focus leaves', async () => {
        const { fields } = login()
        const taken = form(fields, () => {
          fields.$password.$errors(['required'])

          throw new Error('WRONG_CREDENTIALS')
        })
        const { container } = render(FormFixture, bound(fields, taken))

        fields.$email('ada@example.com')
        fields.$password('secret')
        await submit(container.querySelector('form')!)

        const password = container.querySelector('input[name=password]')!

        expect(document.activeElement).toBe(password)

        await fireEvent.blur(password)

        expect(password.getAttribute('aria-invalid')).toBe('true')
        expect(fields.$password.$errors()).toEqual(['required'])
      })

      it('should leave focus where it is after an attempt that has passed', async () => {
        const { fields, loginForm } = login()
        const { container } = render(FormFixture, bound(fields, loginForm))
        const button = container.querySelector('button')!

        fields.$email('ada@example.com')
        fields.$password('secret')
        button.focus()
        await submit(container.querySelector('form')!)

        expect(document.activeElement).toBe(button)
      })

      it('should call onsuccess once an attempt the element has started has passed', async () => {
        let refused = true
        const { fields, loginForm } = login(() => {
          if (refused) {
            throw new Error('WRONG_CREDENTIALS')
          }
        })
        // Whether a submit is going as it is called
        const onsuccess = vi.fn(() => loginForm[2]())
        const { container } = render(FormFixture, bound(fields, loginForm, {
          onsuccess
        }))
        const element = container.querySelector('form')!

        // The fields stop the attempt
        await submit(element)
        expect(onsuccess).not.toHaveBeenCalled()

        fields.$email('ada@example.com')
        fields.$password('secret')
        // The handler throws
        await submit(element)
        expect(onsuccess).not.toHaveBeenCalled()

        refused = false
        await submit(element)
        expect(onsuccess).toHaveBeenCalledOnce()
        // The attempt is over by then
        expect(onsuccess).toHaveReturnedWith(false)

        // An attempt the element has not started is not its own
        await loginForm[0].submit()
        expect(onsuccess).toHaveBeenCalledOnce()
      })

      it('should keep onsuccess from the element', () => {
        const { loginForm } = login()
        const [$props] = getForm(loginForm, {
          id: 'login',
          onsuccess() {}
        })

        expectTypeOf($props()).not.toHaveProperty('onsuccess')
        expect($props()).toHaveProperty('id', 'login')
        expect($props()).not.toHaveProperty('onsuccess')
      })

      it('should not move focus for an attempt that was over before the form was shown', async () => {
        const { fields, loginForm } = login()

        await loginForm[0].submit()
        expect(loginForm[3]()).toBe(1)

        const { container } = render(FormFixture, bound(fields, loginForm))
        const input = container.querySelector('input[name=email]')!

        await settled()
        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(document.activeElement).not.toBe(input)
      })

      it('should stop moving focus once the form element is gone', async () => {
        const { fields, loginForm } = login()
        const { container, unmount } = render(FormFixture, bound(fields, loginForm))
        const input = container.querySelector<HTMLInputElement>('input[name=email]')!
        const focus = vi.spyOn(input, 'focus')

        unmount()
        await loginForm[0].submit()
        await settled()

        expect(focus).not.toHaveBeenCalled()
      })

      it('should pass the props on and call the given handlers after its own', async () => {
        const { fields, loginForm } = login()
        const onsubmit = vi.fn((event: { defaultPrevented: boolean }) => event.defaultPrevented)
        const onreset = vi.fn(() => fields.$email())
        const { container } = render(FormFixture, bound(fields, loginForm, {
          onsubmit,
          onreset
        }))
        const element = container.querySelector('form')!

        fields.$email('ada')
        await submit(element)
        // The browser was stopped by then
        expect(onsubmit).toHaveReturnedWith(true)

        await fireEvent.reset(element)
        // The form was reset by then
        expect(onreset).toHaveReturnedWith('')
      })

      it('should infer the types of what it gives', () => {
        const { fields, loginForm } = login()
        const withArguments = form(fields, (_: Credentials, _remember: boolean) => {})
        const [$props, $error, $submitting, $attempt] = getForm(loginForm, {
          id: 'login'
        })

        expectTypeOf($props().id).toEqualTypeOf<string>()
        expectTypeOf($props().novalidate).toEqualTypeOf<true>()
        expectTypeOf($error).toEqualTypeOf<WritableSignal<string | null>>()
        expectTypeOf($submitting).toEqualTypeOf<ReadableSignal<boolean>>()
        expectTypeOf($attempt).toEqualTypeOf<ReadableSignal<number>>()

        getForm(withArguments, undefined, true)
        // @ts-expect-error the arguments of the submit are missing
        getForm(withArguments)
      })
    })
  })
})
