import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/**
 * Writes sw.js at build time: the list of every built file, cached on first visit so the game
 * runs offline. The page itself is fetched fresh when a network is there, so a new release
 * shows on the next visit.
 */
function offline(): Plugin {
  return {
    name: 'marks-gambit-offline',
    apply: 'build',
    generateBundle(_options, bundle) {
      // The painted cast is not fetched up front: 57 pictures would hold up the first visit.
      // The worker keeps each one as it loads, and the game warms the ones the current save needs.
      const files = [...Object.keys(bundle), ...readdirSync('public')].filter((f) => f !== 'robots.txt' && f !== 'sw.js' && !f.startsWith('assets/cast/')).sort();
      const version = createHash('sha256')
        .update(files.join('|'))
        .update(Object.values(bundle).map((c) => ('code' in c ? c.code : String(c.source).length)).join('|'))
        .digest('hex')
        .slice(0, 12);
      const source = `const CACHE = 'marks-gambit-${version}';
const FILES = ${JSON.stringify(['./', ...files.map((f) => `./${f}`)])};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('marks-gambit-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); } return res; }).catch(() => caches.match('./', { cacheName: CACHE, ignoreVary: true }).then((hit) => hit || Response.error())));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && (res.headers.get('content-type') || '').startsWith('image/') && new URL(req.url).pathname.includes('/assets/cast/')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  build: {
    // A painted file is always a file of its own, however small: the offline worker caches it and a failed load falls back to the crest.
    assetsInlineLimit: (file) => (file.includes('art/cast/') ? false : undefined),
    outDir: 'dist',
    target: 'es2022',
    rollupOptions: {
      output: {
        // The painted cast builds into a folder of its own so the offline worker can tell it from the shell.
        assetFileNames: (asset) => ((asset.originalFileNames ?? []).some((f) => f.includes('art/cast/')) ? 'assets/cast/[name]-[hash][extname]' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
  plugins: [offline()],
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
