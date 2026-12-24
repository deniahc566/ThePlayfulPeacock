import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deckSchema, gameSchema } from '../src/data/schema';

const read = (dir: string) =>
  readdirSync(new URL(`../src/data/${dir}/`, import.meta.url)).map(
    (f) => [f, JSON.parse(readFileSync(new URL(`../src/data/${dir}/${f}`, import.meta.url), 'utf8'))] as const,
  );

/** Wording this site never uses as an instruction. Rules may name a thing to say it is not played here. */
const BANNED =
  /\b(chug|down it|bottoms up|finish your (drink|glass)|shotgun|strip|naked|cigar(ette)?s?|post (it|this)|100%)\b|uống cạn|cạn ly|trăm phần trăm|cởi|khỏa thân|thuốc lá|đăng story/iu;

describe('game files', () => {
  it.each(read('games'))('%s matches the schema and its file name', (file, json) => {
    expect(gameSchema.parse(json).slug + '.json').toBe(file);
  });
  it.each(read('games'))('%s stays within the content rules', (_f, json) => {
    expect(JSON.stringify(json)).not.toMatch(BANNED);
  });
});

describe('decks', () => {
  it.each(read('decks'))('%s matches the schema', (_f, json) => {
    deckSchema.parse(json);
  });
  it.each(read('decks'))('%s stays within the content rules', (_f, json) => {
    expect(JSON.stringify(json)).not.toMatch(BANNED);
  });
});
