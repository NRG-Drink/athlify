import { configDefaults, coverageConfigDefaults, defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['src/tests/setup.ts'],
      exclude: [...configDefaults.exclude, '**/.tsupgrader/**', '**/.claude/**'],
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
