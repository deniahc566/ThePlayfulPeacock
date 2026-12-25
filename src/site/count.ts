/**
 * Counts visits with Cloudflare Web Analytics: no cookies, and nothing after "?" or "#" in an address is sent.
 * The token is not a secret, every visitor's browser gets it. Copy it from the dashboard: Web Analytics, Manage site.
 * Leave it empty and nothing is counted. The privacy page says what is counted, so change both together.
 */
export const COUNT_TOKEN = 'f8968dadb6824899b93a3a6c3bacec5f';
