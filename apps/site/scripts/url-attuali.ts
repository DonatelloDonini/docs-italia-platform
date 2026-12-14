/**
 * Lista degli URL pubblici del sito attuale (todo.md, B1).
 *
 * docs.italia.it non ha una sitemap, ma ogni versione costruita con Sphinx
 * pubblica searchindex.js con l'elenco di tutte le sue pagine (docnames) e i
 * loro titoli. Per ogni documento e versione dell'inventario lo script scarica
 * searchindex.js e scrive una riga per URL: radici di publisher, progetto,
 * documento, lingua e versione, pagine, pagina "projects" di Read the Docs e
 * download. Le radici e i download sono provati (HEAD, senza seguire i
 * redirect); le pagine solo con --check-pages, perché sono molte.
 *
 * Uso: bun scripts/url-attuali.ts [--out ../../data/url-attuali.tsv] [--check-pages] [inventario.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string' }, 'check-pages': { type: 'boolean' }, concurrency: { type: 'string' } },
});
const OUT = values.out ?? '../../data/url-attuali.tsv';
const CONCURRENCY = Number(values.concurrency ?? 4);
const ORIGIN = 'https://docs.italia.it';
const inventory = JSON.parse(readFileSync(positionals[0] ?? '../../inventario/docs-italia-api-snapshot.json', 'utf8'));
const UA = { 'user-agent': 'docs-italia-platform/url-inventory' };

interface Row {
  url: string;
  tipo: string;
  publisher: string;
  documento: string;
  lingua: string;
  versione: string;
  titolo: string;
  stato: string;
  location: string;
}
const rows: Row[] = [];
const seen = new Set<string>();
const add = (r: Partial<Row> & { url: string; tipo: string }) => {
  if (seen.has(r.url)) return;
  seen.add(r.url);
  rows.push({ publisher: '', documento: '', lingua: '', versione: '', titolo: '', stato: '', location: '', ...r });
};

/** Legge un array JSON dalla chiave `key:` di searchindex.js (chiavi senza virgolette). */
function readArray(src: string, key: string): unknown[] | null {
  const start = src.indexOf(`${key}:[`);
  if (start < 0) return null;
  let i = start + key.length + 1;
  let depth = 0;
  let inStr = false;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (inStr) {
      if (c === '\\') j++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return JSON.parse(src.slice(i, j + 1));
  }
  return null;
}

async function head(url: string): Promise<{ stato: string; location: string }> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'manual', headers: UA });
      return { stato: String(res.status), location: res.headers.get('location') ?? '' };
    } catch {
      await Bun.sleep(1000 * (attempt + 1));
    }
  }
  return { stato: 'errore', location: '' };
}

async function pool<T>(items: T[], fn: (t: T) => Promise<void>) {
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < items.length) {
        await fn(items[next++]!);
        if (++done % 200 === 0) console.error(`  ${done}/${items.length}`);
      }
    }),
  );
}

// 1. radici, versioni e download dall'inventario
interface Ver { base: string; publisher: string; documento: string; lingua: string; versione: string }
const versions: Ver[] = [];
for (const d of inventory) {
  const path = new URL(d.canonical_url).pathname; // /<pub>/<proj>/<doc>/<lang>/<ver>/  oppure /docs/<doc>/<lang>/<ver>/
  const parts = path.split('/').filter(Boolean);
  const docRoot = `/${parts.slice(0, -2).join('/')}/`;
  const meta = { publisher: parts[0]!, documento: d.slug, lingua: d.language };
  if (parts[0] !== 'docs') {
    add({ url: `${ORIGIN}/${parts[0]}/`, tipo: 'publisher', publisher: parts[0]! });
    add({ url: `${ORIGIN}/${parts[0]}/${parts[1]}/`, tipo: 'progetto', publisher: parts[0]!, titolo: d.publisher_project?.name ?? '' });
  }
  add({ url: `${ORIGIN}/projects/${d.slug}/`, tipo: 'projects', ...meta });
  add({ url: `${ORIGIN}${docRoot}`, tipo: 'documento', ...meta, titolo: d.name });
  add({ url: `${ORIGIN}${docRoot}${d.language}/`, tipo: 'lingua', ...meta });
  for (const v of d.active_versions) {
    const base = `${ORIGIN}${docRoot}${d.language}/${v.slug}/`;
    add({ url: base, tipo: 'versione', ...meta, versione: v.slug });
    versions.push({ base, ...meta, versione: v.slug });
    for (const [fmt, u] of Object.entries<string>(v.downloads ?? {})) add({ url: `https:${u}`, tipo: `download-${fmt}`, ...meta, versione: v.slug });
  }
}
for (const p of ['/', '/search/', '/robots.txt']) add({ url: ORIGIN + p, tipo: 'sito' });

// 2. pagine da searchindex.js
console.error(`searchindex.js di ${versions.length} versioni…`);
const missing: string[] = [];
await pool(versions, async (v) => {
  const res = await fetch(`${v.base}searchindex.js`, { headers: UA }).catch(() => null);
  if (!res?.ok) {
    missing.push(`${res?.status ?? 'errore'} ${v.base}`);
    return;
  }
  const src = await res.text();
  const names = (readArray(src, 'docnames') ?? []) as string[];
  const titles = (readArray(src, 'titles') ?? []) as string[];
  names.forEach((n, i) => {
    const meta = { publisher: v.publisher, documento: v.documento, lingua: v.lingua, versione: v.versione, titolo: titles[i] ?? '' };
    add({ url: `${v.base}${n}.html`, tipo: 'pagina', ...meta });
  });
  add({ url: `${v.base}searchindex.js`, tipo: 'sphinx', publisher: v.publisher, documento: v.documento, lingua: v.lingua, versione: v.versione });
  add({ url: `${v.base}search.html`, tipo: 'sphinx', publisher: v.publisher, documento: v.documento, lingua: v.lingua, versione: v.versione });
  add({ url: `${v.base}objects.inv`, tipo: 'sphinx', publisher: v.publisher, documento: v.documento, lingua: v.lingua, versione: v.versione });
});

// 3. stato e Location
const toCheck = rows.filter((r) => values['check-pages'] || r.tipo !== 'pagina');
console.error(`HEAD su ${toCheck.length} URL…`);
await pool(toCheck, async (r) => Object.assign(r, await head(r.url)));
// i download rimandano ai file veri sotto /media/: anche quelli sono URL pubblici (e linkati)
for (const r of rows.filter((r) => r.tipo.startsWith('download-') && r.location.includes('/media/'))) {
  add({ url: new URL(r.location, ORIGIN).href, tipo: 'media', publisher: r.publisher, documento: r.documento, lingua: r.lingua, versione: r.versione });
}

const order = ['sito', 'publisher', 'progetto', 'projects', 'documento', 'lingua', 'versione', 'pagina', 'sphinx', 'download-pdf', 'download-epub', 'download-htmlzip', 'media'];
const rank = (t: string) => (order.includes(t) ? order.indexOf(t) : order.length);
rows.sort((a, b) => a.publisher.localeCompare(b.publisher) || a.documento.localeCompare(b.documento) || a.versione.localeCompare(b.versione) || rank(a.tipo) - rank(b.tipo) || a.url.localeCompare(b.url));
const cols: (keyof Row)[] = ['url', 'tipo', 'publisher', 'documento', 'lingua', 'versione', 'stato', 'location', 'titolo'];
const clean = (s: string) => s.replace(/[\t\n\r]+/g, ' ');
writeFileSync(OUT, [cols.join('\t'), ...rows.map((r) => cols.map((c) => clean(r[c])).join('\t'))].join('\n') + '\n');

const byType = Object.entries(rows.reduce<Record<string, number>>((m, r) => ((m[r.tipo] = (m[r.tipo] ?? 0) + 1), m), {}));
console.log(`URL: ${rows.length} (${byType.map(([t, n]) => `${t} ${n}`).join(', ')})`);
console.log(`versioni senza searchindex.js: ${missing.length}`);
for (const m of missing) console.log(`  ${m}`);
