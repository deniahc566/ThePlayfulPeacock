# The Playful Peacock

Drinking games for whoever's at the table, in English and Vietnamese. 39 games: 19 run on one phone that goes round the table, 20 come with full rules for cards, dice, cups or bare hands. Every game works without alcohol, and nothing here rewards drinking more.

A static site: Astro and Preact, no server code, no accounts, no tracking. After the first visit the games work offline.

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
| `src/play` | The playing screen |
| `src/site`, `src/pages` | Home, catalogue, rule pages, last call, about, privacy |
| `src/door` | The age check |
| `src/agent` | Files and browser tools for AI assistants |
| `src/i18n` | All other wording, in both languages |
| `scripts/art` | Draws the roof sign, logo, icons and share pictures |

To add a game, add its JSON file and an emblem in `src/assets/emblems`, run `npm test`, then `node scripts/art/share.cjs` for its share pictures. The page, site map and assistant files follow from the data.

## Search engines and AI assistants

Everything is built from the same data as the pages:

- `/sitemap.xml` and `/robots.txt`, language links between the English and Vietnamese pages, structured data on every game
- `/llms.txt`, `/llms-full.txt` and a Markdown copy of each rule page (`/games/kings-cup.md`)
- `/api/games.json`, `/api/games/{slug}.json` and `/openapi.json`
- `/SKILL.md`, for assistants that load skills
- Browser tools (WebMCP) to find a game, read its rules and open it

These need the site's address. It is the `SITE` constant in `astro.config.mjs`. If it is ever empty, every page asks search engines to leave it out.

## Put it online

Cloudflare Workers serves `dist/` as static files, set up in `wrangler.jsonc`. With this repository connected in Cloudflare (Workers & Pages, build command `npm run build`, deploy command `npx wrangler deploy`), every push to `main` goes live.

If you add your own domain, change `SITE` to it, and in Cloudflare check that "Block AI bots" is off for the domain. Otherwise assistants can't read any of the above.

## Licences of what's inside

Fonts: SIL Open Font License. Coaster emblems: Fluent Emoji, MIT. Sounds: public domain (CC0), listed in `src/assets/sounds/CREDITS.md`.
