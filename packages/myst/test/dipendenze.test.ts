/**
 * Parti del parser che dipendono da versioni forzate con "overrides" nel
 * package.json principale (vulnerabilità di dipendenze indirette di myst-parser):
 * markdown-it 14 al posto della 13, csv-parse 7 al posto della 5.
 */
import { describe, expect, test } from 'bun:test';
import { parseMyst } from '../src/index.ts';

const strip = (n: any): any => (Array.isArray(n) ? n.map(strip) : n && typeof n === 'object' ? Object.fromEntries(Object.entries(n).filter(([k]) => k !== 'position').map(([k, v]) => [k, strip(v)])) : n);
const text = (n: any): string => (n.value && n.type === 'text' ? n.value : (n.children ?? []).map(text).join(''));

describe('dipendenze forzate', () => {
  test('csv-table (csv-parse 7): intestazione, virgolette e virgole nelle celle', () => {
    const { tree } = parseMyst('```{csv-table} Titolo\n:header: "Nome", "Valore"\n\nuno, 1\n"due, tre", 2\n```\n', 'x.md');
    const rows = strip(tree).children[0].children[0].children[1].children;
    expect(rows.map((r: any) => r.children.map(text))).toEqual([['Nome', 'Valore'], ['uno', '1'], ['due, tre', '2']]);
    expect(rows[0].children[0].header).toBe(true);
  });

  test('markdown-it 14: enfasi, link, tabelle, note e virgolette lasciate come sono', () => {
    const { tree } = parseMyst('# Titolo\n\nTesto *enfasi* e **forte** con [link](https://example.org) e "virgolette" l\'apostrofo.[^1]\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n[^1]: Nota.\n', 'x.md');
    const t = strip(tree);
    const types = (n: any): string[] => [n.type, ...(n.children ?? []).flatMap(types)];
    const all = types(t);
    for (const k of ['heading', 'emphasis', 'strong', 'link', 'table', 'footnoteReference', 'footnoteDefinition']) expect(all).toContain(k);
    expect(text(t)).toContain('"virgolette" l\'apostrofo');
  });
});
