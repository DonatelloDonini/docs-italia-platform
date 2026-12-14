# Dati

File generati, da rigenerare con gli script indicati: non vanno modificati a mano.

| File | Contenuto | Generato da |
|---|---|---|
| `url-attuali.tsv` | Tutti gli URL pubblici di `docs.italia.it` (todo.md, B1): pagine, radici di publisher, progetti, documenti e versioni, pagine `/projects/`, download e file sotto `/media/`, file di Sphinx. Per ogni URL tipo, publisher, documento, lingua, versione, stato HTTP, `Location` del redirect e titolo della pagina. | `cd apps/site && bun scripts/url-attuali.ts --check-pages` |
| `redirects.json` | Redirect dei vecchi URL che il sito non serve già così come sono, nel formato di `redirects` di Astro: `/projects/<documento>/` e `/docs/<documento>/…` (todo.md, E3 e D5); i documenti senza publisher non si pubblicano e non hanno regole. Lo carica `apps/site/astro.config.mjs` al build. | `cd apps/site && bun scripts/redirect.ts` |
| `seed-italia-teamdigitale.json` | Seed ridotto delle versioni per `italia` e `teamdigitale` (todo.md, D3): per ogni documento la bozza, la versione attuale e le due precedenti. Formato dell'inventario, per `POST /api/admin/seed`. | `cd apps/server && bun scripts/seed-ridotto.ts` (opzioni `--org`, `--previous`) |

Gli URL con la stessa forma di oggi (`/<publisher>/<progetto>/<documento>/<lingua>/<versione>/<pagina>.html`, `_images/`, `/projects/<documento>/downloads/…`) non hanno bisogno di redirect: le route del sito li servono direttamente.
