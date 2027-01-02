import { z } from 'zod';

const text = z.object({ en: z.string().min(1), vi: z.string().min(1) }).strict();

export const gameSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    name: text,
    /** The other name people look it up by, where one language needs it. Shown under the name and in the page title. */
    called: text.partial().strict().optional(),
    room: z.enum(['bar', 'card-room', 'back-room']),
    /** The kind of game, which is how people look for one. */
    mood: z.enum(['talk', 'luck', 'bluff', 'quick']),
    hook: text,
    minPlayers: z.number().int().min(1),
    maxPlayers: z.number().int().max(20),
    /** What the real thing is played with. Card and dice games may run on the phone as well, see `play`. */
    kit: z.enum(['phone', 'cards', 'dice', 'cups', 'hands']),
    aka: z.array(z.string()),
    props: z.array(text),
    minutes: z.number().int().positive(),
    /** How bold it gets, 1-5. Separate from how much is drunk. */
    spice: z.number().int().min(1).max(5),
    /** 0 = no drinking in the rules, 3 = the most this site allows. */
    drinkLevel: z.number().int().min(0).max(3),
    alcoholFree: z.boolean(),
    play: z.enum(['one-phone', 'many-phones', 'rules-only']),
    steps: z.array(text).length(3),
    /** One rule per card, die or number, for games that are a list. */
    table: z.array(z.object({ on: z.string().max(3), en: z.string().min(1).max(110), vi: z.string().min(1).max(110) }).strict()).optional(),
    rules: z.array(text).min(1),
    /** One round told from start to finish. */
    example: text.optional(),
    /** Worked out from the rules above, so change them together. tests/odds.test.ts counts them again. */
    odds: z.array(text).min(1).optional(),
    /** Where sources or regions disagree. */
    variants: z.array(text).optional(),
    /** What this site changed from the usual game, and why. */
    changed: text.optional(),
    sources: z.array(z.url()).min(1),
    /** Rules checked against a full source, or original to this site. */
    verified: z.boolean(),
    /** For the team, never shown to players. */
    note: z.string().optional(),
  })
  .strict()
  .refine((g) => g.minPlayers <= g.maxPlayers, 'minPlayers is above maxPlayers')
  .refine((g) => g.kit !== 'phone' || g.play === 'one-phone', 'a game whose only kit is the phone has to run on it')
  .refine((g) => g.alcoholFree, 'every game needs an alcohol-free way to play')
  .refine((g) => (g.room === 'back-room') === g.spice >= 4, 'levels 4-5, and only those, belong in the back room');

export const deckSchema = z
  .array(
    z
      .object({
        id: z.string(),
        en: z.string().min(1).max(140),
        vi: z.string().min(1).max(140),
        or: text.optional(),
        deed: text.optional(),
        short: text.optional(),
        kind: z.enum(['place', 'food', 'thing', 'job', 'animal', 'occasion']).optional(),
        tags: z.array(z.enum(['touch', 'flirt', 'ex', 'sex', 'perform', 'phone'])).optional(),
        needs: z.array(z.enum(['grope', 'kiss', 'strip'])).min(1).optional(),
        spare: z.literal(true).optional(),
        heat: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
        picks: z.tuple([text, text]).optional(),
        answers: z.array(text).min(3).max(4).optional(),
        then: text.optional(),
        levels: z.tuple([text, text, text]).optional(),
        turns: z.literal(true).optional(),
        home: z.literal(true).optional(),
        after: text.optional(),
        none: text.optional(),
      })
      .strict(),
  )
  .refine((d) => new Set(d.map((p) => p.id)).size === d.length, 'duplicate prompt id');

const band = z.number().int().min(0).max(3);
/** What the home page needs to put the easy games in order. See order.ts. */
export const orderSchema = z.record(
  z.string(),
  z.object({ easy: band, best: z.tuple([z.number().int(), z.number().int()]).refine(([a, b]) => a <= b), known: z.object({ VN: band, KR: band, JP: band, CN: band, EN: band, DE: band }).strict(), tet: z.literal(true).optional() }).strict(),
);
