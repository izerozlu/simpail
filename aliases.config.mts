import { resolve } from 'node:path';

// One import alias per code root. Relative imports are blocked by oxlint.
// Used by electron.vite.config.ts and vitest.config.mts. Keep these in sync with
// "paths" in tsconfig.node.json and tsconfig.web.json.
const root = import.meta.dirname;

export const aliases = {
  '@main': resolve(root, 'src/main'),
  '@preload': resolve(root, 'src/preload'),
  '@renderer': resolve(root, 'src/renderer/src'),
  '@resources': resolve(root, 'resources'),
  // Code shared by all processes: the IPC contract (types and constants only).
  '@shared': resolve(root, 'src/shared'),
};
