import type { APIRoute } from 'astro';
import { gameJson } from '../../../agent/words';
import { everything, type GameInfo } from '../../../data';

export const getStaticPaths = () => everything.map((g) => ({ params: { slug: g.slug }, props: { g } }));
export const GET: APIRoute<{ g: GameInfo }> = ({ props, url }) => Response.json(gameJson(props.g, (p) => new URL(p, url.origin).href));
