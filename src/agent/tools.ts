import { url, playUrl } from '../site/nav';

/**
 * Tools for assistants built into the browser (WebMCP, webmachinelearning.github.io/webmcp, December 2026 draft).
 * They read the public catalogue and open pages. Nothing else on this site can be operated through them,
 * and opening a game still goes through the age check and the coat check.
 */
interface Listed {
  slug: string; name: { en: string; vi: string }; hook: { en: string; vi: string }; players: { min: number; max: number };
  minutes: number; boldness: number; needs: string; props: { en: string; vi: string }[]; plays_on_phone: boolean; url: { en: string; vi: string };
  steps: { en: string; vi: string }[]; rules: { en: string; vi: string }[]; variants: { en: string; vi: string }[]; changed: { en: string; vi: string } | null;
}
type Lang = 'en' | 'vi';
interface Tool { name: string; title: string; description: string; inputSchema: object; outputSchema: object; effect: 'none' | 'modifies'; execute: (input: never) => Promise<unknown> }

const KITS = ['phone', 'cards', 'dice', 'cups', 'hands'];
let list: Promise<Listed[]> | undefined;
const games = () => (list ??= fetch('/api/games.json').then((r) => r.json()).then((x: { games: Listed[] }) => x.games));
const langOf = (x: unknown): Lang => (x === 'vi' || x === 'en' ? x : document.documentElement.lang === 'vi' ? 'vi' : 'en');
const find = async (slug: unknown) => {
  const g = (await games()).find((x) => x.slug === slug);
  if (!g) throw new Error(`No game called "${String(slug)}". Use find_games to get the slugs.`);
  return g;
};
const language = { type: 'string', enum: ['en', 'vi'], description: 'Defaults to the language of the page.' };
const slug = { type: 'string', description: 'The slug from find_games, such as "kings-cup".' };

export const TOOLS: Tool[] = [
  {
    name: 'find_games', title: 'Find a drinking game', effect: 'none',
    description: 'Lists drinking games that fit a group of adults, by number of players, what they have, time and boldness. Every game also works without alcohol. Games above boldness 3 are only listed when max_boldness asks for them.',
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: {
        players: { type: 'integer', minimum: 2, maximum: 20 }, have: { type: 'array', items: { type: 'string', enum: KITS }, description: 'What is on the table. "hands" means nothing needed. "phone" finds everything the phone can run, card and dice games included.' },
        max_minutes: { type: 'integer', minimum: 5 }, max_boldness: { type: 'integer', minimum: 1, maximum: 5, description: '1 easy to 5 wild. Defaults to 3.' }, language,
      },
    },
    outputSchema: { type: 'object', properties: { count: { type: 'integer' }, games: { type: 'array', items: { type: 'object' } } }, required: ['count', 'games'] },
    execute: async (i: { players?: number; have?: string[]; max_minutes?: number; max_boldness?: number; language?: string }) => {
      const l = langOf(i.language);
      const hit = (await games()).filter((g) => (!i.players || (i.players >= g.players.min && i.players <= g.players.max)) && (!i.have?.length || i.have.includes(g.needs) || (i.have.includes('phone') && g.plays_on_phone)) && (!i.max_minutes || g.minutes <= i.max_minutes) && g.boldness <= (i.max_boldness ?? 3));
      return { count: hit.length, games: hit.map((g) => ({ slug: g.slug, name: g.name[l], hook: g.hook[l], players: g.players, minutes: g.minutes, boldness: g.boldness, needs: g.props.map((p) => p[l]).join(', ') || g.needs, plays_on_phone: g.plays_on_phone, url: g.url[l] })) };
    },
  },
  {
    name: 'get_game_rules', title: 'Read the rules', effect: 'none',
    description: 'Returns the steps, rules, regional differences and house changes for one drinking game.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { slug, language }, required: ['slug'] },
    outputSchema: { type: 'object', properties: { name: { type: 'string' }, steps: { type: 'array', items: { type: 'string' } }, rules: { type: 'array', items: { type: 'string' } } }, required: ['name', 'steps', 'rules'] },
    execute: async (i: { slug: string; language?: string }) => {
      const l = langOf(i.language);
      const g = await find(i.slug);
      const say = (xs: { en: string; vi: string }[]) => xs.map((x) => x[l]);
      return { name: g.name[l], players: g.players, minutes: g.minutes, boldness: g.boldness, steps: say(g.steps), rules: say(g.rules), variants: say(g.variants), changed: g.changed?.[l] ?? null, url: g.url[l] };
    },
  },
  {
    name: 'open_game', title: 'Open a game', effect: 'modifies',
    description: 'Leaves this page and opens a game: the playing screen if it runs on the phone, otherwise its rules. The people at the table still confirm their age, names and who is driving.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { slug, players: { type: 'integer', minimum: 2, maximum: 20 }, language }, required: ['slug'] },
    outputSchema: { type: 'object', properties: { opening: { type: 'string' } }, required: ['opening'] },
    execute: async (i: { slug: string; players?: number; language?: string }) => {
      const l = langOf(i.language);
      const g = await find(i.slug);
      const to = g.plays_on_phone ? playUrl(l, g.slug, i.players) : url(l, 'games', g.slug);
      setTimeout(() => location.assign(to), 50);
      return { opening: new URL(to, location.origin).href };
    },
  },
];

interface Manager { registerTool: (tool: object) => unknown; waitForToolsUntil?: (p: Promise<unknown>) => void }
export function offerTools(): void {
  const now = (window as { toolManager?: Manager }).toolManager;
  // Browsers from the earlier trials still use this name and a flatter shape.
  const before = (document as { modelContext?: Manager }).modelContext;
  const add = (t: Tool) =>
    now
      ? now.registerTool({ name: t.name, execute: t.execute, naturalLanguageProperties: { title: t.title, description: t.description, inputSchema: t.inputSchema, outputSchema: t.outputSchema, annotations: { effectHint: t.effect, outputTrustHint: 'trusted', audienceHint: 'user' } } })
      : before!.registerTool({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, execute: t.execute });
  if (!now && !before) return;
  const all = Promise.allSettled(TOOLS.map(async (t) => add(t)));
  now?.waitForToolsUntil?.(all);
}
