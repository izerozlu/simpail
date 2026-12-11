import { defineConfig } from 'vitest/config';
import { aliases } from './aliases.config.mjs';

export default defineConfig({
  resolve: { alias: aliases },
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
