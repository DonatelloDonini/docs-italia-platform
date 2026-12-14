/**
 * Seed ridotto delle versioni (todo.md, D3): dall'inventario, i documenti delle
 * organizzazioni indicate e, per ognuno, la bozza, la versione attuale e le N
 * precedenti. Basta per mostrare il cambio di versione senza costruire tutto.
 *
 * Uso: bun scripts/seed-ridotto.ts [--org italia --org teamdigitale] [--previous 2]
 *        [--out ../../data/seed-italia-teamdigitale.json] [inventario.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { org: { type: 'string', multiple: true }, previous: { type: 'string' }, out: { type: 'string' } },
});
const ORGS = values.org ?? ['italia', 'teamdigitale'];
const PREVIOUS = Number(values.previous ?? 2);
const OUT = values.out ?? `../../data/seed-${ORGS.join('-')}.json`;
// le loro versioni non esistono più su GitHub (todo.md, B7)
const GONE = new Set(['publiccodeyml', 'publiccodeyml-en', 'writing-toolkit']);
const inventory = JSON.parse(readFileSync(positionals[0] ?? '../../inventario/docs-italia-api-snapshot.json', 'utf8'));

const org = new RegExp(`github\\.com/(${ORGS.join('|')})/`, 'i');
const alias = (s: string) => s === 'stabile' || s === 'stable';
const draft = (s: string) => s === 'bozza' || s === 'draft';
const num = (s: string) => s.replace(/^v/, '');
// prima i branch "versione-corrente"/"versione-attuale", poi le versioni numerate dalla più recente, poi il resto
const rank = (s: string) => (/^versione-/.test(s) ? 0 : /^v?\d/.test(s) ? 1 : 2);

let before = 0;
let after = 0;
const out = [];
for (const d of inventory) {
  if (!org.test(d.repo) || GONE.has(d.slug) || !d.active_versions.length) continue;
  const all = d.active_versions.filter((v: any) => !alias(v.slug));
  const rest = all.filter((v: any) => !draft(v.slug));
  rest.sort((a: any, b: any) => rank(a.slug) - rank(b.slug) || num(b.slug).localeCompare(num(a.slug), 'en', { numeric: true }));
  const current = rest.find((v: any) => v.slug === d.default_version) ?? rest[0];
  const keep = [
    ...all.filter((v: any) => draft(v.slug)),
    ...(current ? [current] : []),
    ...rest.filter((v: any) => v !== current).slice(0, PREVIOUS),
  ];
  before += all.length;
  after += keep.length;
  out.push({
    slug: d.slug,
    repo: d.repo,
    default_version: d.default_version,
    language: d.language,
    // "stabile" resta: il seed lo salta, ma dice che la predefinita è l'ultima release
    active_versions: [...keep, ...d.active_versions.filter((v: any) => alias(v.slug))].map((v: any) => ({ slug: v.slug, identifier: v.identifier, type: v.type })),
  });
}
writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`${out.length} documenti, versioni ${before} → ${after} → ${OUT}`);
