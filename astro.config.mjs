import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { codeFrame } from './src/lib/code-frame.mjs';

// The address of the blog. Change it here, or set SITE_URL and BASE_PATH when building.
// BASE_PATH is only needed without your own domain, for example "/next-stop".
const site = process.env.SITE_URL || 'https://blogs.sourabhsomani.com';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [mdx()],
  build: { inlineStylesheets: 'auto' },
  markdown: {
    shikiConfig: { theme: 'github-dark-high-contrast', transformers: [codeFrame()] },
  },
  vite: { build: { modulePreload: false, chunkSizeWarningLimit: 900 } },
});
