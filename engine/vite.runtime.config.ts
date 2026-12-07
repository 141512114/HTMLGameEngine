import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: false,
  build: {
    lib: {
      entry: 'src/runtime.ts',
      formats: ['iife'],
      name: 'HgeRuntime',
      fileName: () => 'runtime.iife.js',
    },
    outDir: 'dist',
    emptyOutDir: false,
  },
});
