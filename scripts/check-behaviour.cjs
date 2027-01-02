// Behaviour checks on the built site: npm run build, then node scripts/check-behaviour.cjs. Needs Playwright and Chromium.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dist = path.join(__dirname, '../dist');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', mp3: 'audio/mpeg', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json', json: 'application/json', md: 'text/markdown', txt: 'text/plain', xml: 'application/xml', jpg: 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': e ? 'text/html' : T[f.split('.').pop()] || 'text/plain' }); r.end(e ? fs.readFileSync(path.join(dist, q.url.startsWith('/vi/') ? 'vi/404.html' : '404.html')) : b); });
});
// Dozens of pages open at once, so a busy machine can need several seconds for one of them.
const WAIT = 15000;
const ok = []; const bad = [];
// On a busy machine a page can be up before the browser is ready to move a poster into it. It then skips the movement and says so. Nobody sees that.
const broke = (e) => { if (!/^Transition was aborted because of invalid state\. Page already revealed$/.test(e.message)) bad.push('page error: ' + e.message); };
const check = (n, c, x = '') => (c ? ok : bad).push(n + (c ? '' : ' -> ' + x));
// The screen redraws a moment after a tap: wait up to 2 s for the expected count, then report what is there.
const count = async (loc, n, ms = 2000) => { let c; for (let i = 0; i < ms / 50; i++) { c = await loc.count(); if (c === n) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
// A page that has only just been opened still has to fetch and start its script, so it gets as long as any other page.
const loaded = (loc, n) => count(loc, n, WAIT);
// Focus moves just after the screen redraws, so it gets the same 2 s.
const focused = (p, sel) => p.waitForFunction((s) => document.activeElement?.matches(s), sel, { timeout: 2000 }).then(() => true, () => false);
srv.listen(0, async () => {
  const base = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch();
  // Everything below starts inside. Only the door checks start on the street.
  const fresh = b.newContext.bind(b);
  b.newContext = async (o) => { const c = await fresh(o); await c.addInitScript(() => localStorage.setItem('door.v1', 'open')); return c; };
  const open = async (o = {}, url = '/play/', n = 4) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(WAIT);
    p.on('pageerror', broke); p.on('console', (m) => m.type() === 'error' && bad.push('console: ' + m.text()));
    await p.goto(base + url);
    for (let i = 0; i < n; i++) await p.locator('.tickets input[type=text]').nth(i).fill('ABCD'[i] + 'nna');
    await p.locator('.tickets li').nth(1).locator('.roles input').nth(2).check(); // B drives
    return p;
  };
  const SLUG = { rb: 'red-or-black', hd: 'house-dealer', ship: 'ship-captain-crew', ct: 'closing-time', td: 'truth-or-drink', wheel: 'wheel-of-vice', big: 'big-or-small', bau: 'bau-cua', bomb: 'number-bomb', inf: 'the-informant', rather: 'would-you-rather', boss: 'the-boss', ballot: 'secret-ballot', bottle: 'spin-the-bottle', dice: 'loaded-dice', para: 'paranoia', horse: 'horse-race', three: 'three-man', kings: 'kings-cup', mia: 'mia', liar: 'liars-dice', xi: 'xi-dach', pyr: 'pyramid', bus: 'ride-the-bus', wolf: 'werewolf', read: 'read-me', face: 'straight-face', job: 'secret-mission', scale: 'on-a-scale', two: 'two-letters', fate: 'finger-of-fate', loto: 'loto', ludo: 'ludo', mine: 'gold-mine', mutual: 'its-mutual', far: 'how-far', green: 'green-light', duo: 'just-us-two', blind: 'blindfold', spill: 'strip-or-spill' };
  // The address can have loaded long before a busy machine puts the first sheet up, and that sheet ignores taps for half a second. So see it before counting.
  const sheet = async (p, url) => { await p.goto(base + url); await p.locator('.stage').waitFor(); };
  /** Take seats, land on the catalogue, then open a game: seats already hold, so it starts at once. */
  const games = async (p, id) => {
    const vi = new URL(p.url()).pathname.startsWith('/vi'); await p.locator('.dock .btn').click(); await p.waitForURL('**/games/');
    await sheet(p, `${vi ? '/vi' : ''}/play/?game=${SLUG[id]}`);
  };
  const agree = async (p, n = 4) => { for (let i = 0; i < n; i++) { await slow(p); await slow(p); } await slow(p); };
  const at = async (p, path) => { try { await p.waitForURL('**' + path); return true; } catch { return false; } };
  // Whatever was thrown has to come down before the next move counts.
  const landed = async (p) => { if (await p.locator('.stage[data-air]').count()) { await p.locator('.stage[data-air]').waitFor({ state: 'detached' }).catch(() => {}); await p.waitForTimeout(70); } await p.locator('.opening').waitFor({ state: 'detached' }); };
  // The House Dealer’s 5 waits for a rule to be picked first.
  const main = async (p) => { await p.waitForTimeout(335); await landed(p); const go = p.locator('.actions .btn.main'); const rule = p.locator('.pick button').first(); if ((await rule.count()) && (await go.isDisabled())) await rule.click(); await go.click(); };
  // Private sheets ignore taps for half a second, so that a double tap can't show or answer the next one.
  const slow = async (p) => { await p.waitForTimeout(540); await landed(p); await p.locator('.actions .btn.main').click(); };
  // Stop the page's own clock. From here on it moves by runFor alone, however long the machine takes in between. Needs clock.install() before the game opens.
  // Right after the last person agrees there is nothing on the page for a moment, and stopping the clock then would keep it that way.
  const freeze = async (p) => { await p.locator('.stage').waitFor(); await p.locator('.opening').waitFor({ state: 'detached' }); await p.clock.pauseAt(await p.evaluate(() => Date.now() + 60000)); };
  // A new sheet settles over its first moments. Measure it once it lies still.
  const still = (p) => p.evaluate(async () => {
    // Two frames first: a sheet that has only just appeared has not begun to move yet.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await Promise.race([Promise.allSettled(document.getAnimations().map((a) => a.finished)), new Promise((r) => setTimeout(r, 1000))]);
  });
  const skip = async (p) => { await p.waitForTimeout(335); await landed(p); await p.locator('.actions .btn.plain').last().click(); };
  // The page prints in capitals, so read what was written rather than how it looks.
  const text = (p, s) => p.locator(s).first().evaluate((x) => x.textContent.replace(/\s+/g, ' ').trim());
  // "node scripts/check-behaviour.cjs 2/3" runs every third group, so parts can run side by side. "1/1 bottle" runs only the groups with that word in their name.
  const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number); let turn = 0;
  const only = process.argv[3];
  const guard = (n, f) => (turn++ % parts === part - 1 && (!only || n.includes(only)) ? f() : Promise.resolve()).catch((e) => bad.push(n + ' threw: ' + e.message.split('\n')[0]));

  // Checks that listen, or watch something while it moves, wait until the crowd is gone, then go one at a time. A busy machine drops the very frames they look at.
  const calm = []; const alone = (n, f) => guard(n, async () => { calm.push([n, f]); });

  // Today in Vietnam, where these visitors are: from 17:00 UTC it is already tomorrow there.
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' })); const born = (years, days = 0) => { const d = new Date(now.getFullYear() - years, now.getMonth(), now.getDate() + days); return [d.getDate(), d.getMonth() + 1, d.getFullYear()].map(String); };
  const street = async (o = {}, url = '/') => { const c = await fresh({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Ho_Chi_Minh', ...o }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); p.on('pageerror', broke); await p.goto(base + url); if (o.javaScriptEnabled !== false) await p.locator('#door .btn:enabled, #door[data-state=refused]').first().waitFor(); return p; };
  const say = async (p, [d, m, y], country) => { await p.locator('[name=d]').fill(d); await p.locator('[name=m]').selectOption(m); await p.locator('[name=y]').fill(y); if (country) await p.locator('[name=country]').selectOption(country); await p.locator('#door .btn').click(); };
  const inside = (p) => p.locator('#door').waitFor({ state: 'detached' }).then(async () => (await p.locator('#inside[inert]').count()) === 0, () => false);
  const refused = (p) => p.locator('#door[data-state=refused]').waitFor().then(() => true, () => false);

  await Promise.all([
    alone('sound', async () => {
      const p = await open(); await p.context().addInitScript(() => { window.heard = []; window.felt = []; const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (at = 0) { window.heard.push([this.buffer.duration, at - this.context.currentTime, this.context.state, this.buffer.duration > 60]); return go.call(this, at); }; navigator.vibrate = (x) => { window.felt.push(x); return true; }; });
      const heard = (band = false) => p.evaluate((band) => window.heard.filter((x) => x[3] === band), band); const till = (n, band = false) => p.waitForFunction(([n, band]) => window.heard.filter((x) => x[3] === band).length >= n, [n, band]).then(() => true, () => false);
      await games(p, 'wheel'); await agree(p); const ear = p.locator('.top .ear');
      check('sound: off until asked for, and silent until then', (await ear.getAttribute('aria-pressed')) === 'false' && (await p.evaluate(() => window.heard.length)) === 0 && (await p.evaluate(() => performance.getEntriesByType('resource').filter((x) => /mp3/.test(x.name)).length)) === 0);
      await ear.click(); const first = [await till(1), await ear.getAttribute('aria-pressed'), (await heard())[0]?.[2]]; check('sound: says so when it comes on', first.join() === 'true,true,running', first.join()); check('sound: the speaker brings the band along', (await till(1, true)) && (await p.evaluate(() => JSON.parse(localStorage.getItem('settings.v1')))).music === true);
      const n = (await heard()).length; await main(p); check('sound: the wheel clicks until it stops', (await till(n + 20)) && (await heard()).slice(n).at(-1)[1] > 3 && (await heard()).slice(n).at(-1)[1] < 3.6, JSON.stringify((await heard()).slice(-2)));
      await p.reload(); await p.locator('.stage').waitFor(); await p.waitForTimeout(500); await main(p); check('sound: still on after a reload, from the first tap', await till(1)); await p.locator('.top .ear').click(); const quiet = (await heard()).length; await p.waitForTimeout(300); await p.waitForFunction(() => document.querySelector('.actions .btn:enabled'), null, { timeout: 6000 }); await p.locator('.actions .btn').first().click(); await p.waitForTimeout(300); check('sound: off means off', (await heard()).length === quiet, `${quiet} ${(await heard()).length}`); await p.context().close();
    }),
    alone('music', async () => {
      const p = await open(); await p.context().addInitScript(() => { window.tunes = []; window.stops = []; const { start, stop } = AudioBufferSourceNode.prototype; const long = (x) => x.buffer.duration > 60; AudioBufferSourceNode.prototype.start = function (at = 0) { if (!long(this)) return start.call(this, at); window.tunes.push(this.buffer.duration); return start.call(this, 0, this.buffer.duration - 1); }; AudioBufferSourceNode.prototype.stop = function (at) { if (long(this)) window.stops.push(at - this.context.currentTime); return stop.call(this, at); }; });
      await games(p, 'ct'); await p.locator('.opening').waitFor({ state: 'detached' }); await p.locator('.top .chip').last().click(); const sw = (name) => p.locator('.sheet .settings label', { hasText: name }).locator('input');
      check('music: three switches at most, all off', (await p.locator('.sheet .settings input:checked').count()) === 0 && (await sw('Background music').count()) === 1 && (await sw('Sound effects').count()) === 1);
      await sw('Background music').check(); const plays = (n) => p.waitForFunction((n) => window.tunes.length >= n, n).then(() => true, () => false); check('music: a tune plays, and the effects stay off', (await plays(1)) && !(await sw('Sound effects').isChecked())); check('music: when it ends the other one follows', (await plays(2)) && (await p.evaluate(() => window.tunes[0] !== window.tunes[1])));
      await p.keyboard.press('Escape'); const ear = p.locator('.top .ear'); const set = (want) => p.waitForFunction((want) => { const s = JSON.parse(localStorage.getItem('settings.v1')); return [s.sound, s.music].join() === want; }, want, { timeout: 2000 }).then(() => true, () => false); await ear.click(); const hushed = await set('false,false'); await ear.click(); check('music: the speaker brings back only what was picked', hushed && (await set('false,true'))); await p.locator('.top .chip').last().click();
      await sw('Background music').uncheck(); const n = await p.evaluate(() => window.tunes.length); await p.waitForTimeout(3000); check('music: and stops when told to', (await p.evaluate(() => window.tunes.length)) === n); const got = await p.evaluate(() => performance.getEntriesByType('resource').filter((x) => /mp3/.test(x.name)).map((x) => /_astro\/([\w-]+)/.exec(x.name)[1])); check('music: only tunes for this kind of game are fetched', got.length > 0 && got.every((x) => /^quick-/.test(x)), got.join()); await p.context().close();
    }),
    alone('motion', async () => {
      const p = await open(); await games(p, 'rb'); await p.locator('.opening').waitFor(); await p.locator('.opening').click(); check('motion: a tap ends the opening', await count(p.locator('.opening'), 0));
      const paper = () => p.locator('.stage').getAttribute('data-paper'); const red = await paper(); await p.locator('.actions .btn.main').click(); await p.locator('.stage[data-air=card]').waitFor();
      check('motion: nothing gives the card away while it turns', (await paper()) === red && (await p.locator('.turned .title').evaluate((x) => getComputedStyle(x).opacity)) === '0' && (await text(p, '.stage [role=status], [role=status]')) === ''); await p.locator('.stage[data-down=card]').waitFor(); check('motion: then it is said aloud and in print', (await count(p.locator('.turned .title'), 1)) && /\w/.test(await text(p, '[role=status]')) && ['red', 'night'].includes(await paper()), await paper());
      await p.goto(base + '/play/?resume=1'); await p.locator('.stage .turned').waitFor(); check('motion: coming back does not throw it again', (await p.locator('.stage[data-air], .opening').count()) === 0); await p.context().close();
      const q = await open({ reducedMotion: 'reduce' }); await games(q, 'hd'); check('motion: none of it for people who ask for less', (await q.locator('.opening').count()) === 0); await q.waitForTimeout(335); await q.locator('.actions .btn.main').click(); check('motion: and no waiting either', (await count(q.locator('.face-up'), 1)) && (await q.locator('.stage[data-air]').count()) === 0); await q.context().close();
    }),
    alone('motion between pages', async () => {
      const go = async (o) => {
        const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); p.on('pageerror', broke);
        await p.addInitScript(() => addEventListener('pagereveal', (e) => { window.moved = ''; e.viewTransition?.ready.then(() => { window.moved = document.getAnimations().map((a) => a.effect.pseudoElement).join(); }, () => {}); }));
        await p.goto(base + '/games/'); await p.locator('.shelf .row').first().click(); await p.waitForURL('**/games/*/'); await p.waitForTimeout(700); return p;
      };
      const both = (p) => p.evaluate(() => /old\(poster\)/.test(window.moved) && /new\(poster\)/.test(window.moved));
      const p = await go(); check('motion: a tapped poster is carried to its rules', await both(p)); await p.goBack(); await p.waitForTimeout(700); check('motion: and back to the list', await both(p)); await p.context().close();
      const q = await go({ reducedMotion: 'reduce' }); check('motion: not for people who ask for less', (await q.evaluate(() => window.moved)) === ''); await q.context().close();
      const r = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage()); await r.goto(base + '/'); const lit = () => r.evaluate(() => document.documentElement.classList.contains('lit')); check('motion: the sign is switched on for somebody who comes in', await lit()); await r.goto(base + '/games/'); await r.locator('a[href="/"]').first().click(); await r.waitForURL(base + '/'); check('motion: and is still on when they come back to it', !(await lit())); await r.context().close();
    }),
    guard('door: every way in', async () => {
      const html = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html')); const open = html.filter((f) => { const h = fs.readFileSync(path.join(dist, f), 'utf8'); return !/id="door"/.test(h) || !/<div id="inside" inert>/.test(h); }).sort();
      check('door: closed on all 132 pages about games, open only for privacy and not found', html.length === 136 && open.join() === '404.html,privacy/index.html,vi/404.html,vi/privacy/index.html', html.length + ' ' + open.join());
      for (const u of ['/', '/games/?room=back-room', '/games/the-boss/', '/play/?game=the-boss&n=4', '/vi/play/?resume=1']) { const p = await street({}, u); const top = await p.evaluate(() => [[195, 20], [195, 420], [195, 800], [20, 300]].every(([x, y]) => document.elementFromPoint(x, y)?.closest('#door'))); check(`door: covers ${u}`, top && (await p.locator('#inside[inert]').count()) === 1); await p.context().close(); }
      const p = await street({ javaScriptEnabled: false }, '/play/?game=loaded-dice'); check('door: stays shut without JavaScript, and says why', (await p.locator('#door').isVisible()) && (await p.locator('#door .btn').isDisabled()) && (await p.locator('#door noscript').count()) === 1);
    }),
    guard('door: too young', async () => {
      const p = await street(); await say(p, born(18, 1)); check('door: one day short of 18 is refused', await refused(p)); await p.reload(); check('door: a reload does not help', await refused(p)); await p.goto(base + '/play/?game=the-boss'); check('door: nor does another page', await refused(p));
      const kept = await p.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }])); check('door: nothing about the date is kept', !new RegExp(born(18, 1)[2] + '|"d"|birth|country', 'i').test(kept) && /"door.v1":"refused"/.test(kept) && !/"open"/.test(kept), kept);
      const u = await street({ timezoneId: 'America/Chicago' }); check('door: guesses the country from the clock', (await u.locator('[name=country]').inputValue()) === 'US'); await say(u, born(20)); check('door: twenty is too young in the United States', await refused(u));
      const j = await street(); await say(j, born(19), 'JP'); check('door: nineteen is too young in Japan', await refused(j));
    }),
    guard('door: old enough', async () => {
      const p = await street({}, '/vi/games/bau-cua/'); check('door: starts from Vietnam', (await p.locator('[name=country]').inputValue()) === 'VN'); await say(p, ['31', '4', '1990']); check('door: a date that does not exist gets pointed at', /không có ngày này/.test(await text(p, '#door-problem')) && (await p.evaluate(() => document.activeElement.name)) === 'd');
      await say(p, born(18)); check('door: eighteen today is let in', await inside(p)); check('door: lands on the page that was asked for', /Bầu cua/.test(await text(p, 'h1')) && (await p.evaluate(() => document.activeElement.tagName)) === 'H1');
      const kept = await p.evaluate(() => localStorage.getItem('door.v1') + '|' + sessionStorage.length); check('door: remembers one word', kept === 'open|0', kept);
      await p.goto(base + '/vi/play/?game=bau-cua'); check('door: does not ask again', (await p.locator('#door').isHidden()) && (await p.locator('.tickets').waitFor().then(() => true, () => false)));
    }),
    guard('door: keyboard and language', async () => {
      const p = await street({ reducedMotion: 'reduce' }, '/games/?n=4'); await p.locator('.tongue').click(); check('door: the language switch keeps the page and its filters', (await at(p, '/vi/games/?n=4')) && /sinh ngày nào/.test(await text(p, '#door-title')));
      await p.locator('#door .btn:enabled').waitFor(); await p.locator('[name=d]').focus(); await p.keyboard.type('5'); await p.keyboard.press('Tab'); await p.keyboard.type('5'); await p.keyboard.press('Tab'); await p.keyboard.type('1990'); await p.keyboard.press('Enter'); check('door: opens from the keyboard alone', await inside(p)); check('door: and the filters are still there', await count(p.locator('.active button'), 1));
      const q = await street(); let out = 0; for (let i = 0; i < 14; i++) { await q.keyboard.press('Tab'); if (await q.evaluate(() => !!document.activeElement?.closest('#inside'))) out++; } check('door: tabbing never reaches the page behind', out === 0, out);
    }),
    guard('offline', async () => {
      const p = await open(); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
      await p.context().setOffline(true); await p.reload();
      check('offline: reload works', (await loaded(p.locator('.tickets li'), 4)));
      check('offline: names kept', (await p.locator('.tickets input[type=text]').first().inputValue()) === 'Anna');
      await games(p, 'hd'); for (let i = 0; i < 6; i++) await main(p);
      check('offline: dealer plays on', (await text(p, '.bill')).length > 5);
      await p.goto(base + '/'); await p.locator('.left-running .btn').waitFor(); check('offline: home offers the round left running', true);
      await p.locator('.left-running .btn').click(); await p.locator('.stage').waitFor(); check('offline: resumed', (await count(p.locator('.bill'), 1)));
      await p.goto(base + '/games/bau-cua/'); check('offline: game pages open', /Bau Cua/.test(await text(p, 'h1')));
    }),
    guard('language', async () => {
      const p = await open(); await p.getByRole('radio', { name: 'Tiếng Việt' }).check();
      check('language: address follows', await p.waitForFunction(() => location.pathname === '/vi/play/' && document.documentElement.lang === 'vi', null, { timeout: 2000 }).then(() => true, () => false), p.url());
      check('language: Vietnamese shown', (await text(p, 'h1')).includes('Điểm danh'));
      await p.goto(base + '/'); check('language: / goes back to Vietnamese', await at(p, '/vi/'));
      await p.locator('[data-lang-switch]').click(); check('language: switching to English sticks', (await at(p, '/')) && /Drinking games/.test(await text(p, 'h1')));
    }),
    guard('exit+undo', async () => {
      const p = await open(); await games(p, 'hd');
      const x = p.locator('.exit'); await x.click(); check('exit: a tap only hints', (await x.textContent()) === 'Hold to leave' && (await count(p.locator('.stage'), 1)));
      await main(p); const drawn = await text(p, '.title'); await p.locator('.top .chip').nth(1).click();
      check('undo: back to the face-down card', (await count(p.locator('.deck'), 1)));
      await main(p); check('undo: the same card comes back', (await text(p, '.title')) === drawn, drawn);
      if (await p.locator('.pick button').count()) await p.locator('.pick button').first().click();
      const m = await p.locator('.actions .btn.main').boundingBox(); await p.waitForTimeout(400);
      await p.mouse.dblclick(m.x + 20, m.y + 20); await p.waitForTimeout(50); check('double tap moves one step only', (await count(p.locator('.deck'), 1)));
      const e = await x.boundingBox(); await p.mouse.move(e.x + 20, e.y + 20); await p.mouse.down(); await p.waitForTimeout(950); await p.mouse.up();
      check('exit: holding leaves for the catalogue', await at(p, '/games/'));
    }),
    guard('red/black', async () => {
      const p = await open(); await games(p, 'rb'); let soft = 0, sip = 0, water = 0;
      for (let r = 0; r < 24; r++) {
        if ((await text(p, '.title, .prompt')) === 'Water round') { water++; await main(p); continue; }
        const n = await p.locator('.calls li').count(); for (let i = 0; i < n; i++) await p.locator('.calls li').nth(i).locator('.call').nth(i % 2).click();
        await main(p);
        for (const li of await p.locator('.pays li').allTextContents()) { if (li.startsWith('Bnna')) soft += /alcohol-free \(driving\)/.test(li) ? 1 : 100; else sip++; }
        await main(p);
      }
      check('red/black: the driver only ever gets alcohol-free', soft > 0 && soft < 100, soft); check('red/black: others get a sip', sip > 0); check('red/black: a water round appears', water > 0, water);
    }),
    guard('closing', async () => {
      const p = await open(); await p.clock.install(); await games(p, 'ct');
      const tick = (ms) => p.clock.runFor(ms); const mainC = async () => { await tick(400); await p.locator('.actions .btn.main').click(); };
      await mainC(); await mainC(); await tick(400); await p.locator('.actions .btn.plain').click();
      await p.locator('.top .chip').last().click(); await tick(120000); check('closing: clock stops while the menu is open', (await count(p.locator('.sheet[open]'), 1)));
      await p.locator('.sheet header:not(.share-sheet header) .chip').click(); check('closing: still live after the menu', (await text(p, '.actions')).includes('Said it'));
      await tick(46000); check('closing: goes dark, then names the holder', (await text(p, '.title')) === 'Closing time' && (await count(p.locator('.pays li'), 1)));
      check('closing: undo is off once the clock has run out', await p.locator('.top .chip').nth(1).isDisabled());
    }),
    guard('consent slot', async () => {
      const p = await open(); await games(p, 'td'); const moves = () => p.locator('.gate .shutter').evaluate((x) => getComputedStyle(x).animationName);
      check('consent: the slot slides open for the first person', (await moves()) === 'unbolt'); await slow(p); await slow(p);
      check('consent: and stands open for the next', (await count(p.locator('.gate[data-still]'), 1)) && (await moves()) === 'none');
      await sheet(p, '/play/?game=the-boss'); check('consent: in another game too', (await moves()) === 'none');
    }),
    guard('consent no', async () => {
      const p = await open(); await games(p, 'td');
      for (let i = 0; i < 4; i++) { await slow(p); if (i === 1) { await p.waitForTimeout(200); await skip(p); } else await slow(p); }
      const c = await text(p, '.bill'); check('consent: one "not tonight" shuts the room, no name shown', c.includes('stays shut') && !/nna/.test(c), c);
      await slow(p); check('consent: back to the catalogue', await at(p, '/games/'));
    }),
    guard('truth', async () => {
      const p = await open(); await games(p, 'td'); await agree(p);
      await count(p.locator('.three .btn'), 3); const btn = await p.locator('.three .btn').evaluateAll((l) => l.map((x) => [x.textContent, Math.round(x.getBoundingClientRect().height), Math.round(x.getBoundingClientRect().width)]));
      check('truth: three equal ways out', btn.length === 3 && new Set(btn.map((x) => x[1] + 'x' + x[2])).size === 1, JSON.stringify(btn));
      await main(p); check('truth: driver is offered alcohol-free', (await text(p, '.three')).includes('Alcohol-free sip'));
      const seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(await text(p, '.prompt')); await skip(p); } check('truth: no repeats', seen.size === 12, seen.size);
      const store = await p.evaluate(() => JSON.stringify(localStorage)); check('truth: nothing kept on the phone', !/truth-or-drink|"tr\d\d"|round/.test(store), store.slice(0, 200));
      await p.locator('.top .chip').last().click(); await p.locator('.row .chip').nth(2).click(); await p.locator('.row .chip').nth(2).click(); await p.locator('.sheet header:not(.share-sheet header) .chip').click();
      check('truth: someone already agreed may step out and back', (await count(p.locator('.three'), 1)));
    }),
    guard('wheel', async () => {
      // A turning wheel takes 3.2 s of the page's time. The prompt has to be there after 0.4 s of it, and a slow machine can't stretch that.
      const p = await open({ reducedMotion: 'reduce' }); await p.clock.install(); await games(p, 'wheel'); await agree(p); await freeze(p); const tap = async () => { await p.locator('.actions .btn.main').click(); await p.clock.runFor(400); };
      for (let i = 0; i < 10; i++) { await tap(); if (!(await count(p.locator('.bill:not(.wheel)'), 1))) return check('wheel: reduced motion goes straight to the prompt', false, `spin ${i + 1}`); await tap(); if (/Water round/.test(await text(p, '.play'))) await tap(); }
      check('wheel: ten spins, reduced motion goes straight to the prompt', true);
    }),
    guard('ship', async () => {
      const p = await open({}, '/play/'); await games(p, 'ship'); let rounds = 0;
      for (let i = 0; i < 60 && rounds < 2; i++) { if (await p.locator('.scores').count()) { rounds++; check('ship: four scores', (await count(p.locator('.scores li'), 4))); } await main(p); }
      check('ship: two full rounds', rounds === 2, rounds);
    }),
    guard('full deck', async () => {
      const p = await open({}, '/vi/play/'); await games(p, 'hd'); let n = 0;
      while (n++ < 130 && !/^Hết ván/.test(await text(p, '.bill .title'))) { if (await p.locator('.pick button').count()) check('dealer: a new rule has to be picked before going on', await p.locator('.actions .btn.main').isDisabled()); await main(p); }
      check('dealer: fourth King ends the deck', n < 130, n); await main(p); check('dealer: new deck starts', (await count(p.locator('.deck'), 1)));
    }),
    guard('informant', async () => {
      const p = await open(); await games(p, 'inf'); let knew = 0, spy = 0;
      for (let i = 0; i < 4; i++) {
        const shut = await p.locator('.stage').textContent(); await slow(p); const mine = await text(p, '.bill'); /informant/i.test(mine) ? spy++ : knew++;
        const word = /informant/i.test(mine) ? mine : mine.match(/The word is(.*?)One person/)?.[1] ?? mine; check(`informant: card ${i + 1} stays hidden until its owner taps`, /Only you/.test(shut) && !shut.includes(word)); await slow(p);
      }
      check('informant: exactly one person lacks the word', spy === 1 && knew === 3, `${spy}/${knew}`);
      check('informant: undo cannot show a card again', await p.locator('.top .chip').nth(1).isDisabled());
      await p.waitForTimeout(540); check('informant: nobody can be accused before a name is picked', await p.locator('.actions .btn.main').isDisabled()); await p.locator('.chips button').first().click(); check('informant: a tap on a name only picks it', (await count(p.locator('.chips [aria-pressed=true]'), 1))); await main(p); check('informant: accusing moves on', await count(p.locator('.chips'), 0));
    }),
    guard('bau cua', async () => {
      const p = await open(); await games(p, 'bau'); let wrong = 0;
      for (let r = 0; r < 8; r++) {
        if (/Water round/.test(await text(p, '.play'))) await main(p);
        const bowl = await text(p, '.who b'); const bet = {}; for (let i = 0; i < 3; i++) { const who = (await text(p, '.prompt')).split(',')[0]; const b = p.locator('.board button').nth((r + i) % 6); bet[who] = (await b.locator('span').textContent()); await p.waitForTimeout(335); await b.click(); }
        await main(p); const dice = (await text(p, '.title')).split(', '); const pay = (await p.locator('.pays strong').allTextContents()).sort().join(); const want = Object.keys(bet).filter((w) => !dice.includes(bet[w])).sort().join() || bowl; if (pay !== want) wrong++; await main(p);
      }
      check('bau cua: eight rounds, the misses pay, or the bowl when everyone hits', wrong === 0, wrong);
    }),
    guard('big or small', async () => {
      const p = await open(); await games(p, 'big'); let wrong = 0;
      for (let r = 0; r < 8; r++) {
        if (/Water round/.test(await text(p, '.play'))) await main(p);
        for (let i = 0; i < 3; i++) await p.locator('.calls li').nth(i).locator('.call').nth(0).click(); await main(p);
        const dice = (await p.locator('.die').evaluateAll((d) => d.map((x) => Number(x.getAttribute('aria-label'))))), sum = dice.reduce((a, b) => a + b, 0), triple = new Set(dice).size === 1; const n = await p.locator('.pays li').count(); if (n !== (triple ? 4 : sum <= 10 ? 0 : 3)) wrong++; await main(p);
      }
      check('big or small: eight rounds match the dice', wrong === 0, wrong);
    }),
    guard('full table', async () => {
      const names = ['Nguyễn Hoàng Bảo Quyên', 'Đặng Ngọc Phương Uyển', 'Phạm Thị Tường Vy', 'Trương Quốc Ổn', 'Lê Ưng Ấu', 'Huỳnh Mẫn Nghi', 'Vũ Đức Thắng', 'Bùi Khánh Ly'];
      const seats = names.map((name, i) => ({ id: 'p' + i, name, role: i === 1 ? 'driver' : i === 2 ? 'dry' : 'drinks' })); const ids = seats.map((x) => x.id);
      const all = (l, v) => Object.fromEntries(l.map((x) => [x, v])); const card = { suit: 'heart', rank: 10 };
      const rounds = {
        'red or black, calling': { id: 'red-or-black', phase: 'call', deck: [card], calls: {}, payers: [] }, 'red or black, six pay': { id: 'red-or-black', phase: 'result', deck: [card], card, calls: all(ids.slice(1), 'black'), payers: ids.slice(1, 7) },
        'big or small, calling': { id: 'big-or-small', phase: 'call', used: [], calls: {}, payers: [] }, 'big or small, seven pay': { id: 'big-or-small', phase: 'result', used: [], dice: [6, 5, 4], outcome: 'b', calls: all(ids.slice(1), 'a'), payers: ids.slice(1) },
        'would you rather, longest question': { id: 'would-you-rather', phase: 'call', used: [], promptId: 'wr05', calls: {}, payers: [] }, 'would you rather, three pay': { id: 'would-you-rather', phase: 'result', used: [], promptId: 'wr05', calls: {}, outcome: 'a', payers: ids.slice(0, 3) },
        'horse race, everyone has a horse': { id: 'horse-race', phase: 'race', bets: Object.fromEntries(ids.map((x, i) => [x, ['spade', 'heart', 'diamond', 'club'][i % 4]])), track: [], deck: [card], card, at: { spade: 7, heart: 3, diamond: 0, club: 5 }, running: false, givers: [], payers: [] },
        'three man, two pay': { id: 'three-man', phase: 'result', man: 'p3', dice: [3, 4], hits: 1, moves: 0, why: [{ id: 'p3', for: 'three' }, { id: 'p1', for: 'seven' }], payers: ['p3', 'p1'] },
        'liar’s dice, eight cups up': { id: 'liars-dice', phase: 'open', hands: all(ids, [1, 2, 4, 4, 6]), bid: { n: 9, face: 4 }, by: 'p1', payers: ['p1'] }, 'mia, somebody has to answer': { id: 'mia', phase: 'face', score: 43, said: 54, by: 'p1', payers: [] },
        'xi dach, eight hands down': { id: 'xi-dach', phase: 'result', dealer: 'p0', deck: [], out: [], hands: all(ids, [card, card, { suit: 'club', rank: 5 }]), payers: ['p1', 'p2', 'p0'] }, 'pyramid, who has it': { id: 'pyramid', phase: 'up', tower: Array(15).fill(card), at: 6, hands: all(ids, [card]), seen: ids, claimed: [], payers: [] },
        'ride the bus, pyramid and hands': { id: 'ride-the-bus', phase: 'tower', q: 3, deck: [], hands: all(ids, [card]), tower: Array(15).fill(card), at: 6, givers: [], run: [], misses: 0, payers: [] },
        'kings cup, longest card with names': { id: 'kings-cup', phase: 'card', card: { suit: 'club', rank: 8 }, deck: [card], kings: 2, payers: [] }, 'kings cup, every rule in force': { id: 'kings-cup', phase: 'back', deck: [card], kings: 2, thumb: 'p0', rule: 'p1', asker: 'p2', pair: ['p0', 'p3'], payers: [] },
      };
      for (const [n, game] of Object.entries(rounds)) {
        const c = await b.newContext({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' }); const p = await c.newPage(); p.setDefaultTimeout(WAIT);
        await p.addInitScript(([t, r]) => { localStorage.setItem('table.v1', t); localStorage.setItem('round.v1', r); localStorage.setItem('seated.v1', String(Date.now())); }, [JSON.stringify(seats), JSON.stringify({ game: { seed: 1, turn: 'p0', ...game }, ledger: [], waterAt: Date.now(), water: false })]);
        await sheet(p, '/vi/play/?resume=1'); await p.evaluate(() => document.fonts.ready); await still(p);
        const m = await p.evaluate(() => { const s = document.querySelector('.play'); const box = (q) => [...document.querySelectorAll(q)].map((x) => x.getBoundingClientRect()); return { over: s.scrollHeight - s.clientHeight, small: box('.stage button').filter((r) => r.height < 48 || r.width < 48).length, low: box('.actions .btn').filter((r) => r.height < 58 || r.height > 60).length }; });
        check(`full table: eight long names on a small phone, no scrolling: ${n}`, m.over <= 0 && !m.small && !m.low, JSON.stringify(m)); await c.close();
      }
    }),
    guard('horse race', async () => {
      // The clock stands still between steps, or a slow machine turns a card of its own.
      const p = await open(); await p.clock.install(); await games(p, 'horse'); await freeze(p); const tap = async (l) => { await p.clock.runFor(400); await l.click(); };
      for (let i = 0; i < 4; i++) await tap(p.locator('.board button').nth(i)); check('horse race: every horse has its backer', await count(p.locator('.board small i'), 4)); await tap(p.locator('.actions .btn.main'));
      await p.clock.runFor(3100); const place = () => p.locator('.lanes').getAttribute('aria-label'); const three = await place(); check('horse race: a card turns by itself every second', three.match(/\d(?=\/)/g).reduce((a, b) => a + Number(b), 0) === 3, three);
      check('horse race: undo cannot take a card back', await p.locator('.top .chip').nth(1).isDisabled()); await p.clock.runFor(920); await p.getByRole('button', { name: 'Pause' }).click(); const four = await place(); await p.clock.runFor(5000); check('horse race: stops when told to, even right after a card', (await place()) === four && four !== three, four);
      // Turning a card by hand is the same move as the clock's, but a finger can tap twice.
      const cards = async () => (await place()).match(/\d(?=\/)/g).reduce((a, b) => a + Number(b), 0); const flip = p.locator('.actions .btn.main'); const before = await cards(); await tap(flip); await p.clock.runFor(150); await flip.click(); await p.clock.runFor(100); const once = await cards(); await tap(flip); await p.clock.runFor(100); check('horse race: a double tap turns one card, a later tap the next', once === before + 1 && (await cards()) === before + 2, `${before} ${once} ${await cards()}`);
      await tap(p.getByRole('button', { name: 'Go on' })); await p.clock.runFor(1100); await p.locator('.top .chip').last().click(); const held = await place(); await p.clock.runFor(5000); check('horse race: and while the menu is open', (await place()) === held); await p.locator('.sheet header:not(.share-sheet header) .chip').click();
      await p.clock.runFor(45000); check('horse race: somebody wins', /win$/.test(await text(p, '.title')) && /8\/8/.test(await place()), await text(p, '.title')); await tap(p.locator('.actions .btn.main')); const giver = await text(p, '.who b'); check('horse race: the backer gives to anyone but themselves', (await count(p.locator('.chips button'), 3)) && !(await text(p, '.chips')).includes(giver));
    }),
    guard('three man', async () => {
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'three'); let n = 0, wrong = 0, rolls = 0;
      while (n++ < 400 && !/That’s the game/.test(await text(p, '.play'))) {
        const bill = await text(p, '.play'); const dice = await p.locator('.die').evaluateAll((d) => d.map((x) => Number(x.getAttribute('aria-label'))).filter(Boolean));
        if (/rolls/.test(bill) && dice.length === 2 && /has the hat/.test(bill)) { rolls++; const [a, b] = dice; const owed = a === 3 || b === 3 || a + b === 3 || a + b === 7 || a + b === 11; if ((await p.locator('.pays li').count() > 0) !== owed) wrong++; }
        if (await p.locator('.chips button').count()) { await p.waitForTimeout(335); await p.locator('.chips button').first().click(); } else await main(p);
      }
      check('three man: pays on 3, 7 and 11 and on nothing else', rolls > 3 && wrong === 0, `${rolls} ${wrong}`); check('three man: over once three people have worn the hat', n < 400, n);
    }),
    guard('kings cup', async () => {
      const p = await open({ viewport: { width: 360, height: 740 } }, '/vi/play/'); await games(p, 'kings'); let n = 0, kings = 0, mute = 0;
      while (n++ < 60 && !/Đủ bốn lá Già/.test(await text(p, '.play'))) { if (/Nghỉ uống nước/i.test(await text(p, '.play'))) await main(p); await main(p); if (/rút lá K$/.test(await text(p, '.title'))) kings++; if ((await text(p, '.prompt')).length < 6) mute++; await main(p); }
      check('kings cup: every card says what to do, and the fourth King ends it', kings === 4 && !mute, `${n} ${kings} ${mute}`); await main(p); check('kings cup: a new deck starts', await count(p.locator('.circle'), 1));
    }),
    guard('mia', async () => {
      const p = await open(); await games(p, 'mia'); let wrong = 0, leaks = 0, back = 0;
      const value = async () => (await p.locator('.under .die').evaluateAll((d) => d.map((x) => x.getAttribute('aria-label')).join('')));
      for (let r = 0; r < 4; r++) {
        if (/Water round/.test(await text(p, '.play'))) await main(p);
        if (!(await count(p.locator('.die'), 0))) leaks++; await slow(p); await p.waitForTimeout(540); await p.locator('.ladder button').nth(r).click(); await slow(p);
        if (!(await count(p.locator('.die'), 0))) leaks++; await p.waitForTimeout(540); await p.getByRole('button', { name: 'Believe it' }).click(); await slow(p); const real = await value(); const first = r % 2 ? 0 : (await p.locator('.ladder button').count()) - 1;
        const said = await p.locator('.ladder button').nth(first).textContent(); const by = await text(p, '.who b'); await p.waitForTimeout(540); await p.locator('.ladder button').nth(first).click(); await slow(p); const doubter = await text(p, '.who b'); if ((await text(p, '.play')).includes(real) && real !== said) leaks++;
        await p.waitForTimeout(540); await p.getByRole('button', { name: 'Lift the cup' }).click(); const ladder = '31 32 41 42 43 51 52 53 54 61 62 63 64 65 11 22 33 44 55 66 21'.split(' '); const want = ladder.indexOf(real) >= ladder.indexOf(said) ? doubter : by; if ((await p.locator('.pays strong').allTextContents()).join() !== want || !(await text(p, '.title')).includes(real)) wrong++; if (await p.locator('.top .chip').nth(1).isEnabled()) back++; await slow(p);
      }
      check('mia: whoever was wrong pays, four times over', wrong === 0, wrong); check('mia: the dice show to their owner only, until the cup is up', leaks === 0, leaks); check('mia: undo cannot take back a look under the cup', back === 0, back);
    }),
    guard('liar’s dice', async () => {
      const p = await open(); await games(p, 'liar'); const own = [];
      for (let i = 0; i < 4; i++) { if (await p.locator('.die').count()) own.push('leak'); await slow(p); own.push(...(await p.locator('.five .die').evaluateAll((d) => d.map((x) => Number(x.getAttribute('aria-label')))))); if (!i) check('liar’s dice: nothing to call on the first bid', (await p.locator('.actions .btn').count()) === 2 && (await p.locator('.actions .btn.main').isDisabled())); await p.waitForTimeout(540); await p.locator('.faces button').nth(i + 1).click(); await slow(p); }
      await slow(p); await p.waitForTimeout(540); await p.getByRole('button', { name: 'Call it' }).click(); const said = (await text(p, '.play .line')).match(/said (\d+) (\w+)/); const face = { two: 2, three: 3, four: 4, five: 5, six: 6 }[said[2].replace(/(e?s)$/, (m) => (said[2] === 'fives' || said[2] === 'threes' ? 'e' : ''))]; const n = own.filter((v) => v === face || v === 1).length;
      check('liar’s dice: the count on the table is right, ones included', own.length === 20 && (await text(p, '.title')).includes(` ${n} `), `${own.join()} ${said[0]} ${await text(p, '.title')}`); check('liar’s dice: enough dice and the caller pays', new RegExp(n >= Number(said[1]) ? 'there are enough' : 'aren’t enough').test(await text(p, '.play .line')) && (await count(p.locator('.pays li'), 1)));
    }),
    guard('xi dach', async () => {
      const p = await open(); await games(p, 'xi'); let low = 0, leaks = 0, played = 0; const wrong = [];
      const value = (r) => (r === 'A' ? 1 : /[JQK]/.test(r) ? 10 : Number(r)); const btn = (n) => p.locator('.actions').getByRole('button', { name: n, exact: true });
      for (let r = 0; r < 4; r++) {
        if (/Water round/.test(await text(p, '.play'))) await main(p);
        for (let i = 0; i < 30 && !(await p.locator('.showdown').count()); i++) {
          if (!(await count(p.locator('.face-up'), 0))) leaks++; await slow(p); await p.waitForTimeout(540);
          while (await btn('Draw').count()) { if (await btn('Stand').isEnabled()) break; const least = (await p.locator('.face-up text').allTextContents()).reduce((a, x) => a + value(x), 0); if (least >= 16) low++; await p.waitForTimeout(335); await btn('Draw').click(); }
          await p.waitForTimeout(335); await ((await btn('Stand').count()) ? btn('Stand') : p.locator('.actions .btn.main')).click(); await p.waitForTimeout(60);
        }
        // A hand whose name has changed on the page counts as nothing here, and five small cards turn up in one run out of twenty. So a failure says which hands it saw.
        const rows = await p.locator('.showdown li').evaluateAll((l) => l.map((x) => ({ n: x.querySelector('.n').textContent, low: 'low' in x.dataset }))); const score = (n) => (/^Bust/.test(n) ? 0 : n === 'Two aces' ? 99 : n === 'Xi dach' ? 98 : n === 'Ngu linh' ? 97 : Number(n)); const [bank, ...rest] = rows.map((x) => ({ ...x, v: score(x.n) }));
        if (rest.some((x) => x.low !== x.v < bank.v) || bank.low !== rest.some((x) => x.v > bank.v)) wrong.push(rows.map((x) => x.n + (x.low ? ' pays' : '')).join(' / ')); played++; await slow(p);
      }
      check('xi dach: four rounds, each compared with the dealer, who pays once', played === 4 && !wrong.length, wrong.join(' | ')); check('xi dach: 16 or more may stand', low === 0, low); check('xi dach: cards stay covered between players', leaks === 0, leaks);
    }),
    guard('pyramid', async () => {
      const p = await open(); await games(p, 'pyr'); const hands = {};
      for (let i = 0; i < 4; i++) { const shut = await p.locator('.face-up').count(); await slow(p); const who = await text(p, '.who b'); hands[who] = await p.locator('.face-up text').allTextContents(); if (shut) hands[who] = []; await slow(p); }
      check('pyramid: four cards each, seen once and in private', Object.values(hands).every((h) => h.length === 4) && (await p.locator('.top .chip').nth(1).isDisabled())); let wrong = 0, proofs = 0;
      for (let at = 0; at < 15; at++) {
        if (/Water round/.test(await text(p, '.play'))) await main(p); const rank = await p.locator('.tower [data-up=now]').textContent();
        if (at < 6) { await p.waitForTimeout(540); const who = await text(p, '.chips button'); await p.locator('.chips button').first().click(); await p.waitForTimeout(540); const to = await text(p, '.chips button'); await p.locator('.chips button').first().click(); await p.waitForTimeout(540); await p.getByRole('button', { name: 'Call it' }).click(); const i = hands[who].indexOf(rank); if (i >= 0) { hands[who].splice(i, 1); proofs++; } if ((await text(p, '.pays strong')) !== (i >= 0 ? to : who)) wrong++; await slow(p); await p.locator('.tower').waitFor(); }
        await slow(p);
      }
      check('pyramid: a call goes by the cards that were dealt', wrong === 0, `${wrong} of 6, ${proofs} proven`); check('pyramid: over at the top card', /top of the pyramid/.test(await text(p, '.title')));
    }),
    guard('ride the bus', async () => {
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'bus'); let asked = 0, wrong = 0, laid = 0, n = 0; const high = (r) => (r === 'A' ? 14 : ({ J: 11, Q: 12, K: 13 })[r] ?? Number(r)); const btn = (x) => p.locator('.actions').getByRole('button', { name: x, exact: true });
      const seenAt = () => p.locator('.hand .face-up text').allTextContents(); let before = [], q = '';
      while (n++ < 220 && !(await btn('Play again').count())) {
        const title = await text(p, '.title');
        if (/Water round/.test(title)) await main(p);
        else if (/\?$/.test(title) ) { q = title; before = await seenAt(); asked++; await p.waitForTimeout(335); await (/suit/.test(q) ? p.locator('.board button').first() : btn(/Red/.test(q) ? 'Red' : /Higher/.test(q) ? 'Higher' : 'Between')).click(); await p.locator('.turned').waitFor(); if (/Higher|between/.test(q)) { const v = high(await p.locator('.turned .face-up text').textContent()); const [a, b] = before.map(high); const right = /Higher/.test(q) ? v > a : v > Math.min(a, b) && v < Math.max(a, b); if (right !== (await text(p, '.title') === 'Right')) wrong++; } }
        else { if (/ too$/.test(title)) laid++; await main(p); }
      }
      check('ride the bus: the phone marks higher and in between correctly', wrong === 0 && asked >= 17, `${wrong} of ${asked}`); check('ride the bus: goes through the pyramid to the last stop', n < 220, `${n} ${laid}`);
    }),
    guard('werewolf', async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); p.on('pageerror', broke); await p.goto(base + '/play/?game=werewolf&n=9'); check('werewolf: nine chairs', await loaded(p.locator('.tickets li'), 9)); for (let i = 0; i < 9; i++) await p.locator('.tickets input[type=text]').nth(i).fill('ABCDEFGHI'[i] + 'nna');
      await p.locator('.dock .btn').click(); await p.locator('.stage').waitFor(); check('werewolf: nobody is dealt in before there is a narrator', await p.locator('.actions .btn.main').isDisabled()); await p.waitForTimeout(540); await p.locator('.chips button').first().click(); check('werewolf: says what is in the pack', /1 wolf, seer, 6 villagers/.test(await text(p, '.play'))); await main(p);
      const role = {}; for (let i = 0; i < 8; i++) { await slow(p); role[await text(p, '.who b')] = await text(p, '.title'); await slow(p); } const wolf = Object.keys(role).find((x) => role[x] === 'Wolf'); const folk = Object.keys(role).filter((x) => role[x] === 'Villager'); check('werewolf: one wolf, one seer, six villagers, and none for the narrator', folk.length === 6 && !!wolf && !role.Anna && Object.values(role).includes('Seer'));
      check('werewolf: the night stays covered until every eye is shut', !(await text(p, '.play')).includes(wolf) && /eyes shut/i.test(await text(p, '.play'))); await slow(p); { const night = await text(p, '.play'); check('werewolf: the narrator reads one line aloud and is told who it is, apart from it', /Read aloud:/.test(night) && !(await text(p, '.play .title')).includes(wolf) && night.includes(`Only you should know: ${wolf}.`), night); } await p.waitForTimeout(540); await p.getByRole('button', { name: folk[0] }).click(); await slow(p); await p.waitForTimeout(540); await p.getByRole('button', { name: wolf }).click(); check('werewolf: the seer’s answer shows on the name', /a wolf/.test(await p.locator('.chips [aria-pressed=true]').textContent())); await slow(p);
      check('werewolf: morning names who is out, and nothing leads back into the night', (await text(p, '.title')).includes(folk[0]) && (await p.locator('.top .chip').nth(1).isDisabled())); await slow(p); await p.waitForTimeout(540); await p.getByRole('button', { name: wolf }).click(); await slow(p); await slow(p); check('werewolf: the last wolf gone, the village wins', (await text(p, '.title')) === 'The village wins'); await c.close();
    }),
    guard('number bomb', async () => {
      const p = await open(); await games(p, 'bomb'); let n = 0; while (n++ < 40 && !(await p.locator('.pays').count())) await main(p);
      check('number bomb: the range closes in until somebody hits it', n <= 40, n);
    }),
    guard('would you rather', async () => {
      const p = await open(); await games(p, 'rather'); for (let i = 0; i < 4; i++) await p.locator('.calls li').nth(i).locator('.call').nth(i === 1 ? 1 : 0).click(); await main(p);
      const li = await p.locator('.pays li').allTextContents(); check('would you rather: the one alone pays, alcohol-free if driving', li.length === 1 && /Bnna/.test(li[0]) && /alcohol-free/.test(li[0]), li.join());
    }),
    guard('pages', async () => {
      const slugs = fs.readdirSync(path.join(dist, 'games')).filter((x) => !x.includes('.')); check('pages: 55 games', slugs.length === 55, slugs.length); const thin = [];
      for (const l of ['', 'vi/']) for (const g of slugs) { const h = fs.readFileSync(path.join(dist, l, 'games', g, 'index.html'), 'utf8'); const steps = (h.match(/<ol class="steps">(.*?)<\/ol>/s)?.[1].match(/<li>/g) || []).length; if (steps !== 3 || !/<h1[ >]/.test(h) || !/rel="noreferrer"/.test(h) || !/<meta name="description" content="[^"]{40,}/.test(h)) thin.push(l + g); }
      check('pages: every game has its rules, sources and description in plain HTML, in both languages', !thin.length, thin.join());
      const list = fs.readFileSync(path.join(dist, 'games/index.html'), 'utf8'); check('pages: the catalogue lists all of them before any script runs', slugs.every((g) => list.includes(`/games/${g}/`)));
    }),
    guard('headings', async () => {
      const p = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html') && !/play/.test(f)); const wrong = p.filter((f) => (fs.readFileSync(path.join(dist, f), 'utf8').match(/<h1/g) || []).length !== 1);
      check('pages: exactly one main heading each, and it is the page’s own', !wrong.length, wrong.slice(0, 4).join());
    }),
    guard('search engines', async () => {
      const read = (f) => fs.readFileSync(path.join(dist, f), 'utf8'); const site = read('robots.txt').match(/Sitemap: (https:\/\/[^/]+)/)?.[1]; const pages = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html')); const at = (f) => '/' + f.split(path.sep).join('/').replace(/index\.html$/, '');
      if (!site) { check('search: without an address every page asks to be left out', pages.every((f) => /<meta name="robots" content="noindex"/.test(read(f)))); return; }
      const wrong = []; const seen = new Map(); const hidden = [];
      for (const f of pages) {
        const h = read(f); const u = at(f); if (/content="noindex"/.test(h)) { hidden.push(u); continue; }
        const lang = u.startsWith('/vi/') ? 'vi' : 'en'; const other = lang === 'vi' ? u.replace(/^\/vi/, '') : '/vi' + u; const alt = (l) => h.match(new RegExp(`hreflang="${l}" href="([^"]+)"`))?.[1];
        const title = h.match(/<title>(.*?)<\/title>/)[1]; const pic = h.match(/og:image" content="([^"]+)"/)?.[1];
        if (h.match(/rel="canonical" href="([^"]+)"/)?.[1] !== site + u) wrong.push('canonical ' + u);
        if (alt(lang) !== site + u || alt(lang === 'vi' ? 'en' : 'vi') !== site + other || alt('x-default') !== site + (lang === 'en' ? u : other)) wrong.push('languages ' + u);
        if (seen.has(title)) wrong.push(`same title ${u} ${seen.get(title)}`); seen.set(title, u);
        if (!pic?.startsWith(site + '/share/') || !fs.existsSync(path.join(dist, pic.slice(site.length)))) wrong.push('picture ' + u);
        for (const [, ld] of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) if (!JSON.parse(ld)['@graph'].length) wrong.push('data ' + u);
        if (/\/games\/./.test(u) && !/"@type":"Game"/.test(h)) wrong.push('no game data ' + u);
      }
      check('search: addresses, languages, titles, pictures and data agree on every page', !wrong.length, wrong.slice(0, 6).join('; ')); check('search: only play and not found are left out', hidden.sort().join() === '/404.html,/play/,/vi/404.html,/vi/play/', hidden.join());
      const map = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]); check('search: the site map lists exactly the open pages', map.length === seen.size && [...seen.values()].every((u) => map.includes(site + u)), map.length + ' / ' + seen.size);
    }),
    guard('assistants', async () => {
      const read = (f) => fs.readFileSync(path.join(dist, f), 'utf8'); const all = JSON.parse(read('api/games.json')); const local = (u) => { const x = new URL(u); const f = path.join(dist, decodeURIComponent(x.pathname)); return fs.existsSync(f.endsWith('/') ? f + 'index.html' : f); };
      check('assistants: the catalogue file has all 55 with rules in both languages', all.count === 55 && all.games.every((g) => g.steps.length === 3 && g.rules.length && g.rules.every((r) => r.en && r.vi)));
      const links = [...all.games.flatMap((g) => [g.url.en, g.url.vi, g.markdown.en, g.markdown.vi, ...(g.play_url ? [g.play_url.en] : [])]), ...['llms.txt', 'llms-full.txt', 'SKILL.md'].flatMap((f) => [...read(f).matchAll(/https?:\/\/[^\s)`]+/g)].map((x) => x[0].replace(/[.,]$/, '')).filter((u) => new URL(u).host === new URL(all.url).host && !/SLUG/.test(u)))]; const dead = [...new Set(links)].filter((u) => !local(u)); check(`assistants: ${new Set(links).size} links in their files all lead somewhere`, !dead.length, dead.slice(0, 5).join());
      const page = read('games/kings-cup/index.html'); check('assistants: rule pages point to their Markdown copy, and the footer to llms.txt', page.includes('type="text/markdown" href="/games/kings-cup.md"') && page.includes('<a href="/llms.txt">')); check('assistants: SKILL.md starts with a name and a description', /^---\nname: [a-z-]+\ndescription: .{40,}\n---\n/.test(read('SKILL.md')));
      const html = page.replace(/<script.*?<\/script>/gs, ''); check('assistants: the answer is in the page without any script', /Kings Cup is a drinking game for 3 to 12 people that takes about 30 minutes\. The whole table shares one phone, or you can use a deck of cards\./.test(html));
      const c = await b.newContext(); await c.addInitScript(() => { window.told = []; window.toolManager = { registerTool: async (t) => { window.told.push(t); }, waitForToolsUntil: () => {} }; }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); await p.goto(base + '/vi/'); await p.waitForFunction(() => window.told.length === 3);
      const found = await p.evaluate(() => window.told[0].execute({ players: 2, have: ['phone'] })); check('assistants: a browser tool finds games for two, in the page’s language, none of them bold', found.count === 9 && found.games.every((g) => g.players.min <= 2 && g.boldness <= 3 && /\/vi\//.test(g.url)), JSON.stringify(found.games.map((g) => g.slug)));
      check('assistants: a wrong name gets a useful error', /find_games/.test(await p.evaluate(() => window.told[1].execute({ slug: 'nope' }).catch((e) => e.message)))); await p.evaluate(() => void window.told[2].execute({ slug: 'bau-cua', players: 3 })); check('assistants: and a tool can open a game', await at(p, '/vi/play/?game=bau-cua&n=3'));
    }),
    guard('last call', async () => {
      const p = await open(); await p.locator('.dock .btn').click(); await p.waitForURL('**/games/'); await p.locator('.last .call a').click(); await p.waitForURL('**/last-call/'); const row = p.locator('.ways fieldset'); check('last call: everyone at the table is listed', await loaded(row, 4));
      check('last call: only the driver is offered the keys', (await row.nth(1).textContent()).includes('Driving') && !(await row.nth(0).textContent()).includes('Driving') && (await row.nth(0).textContent()).includes('With our driver')); for (let i = 0; i < 4; i++) { check(`last call: ${4 - i} still to go`, (await text(p, '.tally')).includes(i === 3 ? 'One person' : `${4 - i} people`)); await row.nth(i).locator('button').first().click(); }
      check('last call: then good night', /Good night/.test(await text(p, '.tally'))); const kept = await p.evaluate(() => JSON.stringify(localStorage)); check('last call: nothing about it is kept', !/"car"|"walk"|"with"|"stay"/.test(kept), kept);
    }),
    guard('street pages', async () => {
      const p = await fresh().then((c) => c.newPage()); p.setDefaultTimeout(WAIT); const r = await p.goto(base + '/nowhere/'); check('not found: says so, in both languages, with a way back', r.status() === 404 && /no page here/.test(await text(p, 'h1')) && (await p.locator('main .btn').count()) === 4);
      const v = await p.goto(base + '/vi/nowhere/'); check('not found: under /vi/ the whole page is in Vietnamese', v.status() === 404 && /không có trang nào/.test(await text(p, 'h1')) && (await p.locator('html').getAttribute('lang')) === 'vi' && (await text(p, '.bar nav a')) === 'Trò chơi' && (await p.locator('main .btn').count()) === 2);
      await p.goto(base + '/vi/privacy/'); check('privacy: can be read before the age check', (await p.locator('#door').count()) === 0 && (await p.locator('.prose').isVisible())); await p.locator('.prose').waitFor(); await p.locator('.foot a').first().click(); check('privacy: but the way in still leads past the doorman', (await at(p, '/vi/games/')) && (await p.locator('#door').isVisible()));
    }),
    guard('home', async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); await p.goto(base + '/'); await p.waitForLoadState('networkidle');
      const way = (k) => p.locator(`.way[data-way=${k}]`); const shown = () => p.locator('.dealt .big').allTextContents(); const others = p.locator('.turn .btn').first();
      const boxes = await Promise.all(['easy', 'brave'].map((k) => way(k).boundingBox())); check('home: two ways in, the same size, both whole on the first screen', (await count(p.locator('.way'), 2)) && boxes[0].width === boxes[1].width && boxes[0].height === boxes[1].height && boxes.every((x) => x.y + x.height <= 844), JSON.stringify(boxes)); check('home: named as they are', /Take it easy tonight/.test(await way('easy').textContent()) && /Feeling brave/.test(await way('brave').textContent()));
      const walk = async () => { const seen = [...(await shown())]; for (let i = 0; i < 20; i++) { await others.click(); await p.waitForTimeout(60); const now = await shown(); if (now[0] === seen[0]) break; seen.push(...now); } return seen; };
      const bold = /Truth or Drink|Spin the Bottle|After Dark|Paranoia|Secret Ballot|Wheel of Vice|The Boss|Loaded Dice|Read Me|Straight Face|On a Scale|Secret Mission|It’s Mutual|How Far|Just Us Two|Green Light|Who Was That|Strip or Spill/;
      await way('easy').click(); check('home: an easy night opens in place, with a game ready to play', (await count(p.locator('.dealt .big'), 3)) && (await p.locator('.dealt .btn.main').isVisible())); check('home: the reader is taken along', await focused(p, '#way-in'));
      const easy = await walk(); check('home: every easy game comes by once before any repeats', easy.length === 25 && new Set(easy).size === 25, easy.length + ' ' + easy.join()); check('home: none of them from the Back Room', !easy.some((g) => bold.test(g)), easy.join());
      await p.goBack(); check('home: the phone’s own back button returns to the choice', (await count(p.locator('.way'), 2)) && new URL(p.url()).pathname === '/' && (await focused(p, '.way[data-way=easy]')));
      await way('brave').click(); await count(p.locator('.dealt .big'), 3); const brave = await walk(); check('home: feeling brave shows the Back Room and nothing else', brave.length === 18 && brave[0] === 'Truth or Drink' && brave.every((g) => bold.test(g)), brave.join());
      await p.getByRole('button', { name: 'Back', exact: true }).first().click(); check('home: and so does the one on the page', await count(p.locator('.way'), 2));
      await p.goto(base + '/vi/#brave'); check('home: a link straight to the brave way works, and its back button too', (await loaded(p.locator('.dealt .big'), 3)) && /Dám chơi lớn/.test(await text(p, '#way-in'))); await p.getByRole('button', { name: 'Quay lại' }).first().click(); check('home: back from a direct link stays on the page', (await count(p.locator('.way'), 2)) && new URL(p.url()).pathname === '/vi/');
      await way('brave').click(); await p.locator('.dealt .btn.main').click(); await p.locator('.tickets').waitFor(); check('home: playing starts at the coat check and names the game', (await text(p, '.next-up')).includes('Thật hay uống'));
      const q = await open(); await games(q, 'bomb'); await q.goto(base + '/#easy'); await loaded(q.locator('.dealt .big'), 3); const four = []; for (let i = 0; i < 12; i++) { four.push(...(await q.locator('.dealt .big').allTextContents())); await q.locator('.turn .btn').first().click(); await q.waitForTimeout(60); } check('home: once four people have sat down, only games for four', !four.includes('Werewolf') && new Set(four).size < 25 && new Set(four).size > 10, new Set(four).size + ' ' + four.join());
      const first = async (o, seats, last) => { const x = await open(o, '/play/', seats); await games(x, last); await x.goto(base + '/#easy'); await loaded(x.locator('.dealt .big'), 3); return x.locator('.dealt .big').allTextContents(); };
      const [vn, kr] = await Promise.all([first({ timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN' }, 4, 'loto'), first({ timezoneId: 'Asia/Seoul', locale: 'ko-KR' }, 4, 'loto')]); check('home: a table in Vietnam and one in Korea don’t open on the same three', vn.join() !== kr.join(), vn.join() + ' / ' + kr.join()); check('home: the game they have just played doesn’t come straight back', ![...vn, ...kr].includes('Loto'), vn.join() + ' / ' + kr.join());
    }),
    guard('share', async () => {
      const c = await b.newContext({ viewport: { width: 360, height: 640 }, permissions: ['clipboard-read', 'clipboard-write'] }); await c.addInitScript(() => { window.sent = []; navigator.share = async (x) => { window.sent.push(x); }; }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); p.on('pageerror', broke);
      const live = 'https://theplayfulpeacock.app'; const btn = (name) => p.locator('dialog[open] .pass').getByRole('button', { name }); const clip = () => p.evaluate(() => navigator.clipboard.readText());
      const html = fs.readFileSync(path.join(dist, 'vi/games/number-bomb/index.html'), 'utf8'); check('share: the code is on the page before any script runs', html.includes(`aria-label="Mã QR mở ${live.slice(8)}/vi/games/number-bomb"`));
      await p.goto(base + '/vi/games/never-after-dark/'); await p.getByRole('button', { name: 'Chia sẻ trò này' }).click(); await btn('Gửi link').waitFor(); await still(p); const low = await btn('Gửi link').boundingBox(); check('share: code and buttons fit a small phone without scrolling', low.y + low.height <= 640, JSON.stringify(low));
      await btn('Gửi link').click(); const sent = await p.evaluate(() => window.sent[0]); check('share: the phone’s own list gets the game and its address', sent?.url === `${live}/vi/games/never-after-dark/` && sent.title === 'Tôi chưa từng: bản khuya', JSON.stringify(sent));
      await btn('Chép link').click(); await btn('Đã chép').waitFor(); check('share: copying copies the address', (await clip()) === `${live}/vi/games/never-after-dark/`, await clip());
      await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); }); await btn(/chép/i).click(); check('share: where copying is blocked it says what to do', await count(p.locator('dialog[open] .told'), 1));
      await p.goto(base + '/vi/'); /* This button does nothing until the front page's script has started. */ await p.locator('astro-island:not([ssr]) .other-phone').waitFor(); await p.locator('.other-phone').getByRole('button', { name: 'Chép link' }).click(); await p.locator('.other-phone').getByRole('button', { name: 'Đã chép' }).waitFor(); check('share: the front page shares itself', (await clip()) === `${live}/vi/`, await clip()); await c.close();
      const s = await (await b.newContext({ serviceWorkers: 'block' })).newPage(); await s.route(/_astro\/Share/, () => {}); await s.goto(base + '/games/number-bomb/', { waitUntil: 'commit' }); await s.locator('.share').click(); const early = await count(s.locator('dialog[open]'), 1); await s.locator('dialog[open] .chip').click(); check('share: opens and closes before its script has arrived', early && (await count(s.locator('dialog[open]'), 0))); await s.goto(base + '/', { waitUntil: 'commit' }); await s.locator('.other-phone .btn').waitFor(); check('share: copying can’t be tapped until it works', await s.locator('.other-phone .btn').isDisabled()); await s.context().close();
      const q = await open(); await games(q, 'bomb'); await q.locator('.opening').waitFor({ state: 'detached' }); await q.locator('.top .chip').last().click(); await q.getByRole('button', { name: 'Share this game' }).click(); check('share: opens over the table’s own sheet', await count(q.locator('dialog[open]'), 2)); await q.keyboard.press('Escape'); check('share: closing it goes back to that sheet', await count(q.locator('dialog[open]'), 1)); await q.context().close();
    }),
    guard('catalogue', async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); await p.goto(base + '/vi/games/'); await p.waitForLoadState('networkidle'); const rows = p.locator('.games li, .shelf li');
      check('catalogue: all 55 are in the page, three to a mood in view', (await count(rows, 55)) && (await p.locator('.shelf li:visible').count()) === 12); await p.locator('.shelf').nth(1).locator('.btn').click(); check('catalogue: one mood opens in full, and is in the address', (await count(p.locator('.games li'), 22)) && new URL(p.url()).search === '?mood=luck', p.url()); const bold = p.locator('.two-ways button').last(); await bold.click(); check('catalogue: feeling brave goes together with a kind of game', (await count(p.locator('.games li'), 7)) && new URL(p.url()).search === '?way=brave&mood=luck' && (await p.locator('.quick button').last().isDisabled()), p.url()); await bold.click(); check('catalogue: and comes off again by itself', (await count(p.locator('.games li'), 22)) && new URL(p.url()).search === '?mood=luck', p.url()); await p.locator('.active button').first().click(); check('catalogue: and closes again', await count(rows, 55)); await p.locator('.search input').fill('tai xiu'); check('catalogue: finds tài xỉu typed without marks', (await count(rows, 1)) && /Tài xỉu/.test(await text(p, '.games')));
      await p.locator('.search input').fill("king's game"); check('catalogue: finds a game by its other name', (await count(rows, 1)) && /Ông trùm/.test(await text(p, '.games')));
      await p.locator('.search input').fill(''); await p.locator('.filter-btn').click(); const sheet = p.locator('.filter-sheet'); for (let i = 0; i < 2; i++) await sheet.locator('.counter button').last().click(); await sheet.getByRole('button', { name: 'Bộ bài' }).click(); await sheet.getByRole('button', { name: 'Rất ít' }).click();
      const label = await sheet.locator('.dock .btn').textContent(); await sheet.locator('.dock .btn').click(); const n = await rows.count(); check('catalogue: the button says how many it will show', label.includes(String(n)) && n > 0, label + ' / ' + n);
      check('catalogue: filters are in the address', new URL(p.url()).search === '?n=5&kit=cards&light=1', p.url()); await p.reload(); check('catalogue: and survive a reload', await loaded(rows, n));
      await p.locator('.active button').first().click(); check('catalogue: one filter comes off', !p.url().includes('n=5')); await p.goto(base + '/games/?n=18&kit=dice&t=10'); check('catalogue: a dead end offers a way out', (await loaded(rows, 0)) && (await p.locator('.empty button').count()) >= 2);
      await p.locator('.empty button').first().click(); check('catalogue: which leads somewhere', (await rows.count()) > 0);
    }),
    guard('seats', async () => {
      const p = await open({}, '/play/?game=the-boss&n=3', 3); check('seats: too few people cannot start, and the button finds one more', /1 to go/.test(await text(p, '.dock .btn'))); await p.locator('.dock .btn').dblclick(); await p.waitForTimeout(800); check('seats: a quick second tap does not start the game', !(await p.locator('.stage').count()) && (await p.locator('.tickets li').count()) === 4); await p.locator('.dock .btn').click(); await p.locator('.stage').waitFor(); check('seats: a fourth chair opens the game', true);
      await sheet(p, '/play/?game=bau-cua'); check('seats: hold for the next game', true);
      await p.evaluate(() => localStorage.setItem('seated.v1', String(Date.now() - 9 * 3600e3))); await p.reload(); await p.locator('.tickets').waitFor(); check('seats: a new night asks again who is driving', (await count(p.locator('.tickets li'), 4)));
    }),
    guard('boss', async () => {
      const p = await open(); await games(p, 'boss'); await agree(p); let bad2 = 0;
      for (let i = 0; i < 6; i++) { const boss = (await text(p, '.who b')); if ((await p.locator('.orders button').count()) !== 3) bad2++; if (/nna/.test(await text(p, '.orders'))) bad2++; await p.waitForTimeout(335); await p.locator('.orders button').nth(i % 3).click(); const o = await text(p, '.prompt'); if (o.includes(boss) || /number \d/i.test(o) || !/nna/.test(o)) bad2++; await main(p); }
      check('boss: numbers hide names until the order is given, and never point at the boss', bad2 === 0, bad2);
    }),
    guard('ballot', async () => {
      const p = await open(); await games(p, 'ballot'); await agree(p);
      for (let i = 0; i < 4; i++) { await slow(p); check(`ballot: voter ${i + 1} sees nothing of the last vote`, !(await p.locator('.votes [aria-pressed=true]').count()) && (await p.locator('.actions .btn.main').isDisabled())); await p.waitForTimeout(540); await p.locator('.votes button').first().click(); await main(p); }
      const total = await text(p, '.huge'); check('ballot: four yes votes show as 4 of 6, so nobody is certain', /^4 yes/.test(total) && /6 votes/.test(await text(p, '.bill')) && (await p.locator('.envelopes .lit').count()) === 4, total);
      const kept = await p.evaluate(() => JSON.stringify(localStorage)); check('ballot: nothing kept on the phone', !/secret-ballot|"bq\d\d"|"yes"|"bets"/.test(kept), kept);
    }),
    guard('bottle+dice+paranoia', async () => {
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'bottle'); await agree(p); let same = 0;
      for (let i = 0; i < 5; i++) { const by = await text(p, '.title'); await main(p); await p.locator('.actions .btn').nth(2).waitFor(); const who = (await text(p, '.title')).split('.')[0]; if (who === by) same++; await p.waitForTimeout(335); await p.locator('.actions .btn').nth(1 + (i % 2)).click(); await p.locator('.bill').waitFor(); await main(p); }
      check('bottle: never lands on whoever spun', same === 0, same);
      await sheet(p, '/play/?game=loaded-dice'); await agree(p); await slow(p); const dice = p.locator('.worddice > *'); check('dice: three equal ways out after the first throw', await count(p.locator('.three .btn'), 3));
      await p.waitForTimeout(540); await dice.nth(0).click(); await dice.nth(2).click(); const was = await dice.allTextContents(); await p.locator('.three .btn').nth(1).click(); await p.locator('.worddice [data-held]').first().waitFor(); const now = await dice.allTextContents(); check('dice: what they keep stays, the other die changes, and there is no third throw', was[0] === now[0] && was[2] === now[2] && was[1] !== now[1] && (await p.locator('.actions .btn').count()) === 2, was + ' / ' + now);
      await slow(p); check('dice: asks the other person first', /Ask \w+nna first/.test(await text(p, '.bill')) && (await count(p.locator('.calls li'), 2))); await p.waitForTimeout(540); await p.locator('.calls li').nth(0).locator('.call').nth(0).click(); await p.locator('.calls li').nth(1).locator('.call').nth(1).click(); const wrong = await text(p, '.calls li:first-child .nm'); await p.locator('.actions .btn.plain').click();
      check('dice: they said no, so only whoever said they would pays', (await count(p.locator('.pays li'), 1)) && (await text(p, '.pays strong')) === wrong && (await p.locator('.top .chip').nth(1).isDisabled()), await text(p, '.bill'));
      await sheet(p, '/play/?game=paranoia'); check('consent: a game as bold as one already agreed to doesn’t ask again', /Only you/.test(await text(p, '.bill')) && (await text(p, '.actions')).includes('Show my card')); const shut = await text(p, '.bill'); await slow(p); const q = await text(p, '.prompt'); check('paranoia: the question is covered until its reader taps', !shut.includes(q));
      await p.waitForTimeout(540); await p.locator('.actions .btn').click(); check('paranoia: a skipped question cannot be brought back for the next reader', await p.locator('.top .chip').nth(1).isDisabled()); await slow(p);
      const q2 = await text(p, '.prompt'); await p.waitForTimeout(540); await p.locator('.chips button').first().click(); check('paranoia: then hidden from everyone, undo included', !(await text(p, '.stage')).includes(q2) && (await p.locator('.top .chip').nth(1).isDisabled()));
    }),
    guard('read me', async () => {
      const p = await open(); await games(p, 'read'); await agree(p); const cover = await text(p, '.bill'); await slow(p); const q = await text(p, '.prompt'); check('read me: the question is covered until its reader taps', !cover.includes(q));
      const picks = await p.locator('.orders button').allTextContents(); await p.waitForTimeout(540); await p.locator('.orders button').nth(1).click(); await p.locator('.sides').waitFor(); check('read me: the table sees both answers and not which one', (await text(p, '.sides')).includes(picks[0]) && (await text(p, '.sides')).includes(picks[1]) && !(await p.locator('.calls [aria-pressed=true]').count()));
      const calls = p.locator('.calls li'); check('read me: everybody guesses but the one being read', (await calls.count()) === 3 && !/Anna/.test(await text(p, '.calls'))); await p.waitForTimeout(540); for (const [i, k] of [[0, 1], [1, 0], [2, 1]]) await calls.nth(i).locator('.call').nth(k).click(); await main(p);
      check('read me: only whoever misread them pays, and the answer can’t be guessed again', (await p.locator('.pays li').count()) === 1 && /Cnna/.test(await text(p, '.pays')) && (await text(p, '.slip span')) === picks[1] && (await p.locator('.top .chip').nth(1).isDisabled()));
      const kept = await p.evaluate(() => JSON.stringify(localStorage)); check('read me: no answer stays on the phone', !/"rm\d\d"|"answer"/.test(kept), kept);
    }),
    guard('straight face', async () => {
      const p = await open(); await games(p, 'face'); await agree(p); const two = p.locator('.chips button'); check('straight face: only the two of them can smile first', (await count(two, 2)) && (await text(p, '.actions .main')) === 'Nobody smiled');
      await p.waitForTimeout(540); await two.first().click(); check('straight face: the button follows', (await text(p, '.actions .main')) !== 'Nobody smiled'); const line = await text(p, '.prompt'); await main(p); check('straight face: then another line', (await p.waitForFunction((l) => document.querySelector('.prompt').textContent !== l, line, { timeout: 2000 }).then(() => true, () => false)));
    }),
    guard('secret mission', async () => {
      const p = await open(); await games(p, 'job'); await agree(p); const jobs = [];
      for (let i = 0; i < 4; i++) { await slow(p); jobs.push(await text(p, '.prompt')); await slow(p); }
      check('secret mission: four people, four missions', new Set(jobs).size === 4, jobs.join(' | ')); const table = await text(p, '.stage'); check('secret mission: none of them on the table', !jobs.some((j) => table.includes(j)) && (await p.locator('.chips button').count()) === 4);
      await p.waitForTimeout(540); await p.locator('.chips button').nth(2).click(); check('secret mission: looking again needs the phone passed first', !(await text(p, '.stage')).includes(jobs[2])); await slow(p); check('secret mission: and it is still the same one', (await text(p, '.prompt')) === jobs[2]);
      await p.waitForTimeout(540); await p.locator('.three .btn').nth(1).click(); check('secret mission: caught, so the owner pays and the table sees what it was', /Cnna/.test(await text(p, '.pays')) && (await text(p, '.prompt')) === jobs[2]); await slow(p);
      await slow(p); check('secret mission: then only the owner gets a new one', (await text(p, '.prompt')) !== jobs[2]); await slow(p); check('secret mission: and everybody is back at the table', await count(p.locator('.chips button'), 4));
    }),
    guard('on a scale', async () => {
      const p = await open(); await games(p, 'scale'); await agree(p); await slow(p); const n = Number(await text(p, '.side-big')); check('on a scale: a number from 1 to 10', n >= 1 && n <= 10, n); await slow(p);
      check('on a scale: the number is off the screen while they guess', (await p.locator('.side-big').count()) === 0); const go = p.locator('.dial button').nth(n > 5 ? 1 : 0); await p.waitForTimeout(540); for (let i = 0; i < Math.abs(n - 5); i++) await go.click();
      // Read on the spot: on a busy machine the bars have landed by the time a second question gets through.
      await p.evaluate(() => { window.__air = new Promise((done) => new MutationObserver((_, o) => { const st = document.querySelector('.stage[data-air=bars]'); if (st) { o.disconnect(); done(getComputedStyle(st.querySelector('.gauge h1')).opacity + document.querySelector('[role=status]').textContent.trim()); } }).observe(document.body, { subtree: true, childList: true, attributes: true })); });
      await p.locator('.actions .btn.main').click(); const air = await p.evaluate(() => window.__air); check('on a scale: the bars say it before the number does', air === '0', air); await landed(p); check('on a scale: right on the number, nobody pays', (await text(p, '.side-big')) === String(n) && (await p.locator('.pays li').count()) === 0 && (await p.locator('.top .chip').nth(1).isDisabled()));
    }),
    guard('its mutual', async () => {
      const p = await open(); await games(p, 'mutual'); await agree(p); const cover = await text(p, '.bill'); const names = p.locator('.chips button');
      const pick = async (who) => { await slow(p); await p.waitForTimeout(540); await (who === undefined ? p.locator('.pick button') : names.filter({ hasText: who })).click(); await p.locator('.actions .main').click(); };
      await slow(p); const q = await text(p, '.prompt'); check('its mutual: the question is covered until its reader taps, and nothing is chosen for them', !cover.includes(q) && (await count(names, 3)) && (await p.locator('.actions .main').isDisabled()) && (await p.locator('.stage [aria-pressed=true]').count()) === 0);
      await p.waitForTimeout(540); await names.filter({ hasText: 'Bnna' }).click(); await p.locator('.actions .main').click(); check('its mutual: a pick cannot be looked up again', await p.locator('.top .chip').nth(1).isDisabled()); await pick('Anna'); await pick('Anna'); await pick();
      check('its mutual: two who picked each other are read out, and only the others toast', /Anna and Bnna/.test(await text(p, '.title')) && (await count(p.locator('.pays li'), 2)) && !/Anna|Bnna/.test(await text(p, '.pays')), await text(p, '.bill')); await slow(p);
      await pick('Cnna'); await pick('Dnna'); await pick('Anna'); await pick('Bnna'); check('its mutual: no match names nobody and costs nothing', /No match/.test(await text(p, '.bill')) && !/[A-D]nna/.test(await text(p, '.bill')) && (await p.locator('.pays').count()) === 0, await text(p, '.bill'));
    }),
    guard('how far', async () => {
      const p = await open(); await games(p, 'far'); await agree(p); const steps = p.locator('.rungs button'); check('how far: five steps and a zero to guess from', await count(steps, 6)); const pair = await text(p, '.bill .line');
      const first = await text(p, '.who'); await p.waitForTimeout(540); await steps.nth(0).click(); await p.waitForTimeout(540); const second = await text(p, '.who'); await steps.nth(1).click(); check('how far: only the others guess, one after another', first !== second && !pair.includes(first) && !pair.includes(second), [first, second, pair].join(' | '));
      check('how far: stopping is as big as going on', await p.locator('.actions .btn').evaluateAll((l) => l.length === 2 && l[0].offsetWidth === l[1].offsetWidth && l[0].offsetHeight === l[1].offsetHeight)); await slow(p); await p.waitForTimeout(540); await p.locator('.actions .btn.plain').click();
      check('how far: whoever guessed wrong pays, never the two of them, and enough is enough', (await count(p.locator('.pays li'), 1)) && (await text(p, '.pays strong')) === first && (await p.locator('.top .chip').nth(1).isDisabled()), await text(p, '.bill'));
    }),
    guard('just us two', async () => {
      const p = await open({}, '/play/?n=2', 2); await games(p, 'duo'); await agree(p, 2); const cards = p.locator('.cards button'); check('just us two: two cards to choose from', await count(cards, 2));
      for (let i = 0; i < 12; i++) { await p.waitForTimeout(540); const one = await cards.first().textContent(); await cards.first().click(); if (!i) check('just us two: the card they picked is the card they do', (await text(p, '.prompt')) === one && !one.includes('{')); await slow(p); }
      check('just us two: twelve cards, then the phone goes down, and nobody drank', /Put the phone down/.test(await text(p, '.bill')) && (await p.locator('.pays').count()) === 0);
    }),
    guard('green light', async () => {
      const p = await open({}, '/play/?n=2', 2); await games(p, 'green'); await agree(p, 2); check('green light: asks first whether anybody else is there, and a no is as big as a yes', /just you two/i.test(await text(p, '.bill')) && await p.locator('.actions .btn').evaluateAll((l) => l.length === 2 && l[0].offsetWidth === l[1].offsetWidth && l[0].offsetHeight === l[1].offsetHeight)); await p.waitForTimeout(540); await p.locator('.actions .btn.plain').click();
      const cards = p.locator('.cards button'); const pick = async (i) => { await slow(p); await p.waitForTimeout(540); if (i === null) await p.locator('.actions .btn.plain').click(); else { await cards.nth(i).click(); await p.locator('.actions .main').click(); } };
      const cover = await text(p, '.bill'); await slow(p); const q = await text(p, '.prompt'); check('green light: the card is covered until its reader taps, and nothing is chosen for them', !cover.includes(q) && (await p.locator('.actions .main').isDisabled()) && (await p.locator('.stage [aria-pressed=true]').count()) === 0);
      await p.waitForTimeout(540); const mine = await cards.first().textContent(); await cards.first().click(); await p.locator('.actions .main').click(); check('green light: a pick cannot be looked up again, and isn’t given away', (await p.locator('.top .chip').nth(1).isDisabled()) && (await count(cards, 0)) && !(await text(p, '.bill')).includes(q));
      await pick(0); await landed(p); check('green light: a question shows both answers, side by side', (await count(p.locator('.two p'), 2)) && (await p.locator('.two b').allTextContents()).every((x) => x === mine)); await slow(p);
      await slow(p); await p.waitForTimeout(540); const levels = await cards.locator('span').allTextContents(); await cards.nth(2).click(); await p.locator('.actions .main').click(); await pick(0); await landed(p); check('green light: a dare shows the lower level, and nothing of the higher one', levels.length === 3 && (await text(p, '.prompt')) === levels[0] && !(await text(p, '.bill')).includes(levels[2]), await text(p, '.bill')); await slow(p);
      await pick(null); await pick(1); await landed(p); check('green light: one pass and it’s red, without a name', /Red light/.test(await text(p, '.bill')) && !/[AB]nna/.test(await text(p, '.bill')), await text(p, '.bill')); await slow(p);
      for (let i = 3; i < 10; i++) { await pick(0); await pick(0); await slow(p); }
      check('green light: ten cards, then the phone goes away, and nobody drank', /That’s all the cards/.test(await text(p, '.bill')) && (await p.locator('.pays').count()) === 0, await text(p, '.bill'));
    }),
    guard('blindfold', async () => {
      const p = await open(); await games(p, 'blind'); await agree(p); const names = p.locator('.chips button'); await slow(p); check('blindfold: one name is not enough', (await count(names, 3)) && (await p.locator('.actions .main').isDisabled())); await p.waitForTimeout(540); await names.nth(0).click(); const one = await p.locator('.actions .main').isDisabled(); await names.nth(1).click(); check('blindfold: two are', one && (await p.locator('.actions .main').isEnabled())); await p.locator('.actions .main').click();
      check('blindfold: the list can’t be looked up again, and how to stop is on the sheet', (await p.locator('.top .chip').nth(1).isDisabled()) && /hand up/.test(await text(p, '.bill')) && !/[B-D]nna/.test(await text(p, '.bill'))); await slow(p); const first = await text(p, '.who b'); check('blindfold: sends somebody from the list, and doesn’t read it out', /^[BC]nna$/.test(first) && !/[B-D]nna/.test(await text(p, '[role=status]')), first);
      await p.waitForTimeout(540); await p.locator('.three .btn').nth(1).click(); await p.waitForTimeout(100); const who = await text(p, '.who b'); check('blindfold: somebody else goes instead', who !== first && /^[BC]nna$/.test(who), who); await slow(p); check('blindfold: anybody at the table may be the guess', await count(names, 3)); await p.waitForTimeout(540); await names.filter({ hasText: who }).click(); await landed(p);
      check('blindfold: caught, so they pay', (await text(p, '.veil b')) === who && (await text(p, '.pays strong')) === who, await text(p, '.bill')); await p.locator('.top .chip').nth(1).click(); check('blindfold: a slip of the thumb can be taken back', await count(names, 3));
    }),
    guard('strip or spill', async () => {
      // Nobody ticked anything here, so clothes never come up.
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'spill'); await agree(p); let missed = false;
      for (let i = 0; i < 40 && !missed; i++) { await p.waitForTimeout(540); if (await p.locator('.stage .turned .title', { hasText: 'Wrong' }).count()) missed = true; else if (await p.locator('.three').count()) await p.locator('.three .btn').first().click(); else await p.locator('.actions .btn.main').click(); }
      const cover = await text(p, '.bill'); await slow(p); const q = await text(p, '.prompt'); check('strip or spill: the question is covered until its reader taps, and clothes aren’t offered to people who didn’t tick them', missed && !cover.includes(q) && (await p.locator('.actions .btn').count()) === 2 && !/Strip|underwear/.test((await text(p, '.actions')) + (await text(p, '.bill'))), cover); await slow(p); check('strip or spill: spilling puts the question to the table, and can’t be undone', (await text(p, '.prompt')) === q && (await p.locator('.pays').count()) === 0 && (await p.locator('.top .chip').nth(1).isDisabled()));
    }),
    guard('letters and fingers', async () => {
      const p = await open(); await games(p, 'two'); await main(p); check('two letters: two of them, in capitals', /^[A-Z]+ [A-Z]+$/.test((await p.locator('.pair b').allTextContents()).join(' ')), await text(p, '.side-big')); await p.waitForTimeout(540); await p.locator('.chips button').nth(0).click(); await p.locator('.chips button').nth(2).click(); check('two letters: one person was last', await count(p.locator('.chips [aria-pressed=true]'), 1));
      await sheet(p, '/play/?game=finger-of-fate'); await main(p); const n = Number(await text(p, '.side-big')); check('finger of fate: a number from 5 to 15, and who to start from', n >= 5 && n <= 15 && (await text(p, '.bill')).includes('Anna'), n);
    }),
    guard('loto', async () => {
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'loto'); const out = p.locator('.tally [data-out]'); const clue = () => text(p, '.rhyme'); const one = await clue(); check('loto: a row of five each, and a clue with the number left out', (await p.locator('.tally li').count()) === 4 && (await p.locator('.tally b').count()) === 20 && one.endsWith('…') && (await p.locator('.pouch').count()) === 0, one);
      await p.waitForTimeout(210); await skip(p); check('loto: another clue can be asked for, and nothing is crossed off', (await clue()) !== one && (await out.count()) === 0); await slow(p); const n = await text(p, '.pouch text'); check('loto: the number finishes the clue and is crossed off in one row', !(await clue()).includes('…') && (await count(out, 1)) && (await text(p, '.tally [data-out]')) === n, n);
      await p.waitForTimeout(540); await p.locator('.tally button').nth(1).click(); check('loto: whoever shouted it first gets one more square, once', (await count(out, 2)) && (await p.locator('.tally button').count()) === 0 && (await p.locator('.tally li').nth(1).locator('[data-bonus]').count()) === 1 && (await text(p, '.wait')).includes(await text(p, '.tally li:nth-child(2) strong')), await text(p, '.wait'));
      for (let i = 0; i < 90 && !(await p.locator('.tally [data-full]').count()); i++) await slow(p); const left = await p.locator('.tally li').evaluateAll((l) => l.map((x) => x.querySelectorAll('b:not([data-out])').length)); const most = Math.max(...left);
      check('loto: a full row ends the round, and only whoever has most to go pays', left.filter((x) => x === 0).length === 1 && (await p.locator('.pays li').count()) === left.filter((x) => x === most).length && !(await p.locator('.tally [data-full][data-low]').count()), left.join()); await slow(p); check('loto: then everybody gets a new row', await count(out, 0));
    }),
    guard('ludo', async () => {
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'ludo'); check('ludo: a board with two horses each, all of them out already', (await p.locator('.course').count()) === 1 && (await p.locator('.course [data-horse]').count()) === 8);
      const ways = p.locator('.rides button'); for (let i = 0; i < 8 && !(await ways.count()); i++) await slow(p); const said = await ways.allTextContents(); check('ludo: each way to go says how far it leaves you, or what it costs', said.length > 0 && said.every((x) => /from home|one sip/.test(x)), said.join(' | '));
      // A roll can't be ordered, so the horses are put where every roll does what is being looked at.
      // The game saves itself just after each move, so leave it first: otherwise its own save can land on top of this one.
      const put = async (at) => { await p.goto(base + '/privacy/'); await p.evaluate((at) => { const r = JSON.parse(localStorage.getItem('round.v1')); const g = r.game; Object.assign(g, { at, phase: 'roll', turn: g.crews[0][0], next: [0, 0, 0, 0], payers: [], die: undefined, last: undefined }); localStorage.setItem('round.v1', JSON.stringify(r)); }, at); await p.goto(base + '/play/?resume=1'); await p.locator('.course').waitFor(); await slow(p); await ways.first().waitFor(); };
      await put([[0, -1], [31, 32], [23, 24], [15, 16]]); const kick = ways.filter({ hasText: 'Kick out' }); check('ludo: kicking is never done for them, and says what it costs', /have one sip/.test(await kick.textContent())); await p.waitForTimeout(540); await kick.click(); await p.locator('.pays li').first().waitFor();
      check('ludo: whoever kicks a horse out is the one who drinks', (await p.locator('.pays li').count()) === 1 && /^Anna/.test(await text(p, '.pays li')) && /^Anna kicked/.test(await text(p, '.told')), await text(p, '.bill')); await p.waitForTimeout(210); await skip(p); check('ludo: skipping the sip carries on with the game', await count(p.locator('.pays li'), 0));
      await put([[43, -1], [0, 4], [0, 4], [0, 4]]); const home = ways.filter({ hasText: 'Bring it home' }); await p.waitForTimeout(540); await home.click(); check('ludo: the first horse home ends it', await p.locator('.title').filter({ hasText: /wins/ }).waitFor().then(() => true, () => false));
    }),
    guard('gold mine', async () => {
      const p = await open({ reducedMotion: 'reduce' }); await games(p, 'mine'); const names = p.locator('.chips button'); check('gold mine: two cards of gold to begin with, and one face down', (await p.locator('.cave .front').count()) === 2 && (await p.locator('.cave .coming').count()) === 1 && (await count(names, 4)));
      const safe = await text(p, '.chips button'); await p.waitForTimeout(540); await names.first().click(); check('gold mine: whoever gets out keeps what they are carrying', /keeps \d+/.test(await text(p, '.chips button')), await text(p, '.chips button')); await slow(p); check('gold mine: whoever is out stays on the screen with their gold, and has nothing to tap', (await count(names, 4)) && (await names.first().isDisabled()) && /safe with \d+/.test(await text(p, '.chips button')), await text(p, '.chips button')); let payers;
      for (let i = 0; i < 90 && !(await p.locator('.heap').count()); i++) {
        if ((await p.locator('.cave[data-fell]').count()) && !payers) { payers = await p.locator('.pays li').allTextContents(); check('gold mine: the same danger twice, and only the people inside pay', payers.length === 3 && !payers.some((x) => x.includes(safe)), payers.join()); await slow(p); check('gold mine: everybody goes into the next cave', await count(names, 4)); continue; }
        await slow(p);
      }
      const gold = (await p.locator('.haul b').allTextContents()).map(Number); check('gold mine: three caves, then the gold is counted, most first', gold.length === 4 && gold[0] > 0 && gold.every((x, i) => !i || x <= gold[i - 1]), gold.join());
    }),
    guard('double tap', async () => {
      // The gap is counted on the page's clock. On a busy machine 0.4 s here can reach the page as more than half a second, and that is a second tap, not a double one.
      const p = await open(); await p.clock.install(); await games(p, 'inf'); await freeze(p); const wait = (ms) => p.clock.runFor(ms); let leaks = 0;
      for (const gap of [60, 150, 250, 400]) {
        await wait(560); const b1 = await p.locator('.actions .btn.main').boundingBox(); const at1 = [b1.x + b1.width / 2, b1.y + b1.height / 2];
        await p.mouse.click(...at1); await wait(gap); await p.mouse.click(...at1); await wait(80);
        if (!(await text(p, '.actions')).includes('Hide it')) leaks++; // still this person's own card
        await wait(560); await p.mouse.click(...at1); await wait(gap); await p.mouse.click(...at1); await wait(80);
        if ((await text(p, '.actions')).includes('Hide it')) leaks++; // the next card must stay face down
      }
      check('double tap: never opens or skips a private card', leaks === 0, leaks);
    }),
    guard('one night', async () => {
      const p = await open(); await p.locator('.tickets input[type=text]').first().focus(); await p.keyboard.press('Enter'); check('coat check: Enter goes to the next name, not into the game', (await count(p.locator('.tickets li'), 4)) && (await p.evaluate(() => document.activeElement.value)) === 'Bnna');
      await p.locator('.dock .btn').click(); await p.waitForURL('**/games/'); await sheet(p, '/play/?game=most-likely-to');
      check('play: the screen has nothing below it to scroll to', await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
      await still(p); const top0 = (await p.locator('.chips button').first().boundingBox()).y; for (let i = 0; i < 4; i++) await p.locator('.chips button').nth(i).click(); check('names: stay put while they are tapped', (await p.locator('.chips button').first().boundingBox()).y === top0); for (let i = 1; i < 4; i++) await p.locator('.chips button').nth(i).click();
      for (let i = 0; i < 6; i++) { if (i) await p.locator('.chips button').first().click(); await main(p); if (/Water round/.test(await text(p, '.play'))) await main(p); }
      await sheet(p, '/play/?game=never-have-i-ever'); await p.locator('.chips button').first().click(); check('ledger: after six sips the next game pours water too', /water/.test(await text(p, '.chips button')), await text(p, '.chips button'));
      await p.locator('.top .chip').last().click(); await p.locator('.sheet .add').click(); await p.locator('.late input[type=text]').fill('Anna'); check('late: a name already taken is pointed out', /share this name/.test(await text(p, '.late'))); await p.locator('.late .roles input').nth(1).check({ force: true }); await p.locator('.late .btn').click();
      check('late: someone new sits down in the middle of a round', (await count(p.locator('.sheet .row'), 5)) && (await p.locator('.sheet .row input[type=text]').last().inputValue()) === 'Anna 2');
      const nm = p.locator('.sheet .row input[type=text]').last(); await nm.fill('Eve'); await nm.press('Enter'); await p.locator('.sheet .row').first().locator('.roles input').nth(2).check({ force: true }); await p.locator('.sheet header:not(.share-sheet header) .chip').click(); await p.locator('.chips', { hasText: 'Eve' }).waitFor().catch(() => {}); const seen = await text(p, '.chips'); check('late: and can be renamed', seen.includes('Eve'), seen);
      await p.goto(base + '/last-call/'); const row = p.locator('.ways fieldset'); await loaded(row, 5); check('last call: whoever drank is not offered the keys, even marked as driving', !(await row.first().textContent()).includes('hasn’t drunk') && (await row.nth(1).textContent()).includes('hasn’t drunk'));
      await row.nth(2).getByText('With our driver').click(); await row.nth(1).getByText('Taxi').click(); check('last call: without a driver the passengers need another way', (await row.nth(2).locator('[aria-pressed=true]').count()) === 0 && !(await row.nth(2).textContent()).includes('With our driver'));
      await sheet(p, '/play/?game=most-likely-to'); await p.evaluate(() => localStorage.setItem('seated.v1', String(Date.now() - 9 * 3600e3))); await p.goto(base + '/play/?resume=1'); check('resume: last night’s round asks who is driving first', await loaded(p.locator('.tickets li'), 5)); const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('round.v1')).game.promptId); await p.locator('.dock .btn').click(); await p.locator('.stage').waitFor(); check('resume: then goes on with the same round', (await p.evaluate(() => JSON.parse(localStorage.getItem('round.v1')).game.promptId)) === kept);
    }),
    guard('seen cards', async () => {
      const p = await open(); await games(p, 'inf'); const word = (where) => p.evaluate((where) => JSON.parse(window[where].getItem('seen.v1') || '{}'), where);
      const one = (await word('localStorage'))['the-informant']?.all ?? []; await sheet(p, '/play/?game=the-informant'); await p.waitForFunction(() => JSON.parse(localStorage.getItem('seen.v1'))['the-informant'].all.length === 2).catch(() => {});
      const two = (await word('localStorage'))['the-informant'].all; check('seen: a reload deals another card and remembers both', one.length === 1 && two.length === 2 && two[0] === one[0], JSON.stringify([one, two]));
      await sheet(p, '/play/?game=truth-or-drink'); await agree(p); await p.locator('.three').waitFor(); const dark = await word('sessionStorage'); check('seen: what came up in the Back Room only lasts as long as the tab', dark['truth-or-drink']?.all.length === 1 && !(await p.evaluate(() => JSON.stringify(localStorage))).includes('truth-or-drink'), JSON.stringify(dark)); await p.context().close();
    }),
    guard('second thoughts', async () => {
      const p = await open(); await games(p, 'td'); await agree(p); await p.locator('.top .chip').last().click(); await p.locator('.sheet').getByText('Change my limits').click(); await p.waitForTimeout(540); await p.locator('.chips button').first().click(); await p.waitForTimeout(540);
      await p.locator('.limits').first().locator('input').nth(1).check({ force: true }); await p.locator('.limits').last().locator('input').nth(2).check({ force: true }); await p.locator('.apart summary').click(); await p.locator('.apart .chips button').first().click(); await p.locator('.actions .btn.main').click(); await p.locator('.three').waitFor();
      const door = await p.evaluate(() => sessionStorage.getItem('room.v1')); check('second thoughts: kept for the table, without a name on the limits', /"limits":\["ex"\]/.test(door) && JSON.parse(door).apart.length === 1, door); check('second thoughts: a yes to kissing is one person’s alone', JSON.parse(door).ok.kiss.length === 1 && !JSON.parse(door).ok.strip.length, door); check('second thoughts: and only until the tab closes', !(await p.evaluate(() => JSON.stringify(localStorage))).includes('"limits"'));
      await sheet(p, '/play/?game=the-boss'); check('consent: a bolder room asks again', /Pass the phone/.test(await text(p, '.bill'))); await p.context().close();
    }),
    guard('too many', async () => {
      const c = await b.newContext({ viewport: { width: 360, height: 740 } }); const p = await c.newPage(); p.setDefaultTimeout(WAIT); await p.goto(base + '/vi/play/?n=12'); await p.goto(base + '/vi/play/?game=house-dealer&n=12'); await p.locator('.tickets li').nth(11).waitFor(); check('seats: a game for ten says so when twelve sit down', /nhiều nhất 10 người/.test(await text(p, '.coat-side')) && (await p.locator('.dock .btn').isDisabled()));
      for (let i = 0; i < 2; i++) await p.locator('.tickets li').nth(i).locator('.away').click(); check('seats: two can sit out and the rest play', await p.locator('.dock .btn').isEnabled());
    }),
    guard('keyboard', async () => {
      const p = await open(); await games(p, 'rb'); await p.locator('.exit').focus(); await p.keyboard.press('Enter');
      check('keyboard: Exit opens the menu', (await count(p.locator('.sheet[open]'), 1))); await p.keyboard.press('Escape'); check('keyboard: Escape closes it', (await count(p.locator('.sheet[open]'), 0)));
      const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 48).map((x) => x.textContent)); check('targets: every button is 48px or taller', !small.length, small.join());
    }),
    alone('sound on an iPhone', async () => {
      // An iPhone only hands over the speaker to code that asks while the tap itself is being handled.
      const p = await open(); await p.context().addInitScript(() => {
        let tap = false; addEventListener('click', () => { tap = true; setTimeout(() => { tap = false; }); }, true); window.heard = 0;
        const { start } = AudioBufferSourceNode.prototype; AudioBufferSourceNode.prototype.start = function (...a) { window.heard++; return start.apply(this, a); };
        window.AudioContext = class extends AudioContext { ours = tap; get state() { return this.ours ? super.state : 'suspended'; } resume() { this.ours ||= tap; return this.ours ? super.resume() : new Promise(() => {}); } };
      });
      await games(p, 'ct'); await p.locator('.opening').waitFor({ state: 'detached' }); await p.locator('.top .ear').click(); check('sound: asks for the speaker inside the tap, or an iPhone stays silent', await p.waitForFunction(() => window.heard > 0, null, { timeout: 5000 }).then(() => true, () => false)); await p.context().close();
    }),
  ]);
  for (const [n, f] of calm) await f().catch((e) => bad.push(n + ' threw: ' + e.message.split('\n')[0]));
  console.log(`${ok.length} passed\n` + ok.map((x) => '  ok ' + x).join('\n') + (bad.length ? `\n${bad.length} FAILED\n` + bad.join('\n') : '\nno failures'));
  await b.close(); srv.close();
  if (bad.length) process.exitCode = 1;
});
