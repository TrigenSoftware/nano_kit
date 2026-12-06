import type { OxlintConfig } from 'oxlint'
import { testFiles } from './files.ts'

/**
 * An addition to `recommended`: the conventions of Nano Kit,
 * on names, actions and the low-level API.
 */
const strict: OxlintConfig = {
  jsPlugins: ['@nano_kit/oxlint-plugin'],
  rules: {
    'nano_kit/store-no-low-level-api': 'error',
    'nano_kit/store-reactive-naming': 'error',
    'nano_kit/store-require-action': 'error',
    'nano_kit/store-token-naming': 'error'
  },
  overrides: [
    {
      files: testFiles,
      rules: {
        'nano_kit/store-no-low-level-api': 'off'
      }
    }
  ]
}

export default strict
