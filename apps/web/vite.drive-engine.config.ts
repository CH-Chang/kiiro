import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/drive-engine/index.ts', formats: ['iife'], name: 'kiiroDrive', fileName: () => 'drive-engine.js' },
  },
});
