// Prints every poster from the built site to scripts/art/wall/print, for wall.py to paste up. Needs Playwright.
const { chromium } = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.join(__dirname, '../../..');
const dist = path.join(root, 'dist');
const server = http.createServer((req, res) => {
  let f = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (f.endsWith('/')) f += 'index.html';
  const type = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' }[path.extname(f)];
  fs.readFile(f, (e, body) => (e ? res.writeHead(404).end() : res.writeHead(200, { 'content-type': type ?? 'application/octet-stream' }).end(body)));
});
(async () => {
  fs.mkdirSync(path.join(__dirname, 'print'), { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch();
  await Promise.all(['en', 'vi'].map(async (lang) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1240 } });
    await page.addInitScript(() => localStorage.setItem('door.v1', 'open'));
    for (const f of fs.readdirSync(path.join(root, 'src/data/games'))) {
      const slug = f.slice(0, -5);
      await page.goto(`http://localhost:${server.address().port}${lang === 'vi' ? '/vi' : ''}/games/${slug}/`);
      await page.addStyleTag({ content: '.pinned{position:static!important;height:auto!important}.pinned .poster{width:900px!important;height:1200px!important}' });
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.pinned .poster').screenshot({ path: path.join(__dirname, 'print', `${lang}-${slug}.png`) });
    }
  }));
  await browser.close();
  server.close();
})();
