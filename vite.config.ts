import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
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

// 电脑版离线 (1.0.100): dist/offline.json lists every file the game may load, with a short content hash, so the page can
// fill the offline cache (src/net/offline.ts) and refetch only what changed. The phone page, the stats page and the
// microphone test pages are left out.
function offlineJson(): Plugin {
  const skip = (f: string) => /^(m|stats)\//.test(f) || /^mictest/.test(f) || /\.(txt|md)$/.test(f) || f === 'sw.js' || f === 'version.json' || f === 'offline.json';
  const hash = (b: string | Uint8Array) => createHash('sha1').update(b).digest('hex').slice(0, 10);
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  return {
    name: 'wk-offline-json',
    generateBundle(_o, bundle) {
      const pub = resolve(__dirname, 'public');
      const files: Array<{ u: string; h: string; n: number }> = [];
      for (const p of walk(pub)) {
        const f = relative(pub, p).split('\\').join('/');
        if (skip(f)) continue;
        const b = readFileSync(p);
        files.push({ u: f, h: hash(b), n: b.length });
      }
      for (const [f, o] of Object.entries(bundle)) {
        if (skip(f)) continue;
        const src = o.type === 'chunk' ? o.code : o.source;
        if (f.endsWith('.html')) continue;
        files.push({ u: f, h: f.startsWith('assets/') ? '' : hash(src), n: typeof src === 'string' ? Buffer.byteLength(src) : src.length });
      }
      // The page itself (index.html) changes only with a release: the version stands in for its hash.
      const v = /VERSION\s*=\s*'([^']+)'/.exec(readFileSync(resolve(__dirname, 'src/version.ts'), 'utf8'))?.[1] ?? '';
      this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify({ v, files }) });
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [versionJson(), offlineJson()],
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
