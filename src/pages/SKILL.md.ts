import type { APIRoute } from 'astro';
import { skill } from '../agent/words';

export const GET: APIRoute = ({ url }) => new Response(skill((p) => new URL(p, url.origin).href), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
