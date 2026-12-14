/**
 * Redirect dai vecchi URL che il sito non serve già così come sono (todo.md, E3 e D5).
 *
 * Il sito usa gli stessi URL di docs.italia.it per publisher, progetti, documenti,
 * versioni, pagine, immagini e download: quelli non hanno bisogno di regole.
 * Restano due forme che dipendono dal documento, scritte qui nel formato di
 * `redirects` di Astro (astro.config.mjs le carica da data/redirects.json):
 *   /projects/<documento>/                  pagina del progetto in Read the Docs
 *   /docs/<documento>/<lingua>/<versione>/… i 25 documenti fuori da publisher e progetto (D5),
 *                                           portati sotto publisher e progetto di italia-conf.
 *                                           Quelli senza publisher non sono in nessun italia-conf
 *                                           perché non vanno pubblicati: nessuna regola (rispondono 404)
 * Le regole che non dipendono dal documento stanno nel codice del sito:
 * /media/… (file dei download), search.html e /search/ (verso /ricerca).
 *
 * Uso: bun scripts/redirect.ts [--out ../../data/redirects.json] [inventario.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' } } });
const OUT = values.out ?? '../../data/redirects.json';
const inventory = JSON.parse(readFileSync(positionals[0] ?? '../../inventario/docs-italia-api-snapshot.json', 'utf8'));

const path = (u?: string) => (u ? new URL(u).pathname.replace(/\/$/, '') : null);
const redirects: Record<string, string> = {};
const excluded: string[] = [];

for (const d of [...inventory].sort((a, b) => a.slug.localeCompare(b.slug))) {
  const parts = new URL(d.canonical_url).pathname.split('/').filter(Boolean);
  let root: string | null; // /<pub>/<proj>/<doc> nel sito nuovo
  if (parts[0] === 'docs') {
    const proj = path(d.publisher_project?.canonical_url);
    if (!proj) {
      excluded.push(d.slug);
      continue;
    }
    root = `${proj}/${d.slug}`;
    redirects[`/docs/${d.slug}`] = `${root}/`;
    redirects[`/docs/${d.slug}/[lang]`] = `${root}/[lang]/`;
    // radice della versione a parte: con il parametro "...page" vuoto Astro scriverebbe "undefined"
    redirects[`/docs/${d.slug}/[lang]/[ver]`] = `${root}/[lang]/[ver]/`;
    redirects[`/docs/${d.slug}/[lang]/[ver]/[...page]`] = `${root}/[lang]/[ver]/[...page]`;
  } else {
    root = `/${parts.slice(0, 3).join('/')}`;
  }
  redirects[`/projects/${d.slug}`] = `${root}/`;
}

writeFileSync(OUT, JSON.stringify(redirects, null, 2) + '\n');
console.log(`regole: ${Object.keys(redirects).length} → ${OUT}`);
if (excluded.length) console.log(`senza publisher, esclusi: ${excluded.join(', ')}`);
