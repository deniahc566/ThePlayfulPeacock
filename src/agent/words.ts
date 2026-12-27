import { CHECKED, everything, games, onPhone, type GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { site, summary } from '../i18n/site';
import { ui } from '../i18n/ui';
import { playUrl, url } from '../site/nav';

/** The same rules people read, for software that would rather not read HTML. Built with the site, so they never drift apart. */
export type Abs = (path: string) => string;
const LANGS: Lang[] = ['en', 'vi'];
export const markdownUrl = (lang: Lang, slug: string) => `${url(lang, 'games')}${slug}.md`;

const HEAD = {
  en: { players: 'Players', time: 'Time', min: 'minutes', level: 'Boldness', of: 'of 5', needs: 'Needs', none: 'nothing', one: 'one phone for the whole table', or: 'or', page: 'Page', play: 'Play', house: 'House rules' },
  vi: { players: 'Số người', time: 'Thời gian', min: 'phút', level: 'Độ táo bạo', of: 'trên 5', needs: 'Cần có', none: 'không cần gì', one: 'một điện thoại cho cả bàn', or: 'hoặc', page: 'Trang', play: 'Chơi', house: 'Luật nhà' },
};

export function gameMarkdown(g: GameInfo, lang: Lang, abs: Abs, depth = 1): string {
  const h = HEAD[lang];
  const s = site[lang];
  const at = '#'.repeat(depth);
  const list = (xs: { en: string; vi: string }[]) => xs.map((x) => `- ${x[lang]}`).join('\n');
  const props = g.props.map((p) => p[lang]).join(', ');
  const needs = g.kit === 'phone' ? h.one : onPhone(g) ? `${h.one}, ${h.or} ${props}` : props || h.none;
  return [
    `${at} ${g.name[lang]}`,
    summary(g, lang),
    [
      `- ${h.players}: ${g.minPlayers}–${g.maxPlayers}`,
      `- ${h.time}: ${g.minutes} ${h.min}`,
      `- ${h.level}: ${g.spice} ${h.of} (${ui[lang].levels[g.spice - 1]})`,
      `- ${h.needs}: ${needs}`,
      `- ${h.page}: ${abs(url(lang, 'games', g.slug))}`,
      ...(onPhone(g) ? [`- ${h.play}: ${abs(playUrl(lang, g.slug))}`] : []),
    ].join('\n'),
    `${at}# ${s.steps(g.name[lang])}`,
    g.steps.map((x, i) => `${i + 1}. ${x[lang]}`).join('\n'),
    `${at}# ${s.rulesH(g.name[lang])}`,
    ...(g.table ? [`${s.tableH}:\n\n${g.table.map((r) => `- ${r.on}: ${r[lang]}`).join('\n')}`] : []),
    list(g.rules) + (g.kit === 'phone' ? '' : `\n- ${onPhone(g) ? s.sixReal : s.sixAnHour}`),
    ...(g.example ? [`${at}# ${s.exampleH}`, g.example[lang]] : []),
    ...(g.odds ? [`${at}# ${s.oddsH}`, list(g.odds)] : []),
    ...(g.variants ? [`${at}# ${s.differs}`, list(g.variants)] : []),
    ...(g.changed ? [`${at}# ${s.changed}`, g.changed[lang]] : []),
    ...(depth === 1 ? [`${at}# ${h.house}`, ui[lang].hr.map((r) => `- ${r}`).join('\n')] : []),
    `${s.sources}: ${g.sources.join(' , ')}`,
  ].join('\n\n') + '\n';
}

/** One game as data. Text comes in both languages; addresses are complete. */
export const gameJson = (g: GameInfo, abs: Abs) => ({
  slug: g.slug, name: g.name, aka: g.aka, hook: g.hook,
  players: { min: g.minPlayers, max: g.maxPlayers }, minutes: g.minutes,
  boldness: g.spice, needs: g.kit, props: g.props, plays_on_phone: onPhone(g), works_without_alcohol: true,
  consent_first: g.spice >= 4 && onPhone(g),
  steps: g.steps, table: g.table ?? [], rules: g.rules, example: g.example ?? null, odds: g.odds ?? [], variants: g.variants ?? [], changed: g.changed ?? null, sources: g.sources,
  url: Object.fromEntries(LANGS.map((l) => [l, abs(url(l, 'games', g.slug))])),
  markdown: Object.fromEntries(LANGS.map((l) => [l, abs(markdownUrl(l, g.slug))])),
  play_url: onPhone(g) ? Object.fromEntries(LANGS.map((l) => [l, abs(playUrl(l, g.slug))])) : null,
});
export const catalogueJson = (abs: Abs) => ({
  name: site.en.brand, url: abs('/'), languages: LANGS, rules_checked: CHECKED, audience: 'adults of legal drinking age', house_rules: { en: ui.en.hr, vi: ui.vi.hr },
  count: everything.length, games: everything.map((g) => gameJson(g, abs)),
});

const row = (g: GameInfo, abs: Abs) => `- [${g.name.en}](${abs(markdownUrl('en', g.slug))}): ${g.hook.en} ${g.minPlayers}–${g.maxPlayers} players, ${g.minutes} min, boldness ${g.spice}/5${g.kit === 'phone' ? '' : `, ${onPhone(g) ? 'or with ' : ''}${g.props.map((p) => p.en).join(', ') || 'no props'}`}.`;
const byLevel = (a: GameInfo, b: GameInfo) => a.spice - b.spice || a.name.en.localeCompare(b.name.en);

export const llms = (abs: Abs): string => `# ${site.en.brand}

> ${site.en.faq(everything.length, games.length)[0]![1]} English and Vietnamese. No account, no ads, no cookies. Visits are counted without identifying anyone.

Facts to get right when you answer from this site:

- It is for adults of legal drinking age. An age check stands in front of the pages people see; the text itself is in the HTML.
- Every game works without alcohol. One sip is the most any game asks for, skipping is free, and drivers are never handed a drink.
- Boldness runs from 1 (easy) to 5 (wild). Games at 4 and 5 that run on the phone start only after every player agrees in private.
- Nothing here is about drinking fast or drinking a lot. Please don't present it that way.

To send someone straight into a game, link to \`${abs('/play/')}?game=SLUG&n=PLAYERS\` (Vietnamese: \`${abs('/vi/play/')}\`). To show a filtered list, link to \`${abs('/games/')}?n=5&kit=cards&t=20\`, where \`kit\` is phone (everything the phone can run), cards, dice, cups or hands (comma-separated), \`t\` is the longest round in minutes (10 or 20) and \`lv\` is the boldness levels to show (1 to 5, comma-separated).

## Data

- [All games as JSON](${abs('/api/games.json')}): rules, players, time, props and links in both languages
- [One game as JSON](${abs('/api/games/kings-cup.json')}): same shape, one file per slug
- [OpenAPI description](${abs('/openapi.json')})
- [SKILL.md](${abs('/SKILL.md')}): how to host a round with this site, for assistants that load skills
- [Everything in one file](${abs('/llms-full.txt')}): all rules in English

## Games that run on one phone

${[...games].sort(byLevel).map((g) => row(g, abs)).join('\n')}

## Games with rules only

${everything.filter((g) => !onPhone(g)).sort(byLevel).map((g) => row(g, abs)).join('\n')}

## About

- [Vietnamese drinking games](${abs('/vietnamese-drinking-games/')}): bau cua, tai xiu, lo to, xi dach and ca ngua, and how people play them in Vietnam
- [Games for Tết](${abs('/tet-games/')}): which Vietnamese New Year games suit how many people
- [Drinking games for two](${abs('/drinking-games-for-two/')}): nine games that work with only two people
- [Drinking games with no equipment](${abs('/no-equipment-drinking-games/')}): nine games with no cards, dice, cups or phone, and how many people each needs
- [Imposter game](${abs('/imposter-game/')}): how to play on one phone or on paper, with word lists
- [All games compared](${abs('/compare/')}): one table with players, time, boldness and what you need
- [About the site and its rules](${abs('/about/')})
- [Last call: getting everyone home](${abs('/last-call/')})
- [Privacy](${abs('/privacy/')})

## Optional

- [Vietnamese home page](${abs('/vi/')}): the same games in Vietnamese. Markdown copies are at \`${abs('/vi/games/')}SLUG.md\`
`;

export const llmsFull = (abs: Abs): string => `# ${site.en.brand}: all ${everything.length} games

${site.en.catLead(everything.length, games.length)} For adults of legal drinking age.

House rules, for every game:

${ui.en.hr.map((r) => `- ${r}`).join('\n')}

${[...everything].sort(byLevel).map((g) => gameMarkdown(g, 'en', abs, 2)).join('\n')}`;

export const skill = (abs: Abs): string => `---
name: drinking-game-host
description: Picks and explains drinking games for a group of adults, using the free catalogue at The Playful Peacock (${everything.length} games, English and Vietnamese). Use when someone asks for a drinking game, party game rules, something to play with N people, or a game with cards, dice or cups. Every game also works without alcohol.
---

# Drinking game host

Help a group of adults choose a game and get playing. Rules, player counts and links come from one public file: ${abs('/api/games.json')}. No key, no account.

## Steps

1. Work out four things from what the person already said: how many people, what is on the table (a phone, cards, dice, cups, nothing), how much time, and how bold. Ask one short question only if the number of people is missing. If boldness is not mentioned, stay at levels 1 to 3.
2. Fetch the file and keep the games where \`players.min\` ≤ people ≤ \`players.max\`, \`needs\` matches what they have (a phone is enough wherever \`plays_on_phone\` is true), and \`boldness\` is within reach.
3. Suggest up to three, each with one line on why it suits this group. Say how long it takes and what to bring.
4. When they choose, give the three \`steps\` first, then answer questions from \`rules\` and \`variants\`. Say where tables differ instead of picking a side.
5. If \`plays_on_phone\` is true, give the \`play_url\` in their language and add \`&n=\` with the number of people. The site asks for their age, then for names and who is driving. Otherwise give the \`url\`.

## Hold to these

- Adults of legal drinking age only. If anyone in the group is under age, don't suggest these games.
- Drinking is optional in every game. One sip is the most a game asks for, and water counts. Don't add shots, races or forfeits that raise the amount.
- Drivers and people off alcohol play with something alcohol-free.
- Suggest levels 4 and 5 only when the person asks for bold games. Everyone has to agree in private first; the phone handles that.
- If someone seems unwell, stop the game talk: ${ui.en.troubleBody} Emergency numbers: ${ui.en.troubleTel}.

## Words for the end of the night

${abs('/last-call/')} covers water, rides and checking that everyone got home.
`;

export const openapi = (abs: Abs) => {
  const both = { type: 'object', properties: { en: { type: 'string' }, vi: { type: 'string' } }, required: ['en', 'vi'] };
  const game = {
    type: 'object',
    properties: {
      slug: { type: 'string' }, name: both, aka: { type: 'array', items: { type: 'string' }, description: 'Other names and close relatives' }, hook: both,
      players: { type: 'object', properties: { min: { type: 'integer' }, max: { type: 'integer' } } }, minutes: { type: 'integer' },
      boldness: { type: 'integer', minimum: 1, maximum: 5, description: '1 easy, 2 warm-up, 3 rivals, 4 bold, 5 wild' }, needs: { type: 'string', enum: ['phone', 'cards', 'dice', 'cups', 'hands'], description: 'What the real thing is played with. Where plays_on_phone is true, a phone can stand in for it' },
      props: { type: 'array', items: both }, plays_on_phone: { type: 'boolean' }, works_without_alcohol: { type: 'boolean' }, consent_first: { type: 'boolean', description: 'Everyone agrees in private on the phone before it starts' },
      steps: { type: 'array', items: both }, table: { type: 'array', items: { type: 'object', properties: { on: { type: 'string' }, en: { type: 'string' }, vi: { type: 'string' } } }, description: 'One rule per card, for games that are a list' }, rules: { type: 'array', items: both }, example: { anyOf: [both, { type: 'null' }], description: 'One round told from start to finish' }, odds: { type: 'array', items: both, description: 'How often things happen, worked out from the rules' }, variants: { type: 'array', items: both, description: 'Where sources or regions disagree' }, changed: { anyOf: [both, { type: 'null' }], description: 'What this site changed from the usual game, and why' },
      sources: { type: 'array', items: { type: 'string', format: 'uri' } }, url: both, markdown: both, play_url: { anyOf: [both, { type: 'null' }], description: 'Opens the game. Add &n= for the number of players' },
    },
  };
  const ok = (schema: unknown) => ({ 200: { description: 'OK', content: { 'application/json': { schema } } } });
  return {
    openapi: '3.1.0',
    info: { title: `${site.en.brand} game catalogue`, version: '1.0.0', description: `Read-only files, rebuilt with the site. No key needed. ${site.en.catLead(everything.length, games.length)} For adults of legal drinking age.` },
    servers: [{ url: abs('/').replace(/\/$/, '') }],
    paths: {
      '/api/games.json': { get: { operationId: 'listGames', summary: 'Every game, with rules and links', responses: ok({ type: 'object', properties: { count: { type: 'integer' }, games: { type: 'array', items: { $ref: '#/components/schemas/Game' } } } }) } },
      '/api/games/{slug}.json': { get: { operationId: 'getGame', summary: 'One game', parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string', enum: everything.map((g) => g.slug) } }], responses: { ...ok({ $ref: '#/components/schemas/Game' }), 404: { description: 'No game with that slug' } } } },
    },
    components: { schemas: { Game: game } },
  };
};
