import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: '.',
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'engine.js' },
    outDir: 'dist',
    // dist/runtime.iife.js is built separately and served to a running editor.
    emptyOutDir: false,
  },
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
});
