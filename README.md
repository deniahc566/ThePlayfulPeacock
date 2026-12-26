# The Playful Peacock

Drinking games for whoever's at the table, in English and Vietnamese. 52 games: 40 run on one phone that goes round the table, card and dice games included, and every one comes with full rules for playing with the real thing. Every game works without alcohol, and nothing here rewards drinking more.

A static site: Astro and Preact, no server code, no accounts, no cookies. Visits are counted with Cloudflare Web Analytics (`src/site/count.ts`). After the first visit the games work offline.

## Run it

Needs Node 22.19 or later.

```sh
npm ci
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm test           # rules, data and wording
npm run check      # types
npm run test:site  # plays the built site in a browser (needs Playwright)
```

## Where things are

| Folder | What it holds |
|---|---|
| `src/data/games` | One JSON file per game: rules in both languages, sources, players, time |
| `src/data/decks` | Questions and dares for the phone games |
| `src/engine` | The rules as plain functions, with no interface in them |
| `src/posters` | The 52 posters. Each one draws its game's rule |
| `src/play` | The playing screen. `motion.ts` says when things land |
| `src/play/sound` | Which move sounds like what, the sound engine and the player for the background music |
| `src/site`, `src/pages` | Home, catalogue, rule pages, last call, about, privacy |
| `src/door` | The age check |
| `src/agent` | Files and browser tools for AI assistants |
| `src/i18n` | All other wording, in both languages |
| `src/styles` | Colours, type and controls. See `docs/design-system.md` (in Vietnamese) |
| `scripts/sound` | Builds the sound effects in `src/assets/sounds`, and trims and levels the music in `src/assets/music` |
| `scripts/art` | Draws the logo and icons, photographs the share pictures, renders the wall on the home page |

To add a game, add its JSON file, choose its paper in `src/posters/ink.ts` and draw its poster in `src/posters/art.tsx`. Run `npm test` and `npm run build`, then `node scripts/art/share.cjs` for its share pictures. The page, site map and assistant files follow from the data.

`npm run decks` counts the cards in every deck and lists the ones that sound alike. The whole way of adding a game or writing cards is written down in `.claude/skills/them-tro-viet-the` (in Vietnamese).

## Search engines and AI assistants

Everything is built from the same data as the pages:

- `/sitemap.xml` and `/robots.txt`, language links between the English and Vietnamese pages, structured data on every game
- `/llms.txt`, `/llms-full.txt` and a Markdown copy of each rule page (`/games/kings-cup.md`)
- `/api/games.json`, `/api/games/{slug}.json` and `/openapi.json`
- `/SKILL.md`, for assistants that load skills
- Browser tools (WebMCP) to find a game, read its rules and open it

These need the site's address. It is the `SITE` constant in `astro.config.mjs`. If it is ever empty, every page asks search engines to leave it out.

## Put it online

Cloudflare Workers serves `dist/` as static files, set up in `wrangler.jsonc`. With this repository connected in Cloudflare (Workers & Pages, deploy command `npx wrangler deploy`), every push to `main` goes live. Wrangler builds the site itself before it uploads, so no separate build command is needed.

The site lives at https://theplayfulpeacock.app, set as a custom domain on the Worker in Cloudflare. The old workers.dev address sends people there. To move again, change `SITE`. In Cloudflare, keep "Block AI bots" off for the domain, otherwise assistants can't read any of the above.

## Licences of what's inside

Fonts: SIL Open Font License, with the licences beside the files. Posters, logo and the night wall were made for this site. Sounds: public domain (CC0) or made for this site, listed in `src/assets/sounds/CREDITS.md`. Background music: public domain (CC0), listed with its sources in `src/assets/music/CREDITS.md`.
