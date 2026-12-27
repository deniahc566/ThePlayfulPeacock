import type { APIRoute } from 'astro';
import { everything } from '../data';
import { url } from '../site/nav';

/** Every page twice, each naming the other language. */
export const GET: APIRoute = ({ site, url: here }) => {
  const abs = (p: string) => new URL(p, site ?? here.origin).href;
  const paths = [[], ['games'], ...everything.map((g) => ['games', g.slug]), ['vietnamese-drinking-games'], ['tet-games'], ['drinking-games-for-two'], ['no-equipment-drinking-games'], ['imposter-game'], ['compare'], ['last-call'], ['about'], ['privacy']];
  const twins = (p: string[]) => (['en', 'vi'] as const).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(url(l, ...p))}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${abs(url('en', ...p))}"/>`;
  const rows = paths.flatMap((p) => (['en', 'vi'] as const).map((l) => `<url><loc>${abs(url(l, ...p))}</loc>${twins(p)}</url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
