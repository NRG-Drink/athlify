import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // https://eslint.org/docs/latest/rules/no-unused-vars
      '@typescript-eslint/no-unused-vars': 'warn',
      // https://archive.eslint.org/docs/4.0.0/rules/prefer-const
      'prefer-const': [
        'warn',
        {
          destructuring: 'all',
          ignoreReadBeforeAssign: false,
        },
      ],
    },
  },
  {
    // Shared building blocks stay free of domain code: a feature may use them, never the reverse.
    files: ['src/components/**/*.{ts,tsx}', 'src/lib/**/*.{ts,tsx}', 'src/relay/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)features/',
              message:
                'Shared code must not import from features/. Move the shared part down instead.',
            },
          ],
        },
      ],
    },
  },
  {
    // Design rules that a selector can check, see docs/copilot/frontend/DESIGN-SYSTEM.md.
    files: ['src/**/*.tsx'],
    ignores: ['src/tests/**', 'src/theme/**', 'src/components/ui/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXAttribute[name.name=/^(rounded|border.*Radius)$/] Literal[value=type(string)][value!=/^(l1|l2|l3|full|none|0)$/]',
          message: 'Use the radius l1, l2 or l3 (or full, none).',
        },
        {
          selector:
            "JSXAttribute[name.name='colorPalette'] Literal[value=type(string)][value!=/^(brand|red)$/]",
          message: 'Use colorPalette brand, or red for destructive actions.',
        },
        {
          selector:
            'JSXAttribute[name.name!=/^(href|to)$/] Literal[value=/^#([0-9a-fA-F]{3}){1,2}([0-9a-fA-F]{2})?$/]',
          message: 'Use a semantic colour token instead of a hex value.',
        },
        {
          selector:
            "JSXOpeningElement > JSXMemberExpression[object.name='Collapsible'][property.name='Indicator']",
          message: 'Use FoldIndicator, which respects reduced motion.',
        },
      ],
    },
  },
  {
    files: ['src/components/FoldIndicator.tsx'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    // Generated Chakra UI snippets (npx @chakra-ui/cli snippet add); keep them as generated.
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },
])
