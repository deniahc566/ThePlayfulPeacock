// What a table would notice about the cards: too few, too alike, too bold too soon. Run it after changing src/data/decks: npm run decks
// "npm run decks -- paranoia" prints one deck in full, mildest first, for reading aloud.
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('../src/data/decks/', import.meta.url);
const decks = Object.fromEntries(readdirSync(dir).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, dir), 'utf8'))]));
const LIMITS = ['touch', 'flirt', 'ex', 'sex', 'perform', 'phone'];
const one = process.argv[2];

if (one) {
  const name = Object.keys(decks).find((d) => d.includes(one));
  if (!name) throw new Error(`No deck called ${one}. There are: ${Object.keys(decks).join(', ')}`);
  for (const c of [...decks[name]].sort((a, b) => (a.heat ?? 0) - (b.heat ?? 0))) {
    const picks = (l) => (c.picks ? ` (${c.picks.map((p) => p[l]).join(' / ')})` : '');
    console.log(`${c.id} ${c.heat ?? '-'} ${(c.tags ?? []).join(',') || '-'}${c.needs ? ` needs ${c.needs.join(',')}` : ''}${c.spare ? ' spare' : ''}\n   ${c.vi}${picks('vi')}\n   ${c.en}${picks('en')}`);
  }
  process.exit();
}

console.log('deck                   cards  heat 1/2/3  left with every private limit on');
for (const [name, cards] of Object.entries(decks)) {
  const heat = [1, 2, 3].map((h) => cards.filter((c) => c.heat === h).length);
  const left = cards.filter((c) => !c.tags?.some((t) => LIMITS.includes(t))).length;
  console.log(`${name.padEnd(22)} ${String(cards.length).padStart(5)}  ${(heat.some(Boolean) ? heat.join('/') : '-').padEnd(10)}  ${left}`);
}

// Two cards are alike when most of their words are the same, whichever decks they sit in.
const SMALL = new Set('the a an you your to of in on and or is it for with who one they their here someone somebody table bạn một là có không và thì của ở cho với đã đang ai cái này đó người nói làm chưa từng trong bàn gì mà mình họ tới'.split(' '));
const words = (s) => new Set(s.toLowerCase().normalize('NFC').replace(/\{\w\}/g, ' ').split(/[^\p{L}\p{N}]+/u).filter((w) => w && !SMALL.has(w)));
const all = Object.entries(decks).flatMap(([deck, cards]) => cards.filter((c) => c.en.length > 14).map((c) => ({ deck, c, en: words(c.en), vi: words(c.vi) })));
const same = (a, b) => { const both = [...a].filter((w) => b.has(w)).length; return both < 3 ? 0 : (2 * both) / (a.size + b.size); };
const alike = [];
all.forEach((x, i) => { for (const y of all.slice(i + 1)) { const s = Math.max(same(x.en, y.en), same(x.vi, y.vi)); if (s >= 0.7) alike.push([s, x, y]); } });
console.log(`\n${alike.length} pairs of cards that sound alike`);
for (const [s, x, y] of alike.sort((a, b) => b[0] - a[0])) console.log(`  ${Math.round(s * 100)}%  ${x.deck} ${x.c.id}: ${x.c.vi}\n        ${y.deck} ${y.c.id}: ${y.c.vi}`);

// A deck gets dull when card after card opens the same way.
console.log('\nopenings more than one card in six shares');
for (const [name, cards] of Object.entries(decks)) for (const l of ['en', 'vi']) {
  if (cards.length < 12) continue;
  const n = {};
  for (const c of cards) { const k = c[l].split(/\s+/).slice(0, 2).join(' ').toLowerCase(); n[k] = (n[k] ?? 0) + 1; }
  for (const [k, v] of Object.entries(n)) if (v / cards.length > 1 / 6) console.log(`  ${name} (${l}): "${k}" ${v} of ${cards.length}`);
}
