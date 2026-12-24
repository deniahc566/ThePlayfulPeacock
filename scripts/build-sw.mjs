// Writes dist/sw.js: every built file is stored on first visit, so the games keep working with no network.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
// Cloudflare answers a wrong address with the nearest 404.html. Astro only names the top one that way.
renameSync(join(dist, 'vi/404/index.html'), join(dist, 'vi/404.html'));
rmdirSync(join(dist, 'vi/404'));
/** Pages and what they need. Not the copies for assistants, the share pictures, or files Cloudflare reads itself. */
const playable = (f) => !/^(_headers|(vi\/)?404\.html|api\/|share\/)|\.(md|txt|xml|json|map)$/.test(f);
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => join(f.parentPath, f.name))
  .filter((f) => playable(relative(dist, f).split(sep).join('/')))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(f));
const urls = files.map((f) => '/' + relative(dist, f).split(sep).join('/').replace(/(^|\/)index\.html$/, '$1'));

writeFileSync(join(dist, 'sw.js'), `const CACHE = 'peacock-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(urls)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
`);
console.log(`sw.js: ${urls.length} files stored for offline play`);
