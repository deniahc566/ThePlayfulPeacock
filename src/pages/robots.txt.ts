import type { APIRoute } from 'astro';

/** One rule for everyone: search engines, answer engines and assistants may read all of it. */
export const GET: APIRoute = ({ site }) => new Response(site ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n` : 'User-agent: *\nAllow: /\n');
