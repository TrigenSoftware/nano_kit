import { isAbsolute } from 'node:path'
import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'

export default defineConfig({
  build: {
    target: 'esnext',
    lib: {
      formats: ['es'],
      entry: {
        index: './src/index.ts',
        'presets/recommended': './src/presets/recommended.ts',
        'presets/ssr': './src/presets/ssr.ts',
        'presets/strict': './src/presets/strict.ts'
      }
    },
    rolldownOptions: {
      external: id => !id.startsWith('.') && !isAbsolute(id),
      output: {
        topLevelVar: false
      }
    },
    sourcemap: true,
    minify: false,
    emptyOutDir: false
  },
  test: {
    // The app the presets are tested on has specs of its own, which are fixtures
    exclude: [...configDefaults.exclude, './package', './dist', './test/presets/app'],
    setupFiles: ['./test/setup.ts'],
    coverage: {
      reporter: [
        [
          'lcovonly',
          {
            projectRoot: '../..'
          }
        ],
        'text'
      ],
      include: ['src/**/*']
    }
  }
})
