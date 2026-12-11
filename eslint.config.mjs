// ESLint only checks Vue templates here. oxlint checks all script code, and
// oxfmt formats everything. See oxlint.config.ts and .oxfmtrc.json.
import { defineConfig } from 'eslint/config';
import eslintPluginVue from 'eslint-plugin-vue';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['**/node_modules', '**/dist', '**/out'] },
  {
    files: ['**/*.vue'],
    extends: [eslintPluginVue.configs['flat/recommended']],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      'vue/require-default-prop': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
    },
  },
  // Turn off style rules that conflict with the formatter (oxfmt).
  eslintConfigPrettier,
);
