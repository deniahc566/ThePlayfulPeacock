// Pictures shown when a link is shared: the game's poster with its name beside it, one per game and language, plus the home page.
// They are photographed from the built site, so run it after `npm run build` whenever a game or poster changes: node scripts/art/share.cjs
// Then build again to put the new pictures in. Needs Playwright.
const { chromium } = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const dist = path.join(root, 'dist');
const out = path.join(root, 'public/share');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, body) => (e ? res.writeHead(404).end() : res.writeHead(200, { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream' }).end(body)));
});

const css = `
  body{width:1200px;height:630px;overflow:hidden}
  .share{width:1200px;height:630px;display:grid;grid-template-columns:473px 1fr} .share .poster,.share .poster svg{height:630px;width:473px}
  .share .side{padding:34px 48px 40px 50px;display:flex;flex-direction:column;border-left:6px solid var(--ink);min-width:0}
  .share .mark{font-size:27px;min-height:0} .share .mark i{width:74px} .share .mark>span>span{display:inline}
  .share .name{margin:auto 0} .share .t-hero{font-size:180px;overflow-wrap:normal} .share .hook{margin:14px 0 0;font:800 40px/1.16 var(--big);text-wrap:balance} .share .facts{border-bottom:0;border-top-width:4px} .share .facts li+li{border-left-width:4px} .share .facts b{font-size:52px} .share .facts li{font-size:23px;padding:12px 22px 0} .share .facts li:first-child{padding-left:0}
  .front{position:relative;width:1200px;height:630px;background:#0d090f;color:var(--bright)} .front img{position:absolute;inset:0;width:1200px;height:750px;top:-16px} .front .t-hero{position:absolute;left:46px;top:78px;width:520px;font-size:70px;line-height:1.1}`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const at = `http://localhost:${server.address().port}`;
  const slugs = fs.readdirSync(path.join(root, 'src/data/games')).map((f) => f.slice(0, -5));
  const jobs = ['en', 'vi'].flatMap((lang) => [[lang], ...slugs.map((s) => [lang, s])]);
  const browser = await chromium.launch();
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, javaScriptEnabled: true, reducedMotion: 'reduce' });
    await page.addInitScript(() => localStorage.setItem('door.v1', 'open'));
    for (let job; (job = jobs.pop()); ) {
      const [lang, slug] = job;
      await page.goto(`${at}${lang === 'vi' ? '/vi' : ''}/${slug ? `games/${slug}/` : ''}`);
      await page.addStyleTag({ content: css });
      await page.evaluate((slug) => {
        const q = (s) => document.querySelector(s).outerHTML;
        const paper = document.querySelector('.site').dataset.paper;
        document.body.innerHTML = slug
          ? `<div class="share paper site" data-paper="${paper}">${q('.pinned .poster')}<div class="side"><span class="mark">${document.querySelector('.bar .mark').innerHTML}</span><div class="name">${q('h1')}${q('.hook')}</div>${q('.facts')}</div></div>`
          : `<div class="front"><img src="${document.querySelector('.sign source').getAttribute('srcset')}">${q('h1')}</div>`;
      }, slug);
      // As large as fits: up to three lines, and no word wider than its column.
      await page.evaluate(async () => {
        await document.fonts.ready;
        const h = document.querySelector('.share .t-hero');
        for (let size = 180; h && size > 60 && (h.scrollWidth > h.clientWidth || h.offsetHeight > 270); size -= 4) h.style.fontSize = `${size}px`;
      });
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
      await page.screenshot({ path: path.join(out, `${slug ?? 'home'}-${lang}.jpg`), type: 'jpeg', quality: 82 });
    }
  }));
  await browser.close();
  server.close();
})();
