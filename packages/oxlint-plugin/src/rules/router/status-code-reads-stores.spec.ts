import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './status-code-reads-stores.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const notLoaded = (token: string) => ({
  message: `\`StatusCode$\` reads \`${token}\`, which \`Stores$\` of this module does not inject: the renderer calls \`StatusCode$\` after dehydration and waits only for the stores that \`Stores$\` returns, so \`${token}\` may not be loaded yet. Return its store from \`Stores$\`, unless the \`Stores$\` of a layout or of a block already does.`
})

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('router', () => {
      ruleTester.run('status-code-reads-stores', rule, {
        valid: [
          {
            name: 'should pass StatusCode$ that reads the stores of Stores$',
            code: `
import { inject } from '@nano_kit/store'

export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export function StatusCode$() {
  const { $post } = inject(Post$)

  return $post() ? undefined : 404
}
`
          },
          {
            name: 'should pass StatusCode$ in a module without Stores$',
            code: `
export function StatusCode$() {
  const { $post } = inject(Post$)

  return $post() ? undefined : 404
}
`
          },
          {
            name: 'should pass a store of a layout read by a module without Stores$',
            code: `
import { inject } from '@nano_kit/store'

export function StatusCode$() {
  const { $blog } = inject(Blog$)

  return $blog() ? undefined : 404
}
`
          },
          {
            name: 'should pass a token read by a function named inject that is not of the kit',
            code: `
import { inject } from './di'

export function Stores$() {
  return []
}

export function StatusCode$() {
  const { $author } = inject(Author$)

  return $author() ? undefined : 404
}
`
          },
          {
            name: 'should leave 200 returned by StatusCode$ to status-code',
            code: `
import { inject } from '@nano_kit/store'

export function Stores$() {
  const { $post } = inject(Post$)

  return [$post]
}

export function StatusCode$() {
  const { $post } = inject(Post$)

  return $post() ? 200 : 404
}
`
          }
        ],
        invalid: [
          {
            name: 'should report a store that Stores$ does not return',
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
            errors: [notLoaded('Author$')]
          },
          {
            name: 'should report a store read beside the spread list of a block, which does not turn the check off',
            code: `
import { inject } from '@nano_kit/store'

export function Stores$() {
  const { $post } = inject(Post$)

  return [$post, ...inject(PostFactsStores$)]
}

export function StatusCode$() {
  const { $author } = inject(Author$)

  return $author() ? undefined : 404
}
`,
            errors: [notLoaded('Author$')]
          },
          {
            name: 'should report inject under an alias and through a namespace',
            code: `
import { inject as use } from '@nano_kit/store'
import * as kit from 'kida'

export const Stores$ = () => [use(Post$).$post]

export const StatusCode$ = function () {
  const { $author } = use(Author$)
  const { $tags } = kit.inject(Tags$)

  return $author() && $tags() ? undefined : 404
}
`,
            errors: [notLoaded('Author$'), notLoaded('Tags$')]
          },
          {
            name: 'should report inject from a module of the app that re-exports the kit',
            code: `
import { inject } from '#app/kit'

export function Stores$() {
  return [inject(Post$).$post]
}

export function StatusCode$() {
  return inject(Author$).$author() ? undefined : 404
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [notLoaded('Author$')]
          }
        ]
      })
    })
  })
})
