import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  define: { __APP_VERSION__: JSON.stringify(process.env.VERSION_NAME || version) },
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { '^/(api|mcp|oauth|\\.well-known)(/|$|\\?)': 'http://localhost:3001' } },
  test: { include: ['test/**/*.spec.ts'] },
});
