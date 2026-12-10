import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` → normal multi-file build for GitHub Pages (relative paths).
// `npm run build:single` → one self-contained HTML file for quick sharing.
// 新版本自动刷新 (1.0.30): dist/version.json carries src/version.ts's version; open pages poll it to find a release.
function versionJson(): Plugin {
  return {
    name: 'wk-version-json',
    generateBundle() {
      const m = /VERSION\s*=\s*'([^']+)'/.exec(readFileSync(resolve(__dirname, 'src/version.ts'), 'utf8'));
      if (!m) throw new Error('src/version.ts: no VERSION');
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: m[1] }) });
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [versionJson()],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 2000,
    // 手机复习页 (游戏设计 三): its own page at /m/, sharing the word data and rules with the game.
    rollupOptions:
      mode === 'single'
        ? {}
        : {
            input: { main: resolve(__dirname, 'index.html'), m: resolve(__dirname, 'm/index.html'), stats: resolve(__dirname, 'stats/index.html') },
            // 1.0.49 (手机首次打开更快): the word data and the Supabase client get chunks of their own, so a release that only
            // changes code keeps them cached in the browser instead of downloading ~1.9 MB again (phone and computer).
            output: {
              manualChunks: (id: string) => (id.includes('/src/data/lexicon.ts') ? 'lexicon' : id.includes('/node_modules/@supabase/') ? 'supabase' : undefined),
            },
          },
  },
}));
