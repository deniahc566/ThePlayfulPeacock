import { describe, expect, it } from 'vitest';
import { gameMarkdown, llms, skill } from '../src/agent/words';
import { everything, onPhone } from '../src/data';
import { site, summary } from '../src/i18n/site';
import { pages } from '../src/i18n/pages';

const abs = (p: string) => `https://x.test${p}`;
describe('words about the games', () => {
  it('sum up every game in one paragraph, in both languages', () => {
    for (const g of everything)
      for (const lang of ['en', 'vi'] as const) {
        const s = summary(g, lang);
        expect(s.startsWith(g.name[lang])).toBe(true);
        expect(s).not.toMatch(/undefined|\s\s|\.\.|,\./);
        expect(s).toContain(String(g.maxPlayers));
      }
  });
  it('say "for 2 people" where there is only one size', () => {
    expect(summary(everything.find((g) => g.slug === 'five-ten-fifteen')!, 'en')).toContain('for 2 people');
  });
  it('keep titles short enough for a search result', () => {
    for (const g of everything) for (const lang of ['en', 'vi'] as const) expect(site[lang].pageTitle(g.name[lang], onPhone(g), g.called?.[lang]).length).toBeLessThanOrEqual(75);
  });
  it('give assistants the same rules as the page', () => {
    for (const g of everything) {
      const md = gameMarkdown(g, 'vi', abs);
      for (const r of [...g.steps, ...g.rules]) expect(md).toContain(r.vi);
    }
    expect(llms(abs)).toContain('works without alcohol');
    expect(skill(abs)).toContain('under age');
  });
  it('have every page in both languages, item for item', () => {
    expect(pages.vi.lastCall.list).toHaveLength(pages.en.lastCall.list.length);
    expect(pages.vi.privacy.on).toHaveLength(pages.en.privacy.on.length);
    expect(pages.vi.about.parts).toHaveLength(pages.en.about.parts.length);
    for (const k of ['five', 'others'] as const) expect(Object.keys(pages.vi.vietnam[k])).toEqual(Object.keys(pages.en.vietnam[k]));
    for (const k of ['five', 'others'] as const) expect(Object.keys(pages.vi.tet[k])).toEqual(Object.keys(pages.en.tet[k]));
    expect(pages.vi.tet.parts).toHaveLength(pages.en.tet.parts.length);
    for (const k of ['example', 'size', 'tips', 'lists', 'pairList', 'faq'] as const) expect(pages.vi.imposter[k]).toHaveLength(pages.en.imposter[k].length);
    expect(pages.vi.vietnam.parts).toHaveLength(pages.en.vietnam.parts.length);
    expect(site.vi.faq(49, 37)).toHaveLength(site.en.faq(49, 37).length);
  });
});
