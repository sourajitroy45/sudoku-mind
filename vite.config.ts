/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { swPlugin } from './vite-plugin-sw.ts';

export default defineConfig({
  base: '/sudoku-mind/',
  plugins: [react(), swPlugin()],
  test: { globals: true, environment: 'node' },
});
