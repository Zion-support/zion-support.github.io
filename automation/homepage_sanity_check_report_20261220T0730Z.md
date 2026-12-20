# Homepage Sanity Check — 2026-12-20T0730Z

- **Execução:** comando executado às 2026-12-20T0730Z (2026-12-20T04:30 -03); re-fetches ao vivo com cache-busting em 0731Z/0732Z/0733Z (três buscas, ~10 s entre a primeira e a última, mesmo sha) e verificação de indicadores no HTML bruto salvo em 0731Z.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores). Cuidado de medição: há uma cópia parada em `scripts/homepage_sanity_check.py` na raiz do repo (3440 bytes, mtime 2026-09-20) que **não** é o script executado pelo cron — medições devem ser feitas no caminho `automation/scripts/`.
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de report de 0704Z, igual ao estado de `origin`/`ls-remote`/GitHub API antes desta execução (HEAD `e2274273ed` = sync de 0704Z).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 109753 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (109.753); o HTML bruto baixo com `curl` sem `--compressed` tem 110.293 bytes.

## Verificação ao vivo independente (cache-busting)

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting:

- Fetch 1 — 2026-12-20T0731Z: HTTP **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Fetch 2 — 2026-12-20T0731Z: HTTP **200**, 110.293 bytes brutos, mesmo sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Fetch 3 — 2026-12-20T0732Z: HTTP **200**, 110.293 bytes brutos, mesmo sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- `cmp` fetch 1 vs fetch 2 → **IDENTICAL**; `cmp` fetch 1 vs fetch 3 → **IDENTICAL**.
- HEAD — 2026-12-20T0733Z: HTTP/2 **200**, `content-length: 110293`, `last-modified: Sun, 20 Dec 2026 04:56:05 GMT`, `etag: "6b275fe5-1aed5"`.

**Nota sobre `last-modified`/`etag`:** o `last-modified` é `04:56:05` (um segundo antes do de 0704Z, que era `04:56:06`) e o etag mudou em 1 byte (`6b275fe5` → `6b275fe6`), mas o corpo é **byte-idêntico** em todas as buscas: é metadado de CDN/edge, não rebuild nem edição de conteúdo. O `x-cache: HIT` e o `age: ~382` confirmam servida de cache.

As três buscas foram **idênticas** — build estável nesta janela.

### Comparação com o build de 0704Z

Build registrado em 0704Z: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

**Delta: 0 bytes — nenhuma edição de conteúdo desde 0704Z (nem desde 0630Z, 0600Z, 0530Z, 0500Z, 0431Z, 0300Z, 0100Z ou 0001Z).** O build servido é o mesmo de 2330Z (19/12) a 0732Z (20/12); continua sendo o build estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo em 0731Z)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0. `maintenance` aparece 7x **apenas em contexto legítimo de produto/serviço** (janela de manutenção, manutenção preditiva, Multi-Vendor Maintenance, manutenção fora de SLA) — não em página de manutenção/downtime.

## Seções de marketing presentes no texto

`<h1>` = "Design, Launch, and Scale AI Operations With Confidence" (1 ocorrência de "Design, Launch"); rodapé "© 2026 Zion Tech Group" (1 ocorrência no HTML bruto); e os blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` (1 ocorrência cada) — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente 1 ocorrência. `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions".

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/8 indicadores e "under construction" 0. Build idêntico ao de 0704Z (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado. A cópia `scripts/homepage_sanity_check.py` na raiz do repo é também fora do caminho do cron e não foi tocada.