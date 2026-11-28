import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` → normal multi-file build for GitHub Pages (relative paths).
// `npm run build:single` → one self-contained HTML file for quick sharing.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 2000,
    // 手机复习页 (游戏设计 三): its own page at /m/, sharing the word data and rules with the game.
    rollupOptions: mode === 'single' ? {} : { input: { main: resolve(__dirname, 'index.html'), m: resolve(__dirname, 'm/index.html') } },
  },
}));
