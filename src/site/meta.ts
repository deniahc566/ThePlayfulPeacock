import { everything, onPhone, type GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { GUIDES, type GuideKey } from './Guide';
import { site, summary } from '../i18n/site';
import { playUrl, url } from './nav';

/** Structured data for search engines. Every fact here is also written on the page. */
export type Abs = (path: string) => string;
type Ld = Record<string, unknown>;

const house = (abs: Abs): Ld => ({ '@type': 'Organization', '@id': abs('/#house'), name: site.en.brand, url: abs('/'), logo: abs('/icon-512.png') });
const crumbs = (abs: Abs, list: [string, string][]): Ld => ({
  '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
const graph = (...nodes: Ld[]): Ld => ({ '@context': 'https://schema.org', '@graph': nodes });

export const homeLd = (lang: Lang, abs: Abs): Ld =>
  graph(
    house(abs),
    { '@type': 'WebSite', '@id': abs('/#site'), name: site.en.brand, alternateName: ['Playful Peacock', new URL(abs('/')).hostname], url: abs('/'), inLanguage: ['en', 'vi'], publisher: { '@id': abs('/#house') } },
    {
      '@type': 'WebApplication', name: site.en.brand, url: abs(url(lang)), description: site[lang].sub(everything.length), inLanguage: lang,
      applicationCategory: 'GameApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, publisher: { '@id': abs('/#house') },
    },
  );

export const catalogueLd = (lang: Lang, abs: Abs): Ld =>
  graph(
    {
      '@type': 'CollectionPage', name: site[lang].catTitle, url: abs(url(lang, 'games')), description: site[lang].catDesc, inLanguage: lang,
      mainEntity: { '@type': 'ItemList', numberOfItems: everything.length, itemListElement: everything.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name[lang], url: abs(url(lang, 'games', g.slug)) })) },
    },
    crumbs(abs, [[site[lang].home, url(lang)], [site[lang].games, url(lang, 'games')]]),
  );

export const guideLd = (of: GuideKey, lang: Lang, abs: Abs): Ld => {
  const t = pages[lang][of];
  const here = url(lang, GUIDES[of]);
  const five = Object.entries(t.five);
  return graph(
    {
      '@type': 'CollectionPage', name: t.h1, url: abs(here), description: t.desc, inLanguage: lang, publisher: { '@id': abs('/#house') },
      mainEntity: { '@type': 'ItemList', numberOfItems: five.length, itemListElement: five.map(([slug, [name]], i) => ({ '@type': 'ListItem', position: i + 1, name, url: abs(url(lang, 'games', slug)) })) },
    },
    house(abs),
    crumbs(abs, [[site[lang].home, url(lang)], [t.h1, here]]),
  );
};

export const imposterLd = (lang: Lang, abs: Abs): Ld => {
  const t = pages[lang].imposter;
  const here = url(lang, 'imposter-game');
  return graph(
    { '@type': 'WebPage', name: t.h1, url: abs(here), description: t.desc, inLanguage: lang, publisher: { '@id': abs('/#house') }, about: { '@id': abs(url(lang, 'games', 'the-informant')) + '#game' } },
    house(abs),
    crumbs(abs, [[site[lang].home, url(lang)], [t.h1, here]]),
  );
};

export const compareLd = (lang: Lang, abs: Abs): Ld => {
  const t = pages[lang].compare;
  const here = url(lang, 'compare');
  const n = everything.length;
  return graph(
    {
      '@type': 'CollectionPage', name: t.h1(n), url: abs(here), description: t.desc, inLanguage: lang, publisher: { '@id': abs('/#house') },
      mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListElement: everything.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name[lang], url: abs(url(lang, 'games', g.slug)) })) },
    },
    house(abs),
    crumbs(abs, [[site[lang].home, url(lang)], [site[lang].games, url(lang, 'games')], [t.h1(n), here]]),
  );
};

export const gameLd = (g: GameInfo, lang: Lang, abs: Abs): Ld =>
  graph(
    {
      '@type': 'Game', '@id': abs(url(lang, 'games', g.slug)) + '#game', name: g.name[lang], ...(g.aka.length ? { alternateName: g.aka } : {}),
      url: abs(url(lang, 'games', g.slug)), description: summary(g, lang), inLanguage: lang, isAccessibleForFree: true, typicalAgeRange: '18-',
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: g.minPlayers, maxValue: g.maxPlayers }, timeRequired: `PT${g.minutes}M`,
      ...(g.props.length ? { gameItem: g.props.map((p) => ({ '@type': 'Thing', name: p[lang] })) } : {}),
      image: abs(shareImage(lang, g.slug)), citation: g.sources, publisher: { '@id': abs('/#house') },
      ...(onPhone(g) ? { potentialAction: { '@type': 'PlayAction', target: abs(playUrl(lang, g.slug)) } } : {}),
    },
    house(abs),
    crumbs(abs, [[site[lang].home, url(lang)], [site[lang].games, url(lang, 'games')], [g.name[lang], url(lang, 'games', g.slug)]]),
  );

export const shareImage = (lang: Lang, slug = 'home'): string => `/share/${slug}-${lang}.jpg`;
