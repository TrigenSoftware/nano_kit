import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import {
  describe,
  it,
  expect
} from 'vitest'
import plugin from './index.ts'
import recommended from './presets/recommended.ts'
import ssr from './presets/ssr.ts'
import strict from './presets/strict.ts'

const packageDir = path.join(import.meta.dirname, '..')
const presetsDir = path.join(packageDir, 'test', 'presets')
const docsDir = path.join(packageDir, '..', '..', 'website', 'src', 'content', 'docs', 'lint')
const rulesDir = path.join(import.meta.dirname, 'rules')
const presets = [
  recommended,
  ssr,
  strict
]

/**
 * Lints the fixture app of the presets with the oxlint CLI.
 * @returns The rules each file breaks, by file name.
 */
function lintFixtures() {
  const result = spawnSync(
    path.join(packageDir, 'node_modules', '.bin', 'oxlint'),
    ['-c', path.join(presetsDir, 'presets.config.ts'), path.join(presetsDir, 'app'), '--format', 'json'],
    {
      cwd: presetsDir,
      encoding: 'utf-8'
    }
  )
  const { diagnostics } = JSON.parse(result.stdout) as {
    diagnostics: {
      code: string
      filename: string
    }[]
  }
  const rules: Record<string, string[]> = {}

  for (const { code, filename } of diagnostics) {
    (rules[path.basename(filename)] ??= []).push(code)
  }

  return rules
}

describe('oxlint-plugin', () => {
  describe('plugin', () => {
    it('should be named nano_kit', () => {
      expect(plugin.meta.name).toBe('nano_kit')
    })

    it('should hold every rule of the folders of the packages as `<package>-<rule>`, with a page on the website at the address of the rule', () => {
      const files = fs.readdirSync(rulesDir).flatMap(
        kitPackage => fs.readdirSync(path.join(rulesDir, kitPackage))
          .filter(file => !file.endsWith('.spec.ts'))
          .map(file => `${kitPackage}-${path.basename(file, '.ts')}`)
      )

      expect(Object.keys(plugin.rules).toSorted()).toEqual(files.toSorted())

      for (const [key, rule] of Object.entries(plugin.rules)) {
        const [kitPackage] = key.split('-', 1)
        const name = key.slice(kitPackage.length + 1)

        expect(rule.meta.docs.url).toBe(`https://nano-kit.js.org/lint/${kitPackage}/${name}`)
        expect(fs.existsSync(path.join(docsDir, kitPackage, `${name}.mdx`))).toBe(true)
      }
    })
  })

  describe('presets', () => {
    it('should switch every rule on in exactly one preset', () => {
      const switchedOn = presets.flatMap(preset => Object.keys(preset.rules ?? {}))
      const rules = Object.keys(plugin.rules).map(key => `nano_kit/${key}`)

      expect(switchedOn.toSorted()).toEqual(rules.toSorted())
    })

    it('should load the plugin', () => {
      for (const preset of presets) {
        expect(preset.jsPlugins).toEqual(['@nano_kit/oxlint-plugin'])
      }
    })

    it('should report the rules of the presets through oxlint', () => {
      expect(lintFixtures()['clock.js']?.toSorted()).toEqual([
        'nano_kit(ssr-no-module-store)',
        'nano_kit(store-no-low-level-api)',
        'nano_kit(store-no-token-call)'
      ])
    })

    it('should let specs, stories and the config of Storybook call tokens, use the low-level API and keep state in a module', () => {
      const rules = lintFixtures()

      expect(rules['clock.spec.js']).toBeUndefined()
      expect(rules['clock.stories.js']).toBeUndefined()
      expect(rules['preview.js']).toBeUndefined()
    })
  })
}, 30_000)
