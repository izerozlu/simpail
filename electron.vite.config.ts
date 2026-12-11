import { defineConfig } from 'electron-vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { aliases } from './aliases.config.mjs';

// Each process gets only the aliases it may use. See aliases.config.mts.
export default defineConfig(({ command }) => ({
  main: {
    // In dev, turn off Rolldown's "dce-only" minify. It inlines single-use variables,
    // so some TS lines get no JS line of their own and breakpoints on them do not stop.
    build: command === 'serve' ? { rolldownOptions: { output: { minify: false } } } : {},
    resolve: {
      alias: {
        '@main': aliases['@main'],
        '@resources': aliases['@resources'],
        '@shared': aliases['@shared'],
      },
    },
  },
  preload: {
    resolve: {
      alias: {
        '@preload': aliases['@preload'],
        '@shared': aliases['@shared'],
      },
    },
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': aliases['@renderer'],
        '@shared': aliases['@shared'],
      },
    },
    plugins: [vue(), tailwindcss()],
  },
}));
