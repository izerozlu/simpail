import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

// One import alias per code root. Relative imports are blocked by oxlint.
// Keep these in sync with "paths" in tsconfig.node.json and tsconfig.web.json.
export default defineConfig({
  main: {
    resolve: {
      alias: {
        '@main': resolve('src/main'),
        '@resources': resolve('resources'),
      },
    },
  },
  preload: {
    resolve: {
      alias: {
        '@preload': resolve('src/preload'),
      },
    },
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
      },
    },
    plugins: [vue(), tailwindcss()],
  },
});
