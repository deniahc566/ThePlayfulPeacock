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

// Cloudflare's servers do not all switch to a new version at once, and a page can stay open across several.
// So a version is stored only when it is whole, and the files of the two before it are kept for pages still open.
writeFileSync(join(dist, 'sw.js'), `const CACHE = 'peacock-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(urls)};
const KEEP = 2;
const hashed = (path) => path.startsWith('/_astro/');
// A hashed name always means the same content, so an earlier version's copy will do. The rest is checked with the server.
const get = async (path) => {
  const res = (hashed(path) && await caches.match(path)) || await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(path + ' answered ' + res.status);
  if (path.endsWith('/')) {
    const needs = (await res.clone().text()).match(/\\/_astro\\/[\\w.-]+/g) || [];
    if (!needs.every((f) => FILES.includes(f))) throw new Error(path + ' is from another version');
  }
  return [path, res];
};
// Nothing is stored until everything has arrived. If that fails, the browser tries again on a later visit.
const store = async () => {
  const all = await Promise.all(FILES.map(get));
  const cache = await caches.open(CACHE);
  await Promise.all(all.map(([path, res]) => cache.put(path, res)));
};
const tidy = async () => {
  const older = (await caches.keys()).filter((k) => k !== CACHE);
  await Promise.all(older.slice(0, -KEEP).map((k) => caches.delete(k)));
};
const answer = async (request, path) =>
  await caches.match(request, { ignoreSearch: true, cacheName: CACHE })
  || (hashed(path) && await caches.match(request, { ignoreSearch: true }))
  || fetch(request);
self.addEventListener('install', (e) => e.waitUntil(store().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(tidy().then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(answer(e.request, url.pathname));
});
`);
console.log(`sw.js: ${urls.length} files stored for offline play`);
