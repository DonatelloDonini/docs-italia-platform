/**
 * Ricerca della piattaforma attuale (/search/?q=…&project=<documento>) verso
 * quella del sito.
 */
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ url, redirect }) => {
  const q = new URLSearchParams();
  q.set('q', url.searchParams.get('q') ?? '');
  const project = url.searchParams.get('project');
  if (project) q.set('document', project);
  return redirect(`/ricerca?${q}`, 301);
};
