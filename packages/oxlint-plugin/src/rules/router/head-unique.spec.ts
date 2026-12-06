import { describe } from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'
import rule from './head-unique.ts'

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      lang: 'ts'
    }
  }
})
const titleError = {
  message: /^`title\(\)` is declared again in `Head\$`: the server and the tab show the last title, while `useTitle\(\)`, `Title\$` and the announcer take the first/
}

describe('oxlint-plugin', () => {
  describe('rules', () => {
    describe('router', () => {
      ruleTester.run('head-unique', rule, {
        valid: [
          {
            name: 'should pass one title with a function for a title that changes',
            code: `
import { meta, title } from '@nano_kit/router'

export function Head$() {
  const { $garden } = inject(Garden$)

  return [
    title(() => $garden().name),
    meta({ name: 'description', content: () => $garden().summary })
  ]
}
`
          },
          {
            name: 'should pass one title, lang and dir each and repeated descriptors of other kinds',
            code: `
import { dir, lang, link, meta, title } from '@nano_kit/router'

export function Head$() {
  return [
    title('Garden'),
    lang('en'),
    dir('ltr'),
    meta({ name: 'description', content: 'A garden' }),
    meta({ property: 'og:title', content: 'Garden' }),
    link({ rel: 'icon', href: '/icon.svg' })
  ]
}
`
          },
          {
            name: 'should pass a title in each of two returned arrays',
            code: `
import { title } from '@nano_kit/router'

export function Head$() {
  if (Math.random()) {
    return [title('A')]
  }

  return [title('B')]
}
`
          },
          {
            name: 'should pass a ternary with a title in both branches, which is one element',
            code: `
import { title } from '@nano_kit/react-router'

export function Head$() {
  const ok = true

  return [ok ? title('A') : title('B')]
}
`
          },
          {
            name: 'should pass the title element of nanoviews, which is not a head descriptor',
            code: `
import { title } from 'nanoviews'
import { title as headTitle } from '@nanoviews/router'

export function Head$() {
  return [headTitle('A'), title()('B')]
}
`
          },
          {
            name: 'should pass an array that is not returned by Head$',
            code: `
import { title } from '@nano_kit/router'

export function Head$() {
  const titles = [title('A'), title('B')]

  return [titles[0]]
}

export function Titles() {
  return [title('A'), title('B')]
}
`
          }
        ],
        invalid: [
          {
            name: 'should report a second title in Head$',
            code: `
import { meta, title } from '@nano_kit/router'

export function Head$() {
  const { $garden } = inject(Garden$)

  return [
    title('Garden'),
    meta({ name: 'description', content: () => $garden().summary }),
    title(() => $garden().name)
  ]
}
`,
            errors: [
              {
                message: '`title()` is declared again in `Head$`: the server and the tab show the last title, while `useTitle()`, `Title$` and the announcer take the first, so a screen reader announces a title the tab does not show. Keep one `title()`, with a function for a value that changes: `title(() => …)`.',
                line: 10,
                column: 4
              }
            ]
          },
          {
            name: 'should report every title after the first, and a second lang and dir',
            code: `
import { dir, lang, title } from '@nano_kit/router'

export const Head$ = function () {
  return [
    title('A'),
    title('B'),
    lang('en'),
    dir('ltr'),
    lang(() => $locale()),
    title('C'),
    dir('rtl')
  ]
}
`,
            errors: [
              {
                ...titleError,
                line: 7
              },
              {
                message: '`lang()` is declared again in `Head$`: the server and the tab take the last one, the first is extra, and a reactive one overrides the other whenever its value changes. Keep one `lang()`, with a function for a value that changes: `lang(() => …)`.',
                line: 10
              },
              {
                ...titleError,
                line: 11
              },
              {
                message: /^`dir\(\)` is declared again in `Head\$`/,
                line: 12
              }
            ]
          },
          {
            name: 'should report a second lang under an alias in an arrow that returns the array',
            code: `
import { lang as setLang } from '@nano_kit/svelte-router'

export const Head$ = () => [setLang('en'), setLang('de')]
`,
            errors: [
              {
                message: /^`setLang\(\)` is declared again in `Head\$`: .+ Keep one `setLang\(\)`, with a function for a value that changes: `setLang\(\(\) => …\)`\.$/,
                line: 4,
                column: 43
              }
            ]
          },
          {
            name: 'should report the router through a namespace and the router of nanoviews',
            code: `
import * as router from '@nano_kit/react-router'
import { title } from '@nanoviews/router'

export function Head$() {
  return [router.title('A'), router.title('B'), title('C')]
}
`,
            errors: [
              {
                message: /^`router\.title\(\)` is declared again in `Head\$`/
              },
              titleError
            ]
          },
          {
            name: 'should report a title from a module of the app that re-exports the kit',
            code: `
import { title } from '#app/kit'

export function Head$() {
  return [title('A'), title('B')]
}
`,
            settings: {
              nano_kit: {
                sources: ['#app/kit']
              }
            },
            errors: [titleError]
          },
          {
            name: 'should report a second title in the module script of a Svelte page',
            filename: 'Page.svelte',
            code: `
import { title } from '@nano_kit/svelte-router'

export function Head$() {
  return [title('A'), title('B')]
}
`,
            errors: [titleError]
          }
        ]
      })
    })
  })
})
