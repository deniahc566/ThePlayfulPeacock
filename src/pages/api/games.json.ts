import type { APIRoute } from 'astro';
import { catalogueJson } from '../../agent/words';

export const GET: APIRoute = ({ url }) => Response.json(catalogueJson((p) => new URL(p, url.origin).href));
