/**
 * robots.txt: tutto indicizzabile tranne la ricerca, con la sitemap. Con
 * NOINDEX=1 (istanza di prova, prima del passaggio del dominio) esclude tutto.
 */
import type { APIRoute } from 'astro';
import { siteOrigin } from '../lib/api';
import { noindex } from '../middleware';

export const GET: APIRoute = ({ url }) =>
  new Response(noindex() ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /ricerca\n\nSitemap: ${siteOrigin(url)}/sitemap.xml\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
