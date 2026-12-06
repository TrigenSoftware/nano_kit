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
  // The app the presets are tested on breaks the rules on purpose
  ignorePatterns: ['test/presets/app'],
  env: {
    node: true
  },
  rules: {
    // A plugin and its rules are default exports, as oxlint loads them
    'import/no-default-export': 'off',
    // Rules count the arguments of the kit's functions by their positions
    'eslint/no-magic-numbers': 'off',
    // oxlint exports no types of its AST and of the context of a rule, so the rules read nodes as `any`, by their `type`
    'typescript/no-explicit-any': 'off',
    'typescript/no-unsafe-argument': 'off',
    'typescript/no-unsafe-assignment': 'off',
    'typescript/no-unsafe-call': 'off',
    'typescript/no-unsafe-member-access': 'off',
    'typescript/no-unsafe-return': 'off',
    // The helpers of a rule read the imports its `Program` visitor collects into a `let` declared after them
    'eslint/no-use-before-define': 'off',
    // A visitor of `walk` returns `false` to skip what is under a node, or nothing
    'typescript/no-invalid-void-type': 'off'
  }
})
