import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';

// The address people use. Search engines, share pictures and the files for assistants all build on it.
// Empty until the site has one. SITE_URL overrides it for a trial build.
const SITE = '';

export default defineConfig({
  site: process.env.SITE_URL || SITE || undefined,
  integrations: [preact()],
  i18n: { locales: ['en', 'vi'], defaultLocale: 'en' },
  devToolbar: { enabled: false },
});
