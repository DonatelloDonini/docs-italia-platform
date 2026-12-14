/**
 * Istanza di prova fuori dai motori di ricerca (todo.md, 0.3, C3): con
 * NOINDEX=1 ogni risposta del sito porta X-Robots-Tag: noindex, e robots.txt
 * esclude tutto. Si toglie al passaggio del dominio (G4).
 */
import type { MiddlewareHandler } from 'astro';

export const noindex = () => process.env.NOINDEX === '1';

export const onRequest: MiddlewareHandler = async (_ctx, next) => {
  const res = await next();
  if (noindex()) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
};
