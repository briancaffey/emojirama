import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';

const server = process.env.EMOJIRAMA_SERVER ?? 'http://localhost:8787';

/** After the bundle is written, tell the service worker which files make up the app shell. */
function offlineShell(): Plugin {
  let outDir = 'dist';
  return {
    name: 'emojirama-offline-shell',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string, rel: string) => {
        for (const name of readdirSync(dir)) {
          const full = resolve(dir, name), r = rel ? `${rel}/${name}` : name;
          if (statSync(full).isDirectory()) {
            // emoji pack art is cached on demand, not up front (it is ~20 MB)
            if (r !== 'emoji') walk(full, r);
          } else if (r !== 'sw.js' && !name.startsWith('.')) files.push(r);
        }
      };
      walk(outDir, '');
      const list = ['./', ...files.filter((f) => f !== 'index.html')].sort();
      const hash = createHash('sha1');
      for (const f of files.sort()) hash.update(f).update(readFileSync(resolve(outDir, f)));
      const template = readFileSync(resolve(import.meta.dirname, 'sw.template.js'), 'utf8');
      writeFileSync(resolve(outDir, 'sw.js'), template.replace('__BUILD__', hash.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(list)));
    },
  };
}

/** The commit this build came from, for the stats page. */
const [version, date] = (() => {
  try {
    return execSync('git log -1 --format=%h,%cI', { cwd: import.meta.dirname }).toString().trim().split(',');
  } catch {
    return ['local', new Date().toISOString()];
  }
})();

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version), __APP_DATE__: JSON.stringify(date) },
  // Relative URLs everywhere, so the same build works at a domain root, under
  // /emojirama/ on GitHub Pages, or behind nginx next to the Rust server.
  base: './',
  plugins: [offlineShell()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: server, changeOrigin: true },
      '/ws': { target: server, ws: true, changeOrigin: true },
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        lab: resolve(import.meta.dirname, 'lab.html'),
      },
    },
  },
});
