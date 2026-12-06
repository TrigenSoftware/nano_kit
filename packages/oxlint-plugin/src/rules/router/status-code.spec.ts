import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './status-code.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const returns200 = {
  message: /^`StatusCode\$` returns `200`: that is an answer, not silence/
}
const static200 = {
  message: /^`statusCode = 200` overrides the status of the layouts/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('router', () => {
      ruleTester.run('status-code', rule, {
        valid: [
          {
            name: 'should pass StatusCode$ that returns undefined when the page has nothing to say',
            code: `
export function StatusCode$() {
  const { $post } = inject(Post$)

  return $post() ? undefined : 404
}
`
          },
          {
            name: 'should pass a static status other than 200',
            code: `
export const statusCode = 410

export default function Gone() {
  return null
}
`
          },
          {
            name: 'should pass 200 in a nested callback or in a comparison, which is not the result',
            code: `
export function StatusCode$() {
  const { $codes, $code } = inject(Post$)

  if ($code() === 200) {
    return undefined
  }

  return $codes().some(code => code === 200) ? undefined : 404
}
`
          },
          {
            name: 'should pass a status named by a constant, which it cannot read without types',
            code: `
export const statusCode = HttpStatus.OK

export function StatusCode$() {
  return HttpStatus.OK
}
`
          },
          {
            name: 'should leave a store that Stores$ does not return to status-code-reads-stores',
            code: `
import { inject } from '@nano_kit/store'

export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export function StatusCode$() {
  const { $author } = inject(Author$)

  return $author() ? undefined : 404
}
`
          }
        ],
        invalid: [
          {
            name: 'should report 200 returned by StatusCode$',
            code: `
import { inject } from '@nano_kit/store'

export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export function StatusCode$() {
  const { $post } = inject(Post$)
  /* Not returned from Stores$: nobody waits for it */
  const { $author } = inject(Author$)

  /* 200 overrides the status of the layouts */
  return $post() && $author() ? 200 : 404
}
`,
            errors: [returns200]
          },
          {
            name: 'should report a static statusCode of 200',
            code: `
/* Overrides the status of the layouts, and without it the page answers 200 anyway */
export const statusCode = 200
`,
            errors: [static200]
          },
          {
            name: 'should report 200 from a plain return and from the fallback of ??',
            code: `
export function StatusCode$() {
  const { $post } = inject(Post$)

  if ($post()) {
    return 200
  }

  return $post.code() ?? 200
}
`,
            errors: [returns200, returns200]
          },
          {
            name: 'should report 200 from an arrow with an expression body and from the fallback of ||',
            code: `
export const StatusCode$ = () => inject(Post$).$code() || 200
`,
            errors: [returns200]
          },
          {
            name: 'should report 200 under parentheses and type assertions',
            code: `
export const statusCode = 200 as const

export function StatusCode$() {
  return isMissing() ? 404 : (200 satisfies number)
}
`,
            errors: [static200, returns200]
          }
        ]
      })
    })
  })
})
