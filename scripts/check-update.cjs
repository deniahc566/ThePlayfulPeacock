// What people meet while a new version goes live: npm run build, then node scripts/check-update.cjs. Needs Playwright and Chromium.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const dist = path.join(__dirname, '../dist');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' };

// The next version: the same site, with every file under /_astro/ renamed the way a real change renames them.
const next = fs.mkdtempSync(path.join(os.tmpdir(), 'peacock-next-'));
fs.cpSync(dist, next, { recursive: true });
const renamed = (name) => name.replace(/\.([\w-]{8})\.(\w+)$/, '.next$1.$2');
const names = fs.readdirSync(path.join(dist, '_astro'));
for (const f of fs.readdirSync(next, { recursive: true }).filter((x) => /\.(html|js|css)$/.test(x))) {
  let s = fs.readFileSync(path.join(next, f), 'utf8');
  for (const n of names) s = s.replaceAll(n, renamed(n));
  if (f === 'sw.js') s = s.replace(/peacock-\w+/, 'peacock-next');
  if (f.endsWith('.html')) s = s.replace('<body>', '<body data-next>');
  fs.writeFileSync(path.join(next, f), s);
}
for (const n of names) fs.renameSync(path.join(next, '_astro', n), path.join(next, '_astro', renamed(n)));
const asset = (dir, re) => '/_astro/' + fs.readdirSync(path.join(dir, '_astro')).find((n) => re.test(n));

const ok = [], bad = [];
const check = (n, c, x = '') => (c ? ok : bad).push(n + (c ? '' : ' -> ' + x));
// Cloudflare puts the rule for a folder on its 404 answers too, so a long-lived rule here would make them long-lived.
const rule = fs.readFileSync(path.join(dist, '_headers'), 'utf8').match(/^\/_astro\/\*\n\s+Cache-Control: (.*)$/m)?.[1];

/** A site of its own for each check. pick(path) says which version answers, as Cloudflare's servers disagree for a while. */
const site = async (pick) => {
  const s = { pick };
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]);
    const f = path.join(s.pick(url), url.endsWith('/') ? url + 'index.html' : url);
    fs.readFile(f, (e, b) => {
      r.writeHead(e ? 404 : 200, { 'content-type': e ? 'text/html' : T[f.split('.').pop()] || 'text/plain', 'cache-control': (url.startsWith('/_astro/') && rule) || 'public, max-age=0, must-revalidate' });
      r.end(e ? 'not found' : b);
    });
  });
  await new Promise((done) => srv.listen(0, done));
  return Object.assign(s, { base: `http://localhost:${srv.address().port}`, close: () => srv.close() });
};
const shows = (p, sel, timeout = 15000) => p.locator(sel).first().waitFor({ timeout }).then(() => true, () => false);
const pageUp = (p) => shows(p, '.tickets input[type=text]');
const settled = (p) => p.evaluate(async () => { const r = await navigator.serviceWorker.ready; while (r.active.state !== 'activated' || !navigator.serviceWorker.controller) await new Promise((f) => setTimeout(f, 50)); });
/** Waits until the next version is stored and in charge of the page. */
const landed = async (p) => {
  const there = () => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return (await caches.keys()).includes('peacock-next') && !r.installing && !r.waiting && r.active.state === 'activated'; });
  for (let i = 0; i < 100 && !(await there()); i++) await p.waitForTimeout(100);
};
const stored = (p) => p.evaluate(() => caches.keys());

(async () => {
  const b = await chromium.launch();
  const guard = async (n, pick, f) => {
    const s = await site(pick); const c = await b.newContext({ viewport: { width: 390, height: 844 } });
    await c.addInitScript(() => localStorage.setItem('door.v1', 'open'));
    try { await f(await c.newPage(), s, c); } catch (e) { bad.push(n + ' threw: ' + e.message.split('\n')[0]); }
    await c.close(); s.close();
  };
  await Promise.all([
    guard('open page', () => dist, async (p, s) => {
      await p.goto(s.base + '/play/'); await pageUp(p); await settled(p);
      s.pick = () => next;
      await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
      await landed(p);
      const got = await p.evaluate((u) => Promise.all(u.map((x) => fetch(x).then((r) => r.status))), [asset(dist, /^App\..*js$/), asset(dist, /^bell-1\./), asset(dist, /^play.*css$/)]);
      check('update: a page already open still gets the files it was built with', got.join() === '200,200,200', got.join());
      await p.reload(); check('update: the next load is the new version', (await p.locator('body[data-next]').count()) === 1 && (await pageUp(p)));
      await p.context().setOffline(true); await p.reload(); check('update: which also plays offline', await pageUp(p));
    }),
    guard('music', () => dist, async (p, s) => {
      const tune = asset(dist, /^luck-/); const asked = []; s.pick = (u) => { asked.push(u); return dist; };
      await p.goto(s.base + '/play/'); await pageUp(p); await settled(p); check('music: not fetched by people who never switch it on', !asked.includes(tune) && asked.some((u) => /bell-1/.test(u)));
      const hear = () => p.evaluate((u) => fetch(u).then(async (r) => (await r.arrayBuffer()).byteLength, () => 0), tune);
      const size = await hear(); await p.context().setOffline(true); check('music: a tune that was played once is there without a signal', size > 5e5 && (await hear()) === size, size); await p.context().setOffline(false);
      s.pick = () => next; await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); }); await landed(p);
      const left = await p.waitForFunction(async () => (await (await caches.open('music')).keys()).length === 0).then(() => true, () => false); check('music: a tune that is no longer used is thrown out', left);
    }),
    guard('first visit, scripts late', () => next, async (p, s) => {
      s.pick = (u) => (u.startsWith('/_astro/') ? dist : next); setTimeout(() => { s.pick = () => next; }, 3000);
      await p.goto(s.base + '/vi/play/'); check('rollout: a first visit whose scripts are not there yet recovers by itself', await pageUp(p));
    }),
    guard('first visit, styles late', () => next, async (p, s) => {
      s.pick = (u) => (u.endsWith('.css') ? dist : next); setTimeout(() => { s.pick = () => next; }, 1500);
      await p.goto(s.base + '/play/');
      const styled = await p.waitForFunction(() => document.querySelector('.dock .btn')?.getBoundingClientRect().height >= 56, null, { timeout: 15000 }).then(() => true, () => false);
      check('rollout: a first visit whose styles are not there yet gets full-size buttons', styled);
    }),
    guard('mixed download', () => dist, async (p, s) => {
      await p.goto(s.base + '/play/'); await pageUp(p); await settled(p); const before = (await stored(p)).join();
      s.pick = (u) => (u.endsWith('/') ? dist : next); // new files, old pages
      await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update().catch(() => {}); }); await p.waitForTimeout(3000);
      check('rollout: old pages are never stored with new files', (await stored(p)).join() === before, (await stored(p)).join());
      s.pick = () => next; await p.reload(); await landed(p); await p.reload();
      check('rollout: the new version is stored once every server has it', (await p.locator('body[data-next]').count()) === 1 && (await pageUp(p)));
    }),
    guard('gone for good', () => next, async (p, s) => {
      s.pick = (u) => (u.startsWith('/_astro/App') ? dist : next);
      let loads = 0; p.on('request', (r) => { if (r.isNavigationRequest()) loads++; });
      await p.goto(s.base + '/play/'); await p.waitForTimeout(20000); check('rollout: gives up after a few tries instead of reloading forever', loads === 5, loads);
    }),
  ]);
  console.log(`${ok.length} passed\n` + ok.map((x) => '  ok ' + x).join('\n') + (bad.length ? `\n${bad.length} FAILED\n` + bad.join('\n') : '\nno failures'));
  await b.close(); fs.rmSync(next, { recursive: true, force: true });
  if (bad.length) process.exitCode = 1;
})();
