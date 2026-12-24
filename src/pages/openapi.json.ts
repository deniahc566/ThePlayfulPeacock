import type { APIRoute } from 'astro';
import { openapi } from '../agent/words';

export const GET: APIRoute = ({ url }) => Response.json(openapi((p) => new URL(p, url.origin).href));
