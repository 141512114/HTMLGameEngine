import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/.angular/**',
      '.superpowers/**',
      '**/test-results/**',
      '**/playwright-report/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // Angular splits its tsconfig into app and spec projects and the root one lists no files,
    // so the editor sources are linted against those two explicitly.
    files: ['editor/**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: ['editor/tsconfig.app.json', 'editor/tsconfig.spec.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // The engine and the editor model stay framework-free.
    files: ['engine/**', 'editor/src/app/model/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['@angular/*'] }],
    },
  },
  {
    // load.test.ts deliberately mutates untyped raw JSON to feed the loader broken input.
    files: ['engine/test/format/load.test.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
    // Node scripts: declare the few globals they use (no extra dependency for `globals`).
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: { URL: 'readonly', console: 'readonly' },
    },
  },
);
