import { readdirSync, readFileSync } from 'node:fs'
import { configDefaults, coverageConfigDefaults, defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

const sourceFiles = readdirSync(new URL('./src', import.meta.url), {
  recursive: true,
  encoding: 'utf8',
})
  .map((file) => `src/${file.replaceAll('\\', '/')}`)
  .filter((file) => /\.tsx?$/.test(file))

const isTestFile = (file: string) => /\.test\.tsx?$/.test(file)

const mocksModules = (file: string) =>
  /\bvi\.(do)?mock\(/i.test(readFileSync(new URL(file, import.meta.url), 'utf8'))

/** Module mocks do not reach modules a reused worker has already loaded, so these files get their own. */
const mockingTestFiles = sourceFiles.filter((file) => isTestFile(file) && mocksModules(file))

const mockingHelpers = sourceFiles.filter((file) => !isTestFile(file) && mocksModules(file))
if (mockingHelpers.length > 0) {
  throw new Error(`Call vi.mock only in test files, not in ${mockingHelpers.join(', ')}.`)
}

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
