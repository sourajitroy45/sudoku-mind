/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { swPlugin } from './vite-plugin-sw.ts';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  base: '/sudoku-mind/',
  plugins: [react(), swPlugin()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: { globals: true, environment: 'node' },
});
