import nkzw from '@nkzw/oxlint-config';
import { defineConfig, type OxlintOverride } from 'oxlint';

// Main-process modules in src/main/modules/. Add each new module here.
const MODULES = ['mail'] as const;

// The tests/ tree mirrors src/, so each rule for a src/ folder also applies to the
// same folder in tests/.
//
// No relative imports in src and tests. Use the alias of the code root:
// @main/, @preload/, @renderer/, @resources/ or @shared/ (see electron.vite.config.ts).
// Each override below replaces the rule for its files, so it must repeat this pattern.
const NO_RELATIVE = {
  group: ['./**', '../**'],
  message:
    'Use the @main/, @preload/, @renderer/, @resources/ or @shared/ alias instead of a relative import.',
};

const NO_MODULE_IMPORTS = {
  group: ['@main/modules/**', '**/modules/**'],
  message: 'Shared code must not import modules.',
};

// Module boundaries: a module may import another module only through its
// index.ts. Deep imports into another module are lint errors. See AGENTS.md.
const boundaryOverrides = MODULES.map((current): OxlintOverride => ({
  files: [`src/main/modules/${current}/**`, `tests/main/modules/${current}/**`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          NO_RELATIVE,
          ...MODULES.flatMap((other) =>
            other === current
              ? []
              : [
                  {
                    group: [`@main/modules/${other}/**`],
                    message: `Import ${other} only through its index.ts public API.`,
                  },
                ],
          ),
        ],
      },
    ],
  },
}));

// Code outside src/main/modules/ uses a module only through its index.ts.
const MODULE_INTERNALS = {
  group: MODULES.map((module) => `@main/modules/${module}/**`),
  message: 'Import a module only through its index.ts public API.',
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
      files: ['src/**', 'tests/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [NO_RELATIVE, MODULE_INTERNALS] }],
      },
    },
    ...boundaryOverrides,
    {
      // Vue compiler macros for <script setup>. They are not imported.
      files: ['**/*.vue'],
      globals: {
        defineEmits: 'readonly',
        defineExpose: 'readonly',
        defineModel: 'readonly',
        defineProps: 'readonly',
        defineSlots: 'readonly',
        withDefaults: 'readonly',
      },
    },
    {
      files: ['src/main/shared/**', 'src/shared/**', 'tests/main/shared/**', 'tests/shared/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [NO_RELATIVE, NO_MODULE_IMPORTS] }],
      },
    },
  ],
});
