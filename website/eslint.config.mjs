// @ts-check
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import eslintPluginAstro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist/', '.astro/', 'node_modules/'] },
  {
    files: ['**/*.{mjs,ts,astro}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      eslintPluginAstro.configs.recommended,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    // astro-eslint-parser ignores projectService and only accepts `project`.
    files: ['**/*.astro'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.astro'],
      },
    },
    rules: {
      // Astro types each JSX element as `any`, so each `.map()` in a template trips this rule.
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
);
