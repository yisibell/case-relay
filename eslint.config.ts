import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import format from 'eslint-plugin-format'
import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

const formatting = { semi: false, singleQuote: true }

export default defineConfig(
  globalIgnores([
    '.vitepress/cache/',
    '.vitepress/dist/',
    '.vitepress/.temp/',
    'playwright-report/',
    'docs/public/playwright-reports/',
    '.case-runs/',
    'test-results/',
    'pnpm-lock.yaml',
  ]),
  { plugins: { format } },
  {
    files: ['**/*.{ts,tsx,cts,mts}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      'format/prettier': ['error', { ...formatting, parser: 'typescript' }],
    },
  },
  {
    files: ['.vitepress/theme/index.ts'],
    rules: { 'no-undef': 'off' },
  },
  {
    files: ['**/*.vue'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      vue.configs['flat/essential'],
    ],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    rules: {
      'no-undef': 'off',
      'format/prettier': ['error', { ...formatting, parser: 'vue' }],
    },
  },
  {
    files: ['**/*.scss'],
    languageOptions: { parser: format.parserPlain },
    rules: { 'format/prettier': ['error', { parser: 'scss' }] },
  },
  {
    files: ['**/*.json'],
    ignores: ['package.json'],
    languageOptions: { parser: format.parserPlain },
    rules: { 'format/prettier': ['error', { parser: 'json' }] },
  },
  {
    files: ['**/*.{yaml,yml}'],
    languageOptions: { parser: format.parserPlain },
    rules: { 'format/prettier': ['error', { parser: 'yaml' }] },
  },
)
