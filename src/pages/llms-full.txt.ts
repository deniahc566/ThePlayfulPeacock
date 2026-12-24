import type { APIRoute } from 'astro';
import { llmsFull } from '../agent/words';

export const GET: APIRoute = ({ url }) => new Response(llmsFull((p) => new URL(p, url.origin).href), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
