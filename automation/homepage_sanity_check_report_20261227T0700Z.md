# Homepage Sanity Check — 2026-12-27T0700Z

- **Execução:** comando executado às 2026-12-27T0700Z (2026-12-27T04:00 -03); spawn de processo disponível — `/bin/echo ok` → ok, exit 0, e o comando exato executou com exit 0.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34 -03 (11:00:34 UTC), conteúdo **intacto** (disco == `git show HEAD:<path>`; sha igual nos dois; `git status` limpo para o caminho).
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Base:** HEAD atual antes deste commit (`56072968e3cc69a6636972c3f4891d2fc3f6e350`), idêntico a `origin/deliver-homepage-sanity-20261114`; este ciclo commita em cima, sem force-push sobre commits estrangeiros.
- **Gap de cobertura:** não há ciclo registrado entre 2026-12-26T2130Z (último relatório conhecido do dia anterior) e 2026-12-27T0500Z — ~7h30m de janela sem relatório. Ciclos de hoje já registrados antes deste: 0500Z, 0530Z, 0601Z e 0630Z; este é o próximo (0700Z). A saúde do site hoje é verificada pelo conteúdo, não por inferência sobre o que aconteceu no meio.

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

`curl` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261227T0700Z`:

- HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação a todos os ciclos anteriores dessa janela, incluindo o último ciclo conhecido (2026-12-26T2130Z). Um fetch já é suficiente porque o sha coincide com o build estável dentro da janela atual.
- Cabeçalhos: `last-modified: Sun, 27 Dec 2026 05:40:25 GMT`, `etag: "6b30a4c9-1aed5"`, `content-length: 110293` (igual ao corpo baixo), `x-cache: HIT` (`x-cache-hits: 1`), `x-github-edge-region: brazilsouth`, `x-proxy-cache` não presente. O corpo é byte-idêntico ao build estável (sha/bytes iguais, delta 0 B) — não há mudança de conteúdo nem rebuild; a variação de `last-modified`/etag é metadado de cache.
- Arquivo bruto salvo em `/Users/miami2/.hermes/cache/scratch/homepage_now_20261227T0700.html` (110.293 bytes, sha igual ao baixo ao vivo).

Delta: 0 bytes — build estável. Sem mudança de conteúdo nesta execução.

### Comparação com builds anteriores

Build servido: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes — mesmo de todos os ciclos de 2026-12-21T0001Z em diante (incluindo os ciclos conhecidos 0500Z, 0530Z, 0601Z e 0630Z de 2026-12-27, além de 0207Z, 0230Z, 0300Z, 1130Z, 1201Z, 1231Z, 1301Z, 1330Z, 1400Z, 1431Z, 1501Z, 1530Z, 1601Z, 1631Z, 1701Z, 1730Z, 1800Z, 1902Z, 1930Z, 2001Z, 2030Z, 2100Z e 2130Z de 2026-12-26).

Nenhuma edição de conteúdo. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`, `pilot-unit-cost-example`, `data-home-app-network`).

### Indicadores (conferidos no texto extraído do HTML bruto salvo, 110.293 bytes)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

Nuance: "A component was reporting an error." (1 ocorrência, copy legítima de caso de reparo) aparece no texto sem `error:` e não é marcador de falha. "Multi-model routing, fallback, cost optimization" aparece como copy de produto e não é página de fallback. `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro).

## Texto extraído / conteúdo

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro).
- Marketing completo (hero, Advanced AI Services, Core Services, Trust & Enterprise Scale, ROI planner/Launch advisor, solution pillars, 10 industry solutions, Featured App Library, apps network, delivery timeline, multi-vendor maintenance, results & service requests, FAQ, How We Work, blocos de idiomas/baixo rodapé) — página normal de produto, sem fallback.
- 0/8 indicadores no HTML bruto salvo (110.293 bytes).

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores (0/8 incluindo `under construction`) e build idêntico ao estável (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`. Sem problema de dependências neste ciclo.
- **Ambiente:** `/bin/echo ok` → ok, exit 0 (spawn normal). Arquivos do repo não alterados por este ciclo; estado modificado/untracked pré-existente (`automation/lead_forge.py`, `outreach-send-log.jsonl`, `automation/.gmail_candidates_fresh.json`, `automation/.gmail_full_threads_20261224T1800Z.json`) permanece intacto e não foi commitado.

## Entrega ao origin

- Este relatório é commitado em `deliver-homepage-sanity-20261114` e o SHA dele é registrado no `.cron_last_commit_tracker` (raiz do repo) em commit de sync posterior. Os SHAs de commit ficam no tracker, não neste corpo.
- Push e verificação `local == origin == ls-remote == GitHub API` são executados após o commit deste relatório; o resultado fica registrado no tracker. Sem force-push sobre commits estrangeiros; reavaliado após commits concorrentes de outra sessão, se houver.
- Apenas os caminhos explícitos do relatório e do tracker foram adicionados (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente permaneceu intacto.