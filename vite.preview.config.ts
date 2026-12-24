// Builds preview/index.html: the whole play screen in one file, for reviewing without a server.
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: 'scripts/preview',
  plugins: [preact(), viteSingleFile()],
  build: { outDir: '../../preview', emptyOutDir: true, assetsInlineLimit: 1e8 },
});
