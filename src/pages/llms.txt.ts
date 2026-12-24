import type { APIRoute } from 'astro';
import { llms } from '../agent/words';

export const GET: APIRoute = ({ url }) => new Response(llms((p) => new URL(p, url.origin).href), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
