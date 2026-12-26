// Tells Bing and the other IndexNow search engines which addresses to come and read. Google doesn't use it.
// Run it after new pages are live: node scripts/indexnow.mjs [/tet-games/ /vi/tet-games/ ...]. Without addresses it sends the whole site map.
// The key isn't a secret: the file with the same name in public/ shows that whoever sends the list runs the site.
const SITE = 'https://theplayfulpeacock.app';
const key = '65ee68600f95dfa5ec741889dd85798b';

const map = await (await fetch(`${SITE}/sitemap.xml`)).text();
const known = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const asked = process.argv.slice(2).map((p) => new URL(p, SITE).href);
const lost = asked.filter((u) => !known.includes(u));
if (lost.length) throw new Error(`Not in the live site map: ${lost.join(', ')}`);

const urlList = asked.length ? asked : known;
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList }),
});
console.log(res.status, res.statusText, `${urlList.length} addresses`);
// 200 is accepted, 202 is accepted with the key still to be checked.
if (!res.ok) process.exit(1);
