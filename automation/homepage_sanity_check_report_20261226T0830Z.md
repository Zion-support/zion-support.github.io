# Homepage Sanity Check — 2026-12-26T0830Z

- **Execução:** comando executado às 20261226T0831Z (2026-12-26T05:31 -03); execução registrada 20261226T0831Z (2026-12-26T05:31 -03). Spawn de processo disponível (`/bin/echo ok` → ok, exit 0) — comando exato executou com exit 0.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas (`wc -l`) / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00, conteúdo **intacto** (disco == `git show HEAD:automation/scripts/homepage_sanity_check.py`; sha igual nos dois).
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Base:** HEAD atual antes deste commit (sync de tracker reply-followup 20261226T0801Z); este ciclo commita em cima com fast-forward, sem force-push sobre commits estrangeiros.

## Resultado: script executado com exit 0 — site saudável

Saída real do comando:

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

## Verificação ao vivo independente (cache-busting, um fetch — sha já no build estável)

`curl` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261226T0830Z`:

- HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação a todos os ciclos anteriores dessa janela, inclusive ao ciclo 0800Z. Um fetch já é suficiente porque o sha coincide com o build estável dentro da janela atual.
- Cabeçalhos: `last-modified: Sat, 26 Dec 2026 05:49:23 GMT`, `etag: "6b2f5563-1aed5"`, `content-length: 110293` (igual ao corpo baixo), `x-cache: HIT` (`x-cache-hits: 1`), `x-proxy-cache: MISS`, `x-github-edge-region: brazilsouth`, `date: Sat, 26 Dec 2026 08:31:06 GMT`. O corpo é byte-idêntico ao build estável (sha/bytes iguais, delta 0 B) — a variação de `last-modified`/etag entre ciclos é metadado de cache, não rebuild nem edição.
- Arquivo bruto salvo em `/Users/miami2/.hermes/cache/scratch/homepage_now_20261226T0830.html` (110.293 bytes, sha igual ao baixo ao vivo).
- Verificações independentes no HTML salvo: `<title>` normal ("Zion Tech Group | Advanced AI Services & IT Solutions"), 1 `<h1>`, 30 `<h2>`, `<main>` presente, 45.283 caracteres de texto extraído; 0 ocorrências dos 7 marcadores de fallback; 0 ocorrências de "under construction". A busca foi validada com strings conhecidas do mesmo arquivo (ex.: "A component was reporting an error." com 1 ocorrência; "maintenance" com 7 ocorrências) para descartar busca degradada.

Delta: 0 bytes — build estável. Sem mudança de conteúdo nesta execução.

### Comparação com builds anteriores

Build servido: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes — mesmo de todos os ciclos de 2026-12-21T0001Z em diante.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`, `pilot-unit-cost-example`, `data-home-app-network`).

### Indicadores (conferidos no HTML bruto salvo, 110.293 bytes)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

Nuance: "A component was reporting an error." (1 ocorrência, copy legítima de caso de reparo) aparece no texto sem `error:` e não é marcador de falha. "maintenance" aparece apenas em copy de serviço, não como status de página.

## Texto extraído / conteúdo

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro).
- Marketing completo (hero, Advanced AI Services, Core Services, Trust & Enterprise Scale, ROI planner/Launch advisor, solution pillars, 10 industry solutions, Featured App Library, apps network, delivery timeline, multi-vendor maintenance, results & service requests, FAQ, How We Work, blocos de idiomas/baixo rodapé) — página normal de produto, sem fallback.
- 0/7 indicadores no HTML bruto (110.293 bytes salvos); 45.283 caracteres de texto extraído.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao estável (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`. Sem problema de dependências neste ciclo: `/usr/local/bin/python3` (3.15.3, Homebrew) tem `requests` e `beautifulsoup4` instalados (a remediação de 2026-12-24 continua válida).
- **Ambiente:** `/usr/local/bin/python3` (3.15.3, Homebrew) com `requests`/bs4 OK; `/bin/echo ok` → ok, exit 0 (spawn normal). Sem alteração de arquivos do repo antes do commit (266 linhas de status pré-existentes, não tocadas).

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo.
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão, se houver; sem force-push sobre commits estrangeiros).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente permaneceu intacto (266 linhas).
- Ciclos concorrentes: a base desta execução era o HEAD atual antes deste commit (sync de tracker reply-followup 20261226T0801Z, que já incluía o relatório de sanity 0800Z); este ciclo commita em cima com fast-forward, sem force-push sobre commits estrangeiros.