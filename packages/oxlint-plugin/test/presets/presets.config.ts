import { defineConfig } from 'oxlint'
import recommended from '../../src/presets/recommended.ts'
import ssr from '../../src/presets/ssr.ts'
import strict from '../../src/presets/strict.ts'

// Only the rules of the presets, without the categories oxlint switches on by itself
export default defineConfig({
  extends: [recommended, ssr, strict],
  categories: {
    correctness: 'off'
  }
})
