import js from '@eslint/js'
import eslintConfigPrettier from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'platforms/**',
      'playwright-report/**',
      'test-results/**',
      '.github/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/polyfills.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/apps/**', '**/apps/*'],
              message: 'shared code cannot import app entries',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/apps/tizen/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/platform/webos', '**/platform/webos.ts'],
              message: 'the Tizen entry cannot import the webOS adapter',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/apps/webos/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/platform/tizen', '**/platform/tizen.ts'],
              message: 'the webOS entry cannot import the Tizen adapter',
            },
          ],
        },
      ],
    },
  },
  eslintConfigPrettier,
)
