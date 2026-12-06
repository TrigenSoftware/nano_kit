import type { OxlintConfig } from 'oxlint'
import { testFiles } from './files.ts'

/**
 * The preset for any app on Nano Kit: the mistakes that break an app.
 */
const recommended: OxlintConfig = {
  jsPlugins: ['@nano_kit/oxlint-plugin'],
  rules: {
    'nano_kit/devtools-dev-only': 'error',
    'nano_kit/form-field-props-spread': 'error',
    'nano_kit/query-abort-signal-before-await': 'error',
    'nano_kit/query-exhaustive-params': 'error',
    'nano_kit/query-mutate-never-rejects': 'error',
    'nano_kit/query-previous-needs-dedupe': 'error',
    'nano_kit/query-pure-entities': 'error',
    'nano_kit/query-required-in-params': 'error',
    'nano_kit/react-no-store-in-render': 'error',
    'nano_kit/router-head-unique': 'error',
    'nano_kit/router-status-code': 'error',
    // It cannot see the stores of a layout, so it only warns
    'nano_kit/router-status-code-reads-stores': 'warn',
    'nano_kit/ssr-server-exports': 'error',
    'nano_kit/store-inject-context': 'error',
    'nano_kit/store-no-async-computed': 'error',
    'nano_kit/store-no-mutate-value': 'error',
    'nano_kit/store-no-token-call': 'error',
    'nano_kit/store-no-uncalled-signal': 'error',
    'nano_kit/store-pure-computed': 'error',
    'nano_kit/store-resolved-reads-before-await': 'error'
  },
  overrides: [
    {
      files: testFiles,
      rules: {
        'nano_kit/store-no-token-call': 'off'
      }
    }
  ]
}

export default recommended
