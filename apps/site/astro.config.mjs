// Sito pubblico di Docs Italia: rendering lato server sopra le API dell'istanza.
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';
import { existsSync, readFileSync } from 'node:fs';

// redirect dei vecchi URL che dipendono dal documento (/projects/…, /docs/…),
// generati dall'inventario con scripts/redirect.ts
const redirectsFile = new URL('../../data/redirects.json', import.meta.url);
const redirects = existsSync(redirectsFile) ? JSON.parse(readFileSync(redirectsFile, 'utf8')) : {};

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  // gli URL dei documenti finiscono in ".html" o in "/": niente barra aggiunta o tolta
  trailingSlash: 'ignore',
  redirects,
  server: { host: process.env.HOST ?? '127.0.0.1', port: Number(process.env.PORT ?? 4321) },
  vite: { plugins: [tailwindcss()] },
});
