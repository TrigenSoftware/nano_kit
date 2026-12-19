import { defineConfig } from '@trigen/oxlint'
import moduleConfig from '@trigen/oxlint-config/module'
import testConfig from '@trigen/oxlint-config/test'
import tsTypeCheckedConfig from '@trigen/oxlint-config/typescript-type-checked'
import rootConfig from '../../oxlint.config.ts'

export default defineConfig({
  extends: [
    rootConfig,
    moduleConfig,
    tsTypeCheckedConfig,
    testConfig
  ],
  env: {
    node: true
  },
  rules: {
    'eslint/no-use-before-define': 'off',
    'trigen/naming-convention': 'off',
    'typescript/no-empty-object-type': 'off',
    'typescript/no-unnecessary-type-arguments': 'off',
    'typescript/unified-signatures': 'off'
  }
})
