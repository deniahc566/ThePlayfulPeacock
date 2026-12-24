// Pictures shown when a link is shared: one per game and language, plus the home page. Needs Playwright.
// Run after adding or renaming a game: node scripts/art/share.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (p) => fs.readFileSync(path.join(root, p));
const data = (p, type) => `data:${type};base64,${read(p).toString('base64')}`;
const svg = (p) => data(p, 'image/svg+xml');
const font = (family, file, weight = '400') => `@font-face{font-family:'${family}';font-weight:${weight};src:url(${data(`src/assets/fonts/${file}`, 'font/woff2')})}`;
// The Vietnamese files come first: given the chance, the Latin ones build ề from ê and a loose accent, and get it wrong.
const css = ['latin', 'latin-ext', 'vietnamese'].map((s, i) => font(`Title${i}`, `chonburi-${s}-400-normal.woff2`) + font(`Sign${i}`, `josefin-sans-${s}-wght-normal.woff2`, '100 700')).join('') + `
  *{box-sizing:border-box;margin:0} body{width:1200px;height:630px;overflow:hidden;color:#efe6d2;font-family:Sign2,Sign0,Sign1,sans-serif;font-weight:600}
  h1{font:400 var(--fs)/1.16 Title2,Title0,Title1,serif;text-wrap:balance}
  .brand{position:absolute;left:72px;bottom:52px;display:flex;align-items:center;gap:18px;font:400 32px/1 Title0,serif} .brand img{width:84px}
  .game{height:630px;padding:84px 72px 0;display:grid;grid-template-columns:340px 1fr;gap:56px;align-items:start;background:radial-gradient(70% 100% at 22% 0,rgb(242 180 92/.36),transparent),var(--room)}
  .coaster{position:relative;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,transparent 60%,rgb(26 18 32/.42) 60.5% 62%,transparent 62.5% 64.5%,rgb(26 18 32/.42) 65% 66.5%,transparent 67%),radial-gradient(circle at 34% 24%,#fdf7e9,#efe6d2 52%,#d8ccb4);box-shadow:0 22px 44px rgb(0 0 0/.45)}
  .coaster::after{content:'';position:absolute;inset:26%;background:var(--ink);-webkit-mask:var(--e) center/contain no-repeat;mask:var(--e) center/contain no-repeat}
  .words{padding-top:18px;display:grid;gap:22px} .facts{font-size:36px;line-height:1.35}
  .home{position:relative;height:630px;background:linear-gradient(#130c19,#2c1a33 46%,#593142)} .home>img{position:absolute;left:532px;top:36px;width:690px}
  .wall{position:absolute;inset:0 auto 0 0;width:560px;padding:88px 40px 0 72px;background:#17101c;box-shadow:2px 0 0 #c98d4e,9px 0 0 #2a1a26,11px 0 0 rgb(224 160 90/.4)}`;
const ROOM = { bar: '#3b2418', 'card-room': '#12382f', 'back-room': '#4c121b' };
const KIT = { en: { phone: 'one phone', cards: 'cards', dice: 'dice', cups: 'cups', hands: 'bare hands' }, vi: { phone: 'một điện thoại', cards: 'bộ bài', dice: 'xí ngầu', cups: 'ly', hands: 'tay không' } };
const HOME = { en: ['Drinking games for whoever’s at the table.', 54], vi: ['Trò chơi bàn nhậu, mấy người cũng chơi được.', 50] };

(async () => {
  const out = path.join(root, 'public/share');
  fs.mkdirSync(out, { recursive: true });
  const brand = `<p class="brand"><img src="${svg('src/assets/art/mark.svg')}"><span>The Playful Peacock</span></p>`;
  const games = fs.readdirSync(path.join(root, 'src/data/games')).map((f) => JSON.parse(read(`src/data/games/${f}`)));
  const jobs = [];
  for (const lang of ['en', 'vi']) {
    const [line, size] = HOME[lang];
    jobs.push([`home-${lang}`, `<div class="home"><img src="${svg('src/assets/art/roof.svg')}"><img src="${svg('src/assets/art/sign.svg')}"><div class="wall"><h1 style="--fs:${size}px">${line}</h1></div>${brand}</div>`]);
    for (const g of games) {
      const name = g.name[lang];
      const people = `${g.minPlayers === g.maxPlayers ? g.minPlayers : `${g.minPlayers}–${g.maxPlayers}`} ${lang === 'vi' ? 'người' : 'players'}`;
      jobs.push([`${g.slug}-${lang}`, `<div class="game" style="--room:${ROOM[g.room]};--ink:${g.room === 'back-room' ? '#5a1620' : '#1a1220'}"><div class="coaster" style="--e:url('${svg(`src/assets/emblems/${g.slug}.svg`)}')"></div><div class="words"><h1 style="--fs:${name.length > 20 ? 68 : name.length > 12 ? 80 : 98}px">${name}</h1><p class="facts">${people}, ${g.minutes} ${lang === 'vi' ? 'phút' : 'min'}<br>${KIT[lang][g.kit]}</p></div>${brand}</div>`]);
    }
  }
  const browser = await chromium.launch();
  await Promise.all(Array.from({ length: 6 }, async () => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (let job; (job = jobs.pop()); ) {
      await page.setContent(`<style>${css}</style>${job[1]}`);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(out, `${job[0]}.jpg`), type: 'jpeg', quality: 80 });
    }
  }));
  await browser.close();
})();
