import { defineConfig } from 'vitest/config';
import { aliases } from './aliases.config.mjs';

export default defineConfig({
  resolve: { alias: aliases },
  test: {
    // Tests live in tests/, in the same tree as src/. See AGENTS.md.
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
  },
});
