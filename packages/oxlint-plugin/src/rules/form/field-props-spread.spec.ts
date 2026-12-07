import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './field-props-spread.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})

/**
 * Makes the expected error of a prop after a spread of the props of a hook.
 * @param prop - The prop.
 * @param spread - The spread name.
 * @param hook - The hook as it is called.
 * @returns The expected error.
 */
function error(prop: string, spread: string, hook: string) {
  const start = `\`${prop}\` after \`{...${spread}}\` replaces the one of \`${hook}\`: `

  return {
    message: new RegExp(`^${start.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')}`)
  }
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('form', () => {
      ruleTester.run('field-props-spread', rule, {
        valid: [
          {
            name: 'should pass own handlers and ref given to the hooks',
            filename: 'x.tsx',
            code: `
import { useForm, useTextField } from '@nano_kit/react-form'

export function SignIn() {
  const [formProps] = useForm(signInForm, {
    ref: formRef
  })
  const [emailProps, emailErrors] = useTextField($email, {
    onBlur: trackBlur
  })

  return (
    <form {...formProps}>
      <input
        {...emailProps}
        type='email'
      />
    </form>
  )
}
`
          },
          {
            name: 'should pass a prop before the spread, which tsc reports',
            filename: 'x.tsx',
            code: `
import { useTextField } from '@nano_kit/react-form'

export function Email() {
  const [emailProps] = useTextField($email)

  return <input onChange={logChange} {...emailProps} />
}
`
          },
          {
            name: 'should pass type and props the hook does not set',
            filename: 'x.tsx',
            code: `
import { useNumberField } from '@nano_kit/react-form'

export function Age() {
  const [ageProps] = useNumberField($age)

  return <input {...ageProps} type='text' inputMode='numeric' placeholder='Age' />
}
`
          },
          {
            name: 'should pass aria-busy after the props of useForm, which leaves the wait to the view',
            filename: 'x.tsx',
            code: `
import { useForm } from '@nano_kit/react-form'

export function SignIn() {
  const [formProps, , submitting] = useForm(signInForm)

  return <form {...formProps} aria-busy={submitting} />
}
`
          },
          {
            name: 'should pass a value and its changes beside the props of useFormField, which leaves them to the control',
            filename: 'x.tsx',
            code: `
import { useFormField } from '@nano_kit/react-form'

export function Color() {
  const [colorProps] = useFormField($color)

  return <ColorPicker {...colorProps} value={color} onChange={setColor} />
}
`
          },
          {
            name: 'should pass onChange after the props of a hook of Preact, which sets onInput',
            filename: 'x.tsx',
            code: `
import { useTextField } from '@nano_kit/preact-form'

export function Email() {
  const [emailProps] = useTextField($email)

  return <input {...emailProps} onChange={logChange} />
}
`
          },
          {
            name: 'should pass a spread of a member, which is not followed',
            filename: 'x.tsx',
            code: `
import { useTextField } from '@nano_kit/react-form'

export function Email() {
  const fields = {
    email: useTextField($email)[0]
  }

  return <input {...fields.email} onBlur={trackBlur} />
}
`
          },
          {
            name: 'should pass a spread of a name that does not hold the props of a hook',
            filename: 'x.tsx',
            code: `
import { useTextField } from '@nano_kit/react-form'

export function Email() {
  const [emailProps, emailErrors] = useTextField($email)

  return <EmailInput emailProps={emailProps} errors={emailErrors} />
}

function EmailInput({ emailProps }) {
  return <input {...emailProps} onBlur={trackBlur} />
}

function Errors() {
  const [errorProps] = useErrors()

  return <p {...errorProps} aria-invalid />
}
`
          },
          {
            name: 'should pass hooks of the same names from outside the kit',
            filename: 'x.tsx',
            code: `
import { useForm } from 'some-form-library'

export function SignIn() {
  const [formProps] = useForm(schema)

  return <form {...formProps} onSubmit={submit} />
}
`
          },
          {
            name: 'should pass the handler of a change after the props of a hook from a module of the app, which may be of either adapter',
            filename: 'x.tsx',
            code: `
import { useTextField } from '#app/kit'

export function Email() {
  const [emailProps] = useTextField($email)

  return <input {...emailProps} onChange={logChange} onInput={logInput} />
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            }
          }
        ],
        invalid: [
          {
            name: 'should report ref after the props of useForm and onBlur after the props of useTextField',
            filename: 'x.tsx',
            code: `
import { useForm, useTextField } from '@nano_kit/react-form'

export function SignIn() {
  const [formProps] = useForm(signInForm)
  const [emailProps, emailErrors] = useTextField($email)

  return (
    <form
      {...formProps}
      /* Replaces the hook's ref: after an attempt focus no longer goes to the field to fix */
      ref={formRef}
    >
      <input
        {...emailProps}
        /* Replaces the hook's onBlur: the field is never checked on blur */
        onBlur={trackBlur}
      />
    </form>
  )
}
`,
            errors: [
              {
                message: '`ref` after `{...formProps}` replaces the one of `useForm`: after a failed submit focus no longer goes to the control to fix. Pass it in the second argument of `useForm`, which gives it the element too.'
              },
              {
                message: '`onBlur` after `{...emailProps}` replaces the one of `useTextField`: the field is no longer checked as the control is left. Pass it in the second argument of `useTextField`, which calls it after its own.'
              }
            ]
          },
          {
            name: 'should report each prop the hooks of fields of React set',
            filename: 'x.tsx',
            code: `
import {
  useCheckboxField,
  useFileField,
  useFormField,
  useNumberField,
  useRadioField,
  useTextField
} from '@nano_kit/react-form'

export function Profile() {
  const [nameProps, nameErrors] = useTextField($name)
  const [ageProps] = useNumberField($age)
  const [agreeProps] = useCheckboxField($agree)
  const [planProps] = useRadioField($plan, 'pro')
  const [avatarProps] = useFileField($avatar)
  const [colorProps] = useFormField($color)

  return (
    <>
      <TextInput {...nameProps} aria-invalid={nameErrors.length > 0} value={name} onChange={setName} />
      <input {...ageProps} value={age} />
      <input {...agreeProps} checked />
      <input {...planProps} value='pro' checked={false} />
      <input {...avatarProps} onChange={preview} onBlur={track} />
      <ColorPicker {...colorProps} aria-invalid={false} />
    </>
  )
}
`,
            errors: [
              error('aria-invalid', 'nameProps', 'useTextField'),
              {
                message: '`value` after `{...nameProps}` replaces the one of `useTextField`: the control no longer shows the value of the field. Remove it, or bind the control with `useFormField`, which leaves the value and its changes to the control.'
              },
              {
                message: '`onChange` after `{...nameProps}` replaces the one of `useTextField`: the field is no longer written, and a controlled control takes no input. Pass it in the second argument of `useTextField`, which calls it after its own.'
              },
              error('value', 'ageProps', 'useNumberField'),
              error('checked', 'agreeProps', 'useCheckboxField'),
              error('value', 'planProps', 'useRadioField'),
              error('checked', 'planProps', 'useRadioField'),
              error('onChange', 'avatarProps', 'useFileField'),
              error('onBlur', 'avatarProps', 'useFileField'),
              {
                message: '`aria-invalid` after `{...colorProps}` replaces the one of `useFormField`: the hook no longer tells whether the field has errors, which assistive technologies and the focus after a failed submit rely on. Remove it: the hook sets it.'
              }
            ]
          },
          {
            name: 'should report each prop useForm sets',
            filename: 'x.tsx',
            code: `
import { useForm } from '@nano_kit/react-form'

export function SignIn() {
  const [formProps] = useForm(signInForm)

  return <form {...formProps} ref={formRef} noValidate={false} onSubmit={submit} onReset={reset} />
}
`,
            errors: [
              error('ref', 'formProps', 'useForm'),
              error('noValidate', 'formProps', 'useForm'),
              error('onSubmit', 'formProps', 'useForm'),
              error('onReset', 'formProps', 'useForm')
            ]
          },
          {
            name: 'should report onInput after the props of a hook of Preact',
            filename: 'x.tsx',
            code: `
import { useCheckboxField } from '@nano_kit/preact-form'

export function Agree() {
  const [agreeProps] = useCheckboxField($agree)

  return <input {...agreeProps} onInput={logInput} />
}
`,
            errors: [error('onInput', 'agreeProps', 'useCheckboxField')]
          },
          {
            name: 'should report the hooks under an alias and through a namespace',
            filename: 'x.tsx',
            code: `
import { useTextField as useText } from '@nano_kit/react-form'
import * as forms from '@nano_kit/preact-form'

export function Email() {
  const [emailProps] = useText($email)
  const [nameProps] = forms.useTextField($name)

  return (
    <>
      <input {...emailProps} onBlur={trackBlur} />
      <input {...nameProps} onInput={logInput} />
    </>
  )
}
`,
            errors: [
              error('onBlur', 'emailProps', 'useText'),
              error('onInput', 'nameProps', 'forms.useTextField')
            ]
          },
          {
            name: 'should report the hooks from a module of the app that re-exports the kit',
            filename: 'x.tsx',
            code: `
import { useForm, useTextField } from '#app/kit'

export function SignIn() {
  const [formProps] = useForm(signInForm)
  const [emailProps] = useTextField($email)

  return (
    <form {...formProps} ref={formRef}>
      <input {...emailProps} value={email} />
    </form>
  )
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [
              error('ref', 'formProps', 'useForm'),
              error('value', 'emailProps', 'useTextField')
            ]
          }
        ]
      })
    })
  })
})
