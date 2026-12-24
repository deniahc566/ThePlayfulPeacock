import type { APIRoute } from 'astro';
import { gameMarkdown } from '../../../agent/words';
import { everything, type GameInfo } from '../../../data';

export const getStaticPaths = () => everything.map((g) => ({ params: { slug: g.slug }, props: { g } }));
export const GET: APIRoute<{ g: GameInfo }> = ({ props, url }) => new Response(gameMarkdown(props.g, 'vi', (p) => new URL(p, url.origin).href), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
