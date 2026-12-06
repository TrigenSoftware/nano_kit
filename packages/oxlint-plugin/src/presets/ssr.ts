import type { OxlintConfig } from 'oxlint'
import { testFiles } from './files.ts'

/**
 * An addition to `recommended` for an app with server-side rendering:
 * the mistakes that break the server, where modules and browser globals are shared.
 */
const ssr: OxlintConfig = {
  jsPlugins: ['@nano_kit/oxlint-plugin'],
  rules: {
    'nano_kit/ssr-no-module-store': 'error',
    'nano_kit/ssr-no-raw-browser-state': 'error',
    'nano_kit/store-hydration-id': 'error'
  },
  overrides: [
    {
      files: testFiles,
      rules: {
        'nano_kit/ssr-no-module-store': 'off'
      }
    }
  ]
}

export default ssr
