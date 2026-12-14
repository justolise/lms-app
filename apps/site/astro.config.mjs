import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const siteUrl = process.env.PUBLIC_SITE_URL?.trim();

export default defineConfig({
  output: 'static',
  ...(siteUrl ? { site: siteUrl } : {}),
  vite: {
    plugins: [tailwindcss()],
  },
});
