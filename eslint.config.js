import fs from 'node:fs';
import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import imeSafeEnter from './eslint-rules/ime-safe-enter.js';
import noRawHtml from './eslint-rules/no-raw-html.js';

const lines = (max) => ['error', { max, skipBlankLines: true, skipComments: true }];
const features = fs
  .readdirSync('src/features', { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

// A feature may import only @/platform (public barrel) and @/ui-kit (barrel) plus its own files.
const crossFeature = (self) => ({
  files: [`src/features/${self}/**/*.{js,jsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...features
            .filter((f) => f !== self)
            .flatMap((f) => [
              {
                group: [`@/features/${f}`, `@/features/${f}/**`],
                message: `Cross-feature import: use platform APIs or events, not features/${f}.`,
              },
              {
                group: [`**/features/${f}/**`],
                message: 'Cross-feature relative import is forbidden.',
              },
            ]),
          {
            group: ['@/platform/*/**'],
            message: 'Import from the @/platform barrel only (F26 2.2).',
          },
          {
            group: ['@/ui-kit/*/**'],
            message: 'Import from the @/ui-kit barrel only (design-system 7.1).',
          },
        ],
      },
    ],
  },
});

export default [
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      'playwright-report/**',
      'src/features/index.generated.js',
      'dist-shortcuts/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
      draqen: { rules: { 'ime-safe-enter': imeSafeEnter, 'no-raw-html': noRawHtml } },
    },
    settings: { react: { version: '19' } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'react/prop-types': 'off',
      'draqen/ime-safe-enter': 'error',
      'draqen/no-raw-html': 'error',
      'max-lines': lines(150),
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 4],
      complexity: ['error', 12],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='document'][property.name='body']",
          message: 'No document.body portals: render inside the Shadow DOM (design-system 4).',
        },
      ],
    },
  },
  { files: ['src/**/use*.js'], rules: { 'max-lines': lines(100) } },
  { files: ['src/ui-kit/ime/**', 'eslint-rules/**'], rules: { 'draqen/ime-safe-enter': 'off' } },
  { files: ['src/platform/sanitize/**'], rules: { 'draqen/no-raw-html': 'off' } },
  { files: ['src/ui-kit/**'], rules: { 'max-lines': lines(200) } },
  {
    files: [
      '**/*.test.{js,jsx}',
      '**/*.testkit.{js,jsx}',
      '**/*.stories.jsx',
      'e2e/**',
      'scripts/**',
      'tools/**',
      '*.config.js',
    ],
    rules: {
      'max-lines-per-function': 'off',
      'max-lines': lines(300),
      'no-restricted-syntax': 'off', // tests assert on document.body
    },
  },
  ...features.map(crossFeature),
];
