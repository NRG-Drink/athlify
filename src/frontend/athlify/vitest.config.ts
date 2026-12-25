import { readdirSync, readFileSync } from 'node:fs'
import { configDefaults, coverageConfigDefaults, defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

const testFiles = readdirSync(new URL('./src', import.meta.url), {
  recursive: true,
  encoding: 'utf8',
})
  .filter((file) => /\.test\.tsx?$/.test(file))
  .map((file) => `src/${file.replaceAll('\\', '/')}`)

/** Module mocks do not reach modules a reused worker has already loaded, so these files get their own. */
const mockingTestFiles = testFiles.filter((file) =>
  /\bvi\.(do)?mock\(/i.test(readFileSync(new URL(file, import.meta.url), 'utf8')),
)

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['src/tests/setup.ts'],
      exclude: [...configDefaults.exclude, '**/.tsupgrader/**', '**/.claude/**'],
      projects: [
        {
          extends: true,
          test: {
            name: 'shared',
            isolate: false,
            setupFiles: ['src/tests/setup.shared.ts'],
            include: ['src/**/*.test.{ts,tsx}'],
            exclude: mockingTestFiles,
          },
        },
        { extends: true, test: { name: 'isolated', include: mockingTestFiles } },
      ],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          ...coverageConfigDefaults.exclude,
          '**/__generated__/**',
          '**/*.d.ts',
          'src/tests/**',
          'src/components/ui/color-mode.tsx',
          'src/components/ui/toaster.tsx',
          'src/components/ui/tooltip.tsx',
          'src/main.tsx',
          'coverage/**',
          'dist/**',
          '**/.tsupgrader/**',
        ],
      },
    },
  }),
)
