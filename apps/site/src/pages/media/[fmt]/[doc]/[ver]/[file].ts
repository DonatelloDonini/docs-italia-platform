/**
 * File dei download della piattaforma attuale, dove rimandano i vecchi URL
 * /projects/<documento>/downloads/<formato>/<versione>/:
 *   /media/<pdf|epub|htmlzip>/<documento>/<versione>/<documento>.<estensione>
 * Sono linkati direttamente da altri siti: tornano al download della versione.
 */
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ params, redirect }) => {
  const { fmt, doc, ver } = params as Record<string, string>;
  if (!['pdf', 'epub', 'htmlzip'].includes(fmt)) return new Response('Non trovato', { status: 404 });
  return redirect(`/projects/${doc}/downloads/${fmt}/${ver}/`, 301);
};
