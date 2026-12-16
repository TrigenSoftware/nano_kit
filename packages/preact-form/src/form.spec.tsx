import { createRef } from 'preact'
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
  type Form,
  email,
  field,
  form,
  required
} from '@nano_kit/form'
import {
  useFormField,
  useTextField
} from './field.js'
import {
  type FormHandlers,
  useForm
} from './form.js'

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

function Login({
  fields,
  loginForm,
  given
}: {
  fields: ReturnType<typeof login>['fields']
  loginForm: Form
  given?: FormHandlers
}) {
  const [props, error, submitting, attempt] = useForm(loginForm, given)
  const [emailProps] = useTextField(fields.$email)
  const [passwordProps] = useTextField(fields.$password)

  return (
    <form {...props}>
      <input
        {...emailProps}
        name='email'
      />
      <input
        {...passwordProps}
        name='password'
      />
      <button disabled={submitting}>
        Sign in
      </button>
      <output>
        {`${attempt}:${error}`}
      </output>
    </form>
  )
}

// The email stands before the form element and belongs to it by the `form` attribute,
// the password is no control of a form to the browser
function SplitLogin({
  fields,
  loginForm
}: {
  fields: ReturnType<typeof login>['fields']
  loginForm: Form
}) {
  const [props] = useForm(loginForm)
  const [emailProps] = useTextField(fields.$email)
  const [passwordProps] = useFormField(fields.$password)

  return (
    <>
      <input
        {...emailProps}
        name='email'
        form='login'
      />
      <form
        {...props}
        id='login'
      >
        <div
          {...passwordProps}
          role='textbox'
          tabIndex={0}
        />
      </form>
    </>
  )
}

// Submit the form element and let the attempt get over
async function submit(element: HTMLFormElement) {
  let passed = true

  await act(async () => {
    passed = fireEvent.submit(element)
    await new Promise(resolve => setTimeout(resolve, 0))
  })

  return passed
}

describe('preact-form', () => {
  describe('form', () => {
    describe('useForm', () => {
      it('should give the form element what it needs', () => {
        const { container } = render(
          <Login {...login()}/>
        )
        const element = container.querySelector('form')!

        expect(element.noValidate).toBe(true)
        // How the wait is told is up to the view
        expect(element.hasAttribute('aria-busy')).toBe(false)
        expect(container.querySelector('output')!.textContent).toBe('0:null')
      })

      it('should run an attempt of the form as the element is submitted', async () => {
        const store = login()
        const { container } = render(
          <Login {...store}/>
        )
        const element = container.querySelector('form')!

        store.fields.$email('ada@example.com')
        store.fields.$password('secret')

        // The browser is not let to submit the form
        expect(await submit(element)).toBe(false)
        expect(store.onSubmit).toHaveBeenCalledWith({
          email: 'ada@example.com',
          password: 'secret'
        })
        expect(container.querySelector('output')!.textContent).toBe('1:null')
      })

      it('should tell while a submit is going', async () => {
        let answer = () => {}
        const store = login(() => new Promise<void>((resolve) => {
          answer = resolve
        }))
        const { container } = render(
          <Login {...store}/>
        )
        const element = container.querySelector('form')!
        const button = container.querySelector('button')!

        store.fields.$email('ada@example.com')
        store.fields.$password('secret')
        await submit(element)

        expect(button.disabled).toBe(true)
        expect(element.hasAttribute('aria-busy')).toBe(false)

        await act(async () => {
          answer()
          await new Promise(resolve => setTimeout(resolve, 0))
        })
        expect(button.disabled).toBe(false)
      })

      it('should give the error of the last attempt', async () => {
        const store = login(() => Promise.reject(new Error('WRONG_CREDENTIALS')))
        const { container } = render(
          <Login {...store}/>
        )

        store.fields.$email('ada@example.com')
        store.fields.$password('secret')
        await submit(container.querySelector('form')!)

        expect(container.querySelector('output')!.textContent).toBe('1:WRONG_CREDENTIALS')
      })

      it('should submit with the given arguments', async () => {
        const onSubmit = vi.fn((_: { title: string }, _published: boolean) => {})
        const postForm = form({
          $title: field('Hello')
        }, onSubmit)

        function Post() {
          const [props] = useForm(postForm, undefined, false)

          return (
            <form {...props}>
              <button
                type='button'
                onClick={() => void postForm[0].submit(true)}
              >
                Publish
              </button>
            </form>
          )
        }

        const { container } = render(
          <Post/>
        )

        await submit(container.querySelector('form')!)
        expect(onSubmit).toHaveBeenLastCalledWith({
          title: 'Hello'
        }, false)

        await act(async () => {
          fireEvent.click(container.querySelector('button')!)
          await new Promise(resolve => setTimeout(resolve, 0))
        })
        expect(onSubmit).toHaveBeenLastCalledWith({
          title: 'Hello'
        }, true)
      })

      it('should reset the form as the element is reset', async () => {
        const store = login(() => Promise.reject(new Error('WRONG_CREDENTIALS')))
        const { container } = render(
          <Login {...store}/>
        )
        const element = container.querySelector('form')!
        const input = container.querySelector<HTMLInputElement>('input[name=email]')!

        fireEvent.input(input, {
          target: {
            value: 'ada@example.com'
          }
        })
        store.fields.$password('secret')
        await submit(element)
        expect(container.querySelector('output')!.textContent).toBe('1:WRONG_CREDENTIALS')

        let passed = true

        act(() => {
          passed = fireEvent.reset(element)
        })
        // The controls show the fields: the browser is not let to reset them on its own
        expect(passed).toBe(false)
        expect(store.fields.$email()).toBe('')
        expect(input.value).toBe('')
        expect(container.querySelector('output')!.textContent).toBe('1:null')
      })

      it('should move focus to the first control that asks for a fix once an attempt is over', async () => {
        const store = login()
        const { container } = render(
          <Login {...store}/>
        )
        const element = container.querySelector('form')!

        store.fields.$email('ada@example.com')
        await submit(element)

        expect(store.onSubmit).not.toHaveBeenCalled()
        expect(document.activeElement).toBe(container.querySelector('input[name=password]'))

        act(() => store.fields.$email('ada'))
        await submit(element)
        expect(document.activeElement).toBe(container.querySelector('input[name=email]'))
      })

      it('should move focus to a control that stands outside the form element and belongs to it', async () => {
        const store = login()
        const { container } = render(
          <SplitLogin {...store}/>
        )

        await submit(container.querySelector('form')!)
        expect(document.activeElement).toBe(container.querySelector('input[name=email]'))
      })

      it('should move focus to a control that is not one of a form to the browser', async () => {
        const store = login()
        const { container } = render(
          <SplitLogin {...store}/>
        )

        store.fields.$email('ada@example.com')
        await submit(container.querySelector('form')!)
        expect(document.activeElement).toBe(container.querySelector('[role=textbox]'))
      })

      it('should not move focus to a control of another form', async () => {
        const { container } = render(
          <>
            <Login {...login()}/>
            <Login {...login()}/>
          </>
        )
        const [first, second] = container.querySelectorAll('form')

        await submit(first)
        await submit(second)
        expect(document.activeElement).toBe(second.querySelector('input[name=email]'))
      })

      it('should focus the field with a server error and keep the error when focus leaves', async () => {
        const store = login()
        const taken = form(store.fields, () => {
          store.fields.$password.$errors(['required'])

          throw new Error('WRONG_CREDENTIALS')
        })
        const { container } = render(
          <Login
            fields={store.fields}
            loginForm={taken}
          />
        )

        store.fields.$email('ada@example.com')
        store.fields.$password('secret')
        await submit(container.querySelector('form')!)

        const password = container.querySelector('input[name=password]')!

        expect(document.activeElement).toBe(password)

        act(() => container.querySelector('button')!.focus())

        expect(password.getAttribute('aria-invalid')).toBe('true')
        expect(store.fields.$password.$errors()).toEqual(['required'])
      })

      it('should leave focus where it is after an attempt that has passed', async () => {
        const store = login()
        const { container } = render(
          <Login {...store}/>
        )
        const button = container.querySelector('button')!

        store.fields.$email('ada@example.com')
        store.fields.$password('secret')
        button.focus()
        await submit(container.querySelector('form')!)

        expect(document.activeElement).toBe(button)
      })

      it('should call onSuccess once an attempt the element has started has passed', async () => {
        let refused = true
        const store = login(() => {
          if (refused) {
            throw new Error('WRONG_CREDENTIALS')
          }
        })
        // Whether a submit is going as it is called
        const onSuccess = vi.fn(() => store.loginForm[2]())
        const { container } = render(
          <Login
            {...store}
            given={{
              onSuccess
            }}
          />
        )
        const element = container.querySelector('form')!

        // The fields stop the attempt
        await submit(element)
        expect(onSuccess).not.toHaveBeenCalled()

        store.fields.$email('ada@example.com')
        store.fields.$password('secret')
        // The handler throws
        await submit(element)
        expect(onSuccess).not.toHaveBeenCalled()

        refused = false
        await submit(element)
        expect(onSuccess).toHaveBeenCalledOnce()
        // The attempt is over by then
        expect(onSuccess).toHaveReturnedWith(false)

        // An attempt the element has not started is not its own
        await act(async () => {
          await store.loginForm[0].submit()
        })
        expect(onSuccess).toHaveBeenCalledOnce()
      })

      it('should keep onSuccess from the element', () => {
        const store = login()
        let given: object = {}

        function Test() {
          const [props] = useForm(store.loginForm, {
            id: 'login',
            onSuccess() {}
          })

          given = props
          expectTypeOf(props).not.toHaveProperty('onSuccess')

          return <form {...props}/>
        }

        render(
          <Test/>
        )
        expect(given).toHaveProperty('id', 'login')
        expect(given).not.toHaveProperty('onSuccess')
      })

      it('should not move focus for an attempt that was over before the form was shown', async () => {
        const store = login()

        await store.loginForm[0].submit()
        expect(store.loginForm[3]()).toBe(1)

        const { container } = render(
          <Login {...store}/>
        )
        const input = container.querySelector('input[name=email]')!

        expect(input.getAttribute('aria-invalid')).toBe('true')
        expect(document.activeElement).not.toBe(input)
      })

      it('should pass the props on and call the given handlers after its own', async () => {
        const store = login()
        const onSubmit = vi.fn((event: { defaultPrevented: boolean }) => event.defaultPrevented)
        const onReset = vi.fn(() => store.fields.$email())
        const { container } = render(
          <Login
            {...store}
            given={{
              onSubmit,
              onReset
            }}
          />
        )
        const element = container.querySelector('form')!

        store.fields.$email('ada')
        await submit(element)
        // The browser was stopped by then
        expect(onSubmit).toHaveReturnedWith(true)

        act(() => {
          fireEvent.reset(element)
        })
        // The form was reset by then
        expect(onReset).toHaveReturnedWith('')
      })

      it('should give the element to a ref that came with the props', () => {
        const store = login()
        const object = createRef<HTMLFormElement>()
        const callback = vi.fn()
        const first = render(
          <Login
            {...store}
            given={{
              ref: object
            }}
          />
        )

        expect(object.current).toBe(first.container.querySelector('form'))

        const second = render(
          <Login
            {...store}
            given={{
              ref: callback
            }}
          />
        )

        expect(callback).toHaveBeenLastCalledWith(second.container.querySelector('form'))
      })

      it('should infer the types of what it gives', () => {
        const store = login()
        const withArguments = form(store.fields, (_: Credentials, _remember: boolean) => {})

        function Test() {
          const [props, error, submitting, attempt] = useForm(store.loginForm, {
            id: 'login'
          })

          expectTypeOf(props.id).toEqualTypeOf<string>()
          expectTypeOf(props.noValidate).toEqualTypeOf<true>()
          expectTypeOf(error).toEqualTypeOf<string | null>()
          expectTypeOf(submitting).toEqualTypeOf<boolean>()
          expectTypeOf(attempt).toEqualTypeOf<number>()

          useForm(withArguments, undefined, true)
          // @ts-expect-error the arguments of the submit are missing
          useForm(withArguments)

          return <form {...props}/>
        }

        render(
          <Test/>
        )
      })
    })
  })
})
