import nkzw from '@nkzw/oxlint-config';
import { defineConfig } from 'oxlint';

// No relative imports in src. Use the alias of the code root:
// @main/, @preload/, @renderer/ or @resources/ (see electron.vite.config.ts).
const NO_RELATIVE = {
  group: ['./**', '../**'],
  message:
    'Use the @main/, @preload/, @renderer/ or @resources/ alias instead of a relative import.',
};

export default defineConfig({
  extends: [nkzw],
  env: nkzw.env,
  // The shared config has no Vue plugin. Add it for the <script> part of .vue files.
  plugins: [...(nkzw.plugins ?? []), 'vue'],
  jsPlugins: ['./tools/oxlint/no-early-return.mjs'],
  rules: { 'project/no-early-return': 'error' },
  ignorePatterns: ['out', 'dist', 'coverage', 'node_modules'],
  overrides: [
    {
      files: ['src/**'],
      rules: { 'no-restricted-imports': ['error', { patterns: [NO_RELATIVE] }] },
    },
  ],
});
