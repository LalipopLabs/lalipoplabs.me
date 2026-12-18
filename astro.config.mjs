import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// LalipopLabs — lalipoplabs.me
// Static output for Cloudflare Pages (MPA, no SPA router).
export default defineConfig({
  site: 'https://lalipoplabs.me',
  output: 'static',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      chunkSizeWarningLimit: 1100,
    },
  },
});
