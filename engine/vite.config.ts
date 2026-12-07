import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: '.',
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'engine.js' },
    outDir: 'dist',
  },
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
});
