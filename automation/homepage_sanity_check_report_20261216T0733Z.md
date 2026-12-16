# Homepage Sanity Check — 2026-12-16T0733Z

- **Execução:** 2026-12-16 04:33 -03 (UTC 2026-12-16T0733Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo intacto (sha256 igual ao das execuções 20261216T0401Z/0701Z)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` = `617f4835dd3ff91ec7dbb73162e584005eb8b505`; HEAD antes = `7cb5c4872fcbbcefc1ca9edbc3d06f69d46495c6`; `local == origin == GitHub API` antes (`7cb5c4872f` após `git fetch`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução: `/bin/echo ok` retornou `ok`; o script rodou normalmente (o bloqueio SIGKILL `-9` de 2026-12-12T17:19Z não se aplica). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 107601 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0**.

## Verificação ao vivo independente (cache-busting)

`https://ziontechgroup.com/?v=20261216T0733Z` via `requests`: HTTP **200**, **108139 bytes**, título normal, **0/7** indicadores. O fetch sem query (`https://ziontechgroup.com/`) também retornou **200** e **108139 bytes**, byte-a-byte idêntico ao com cache-buster — página estática servida do mesmo artefato. O tamanho 107601 B aparece na saída do script; a diferença não corresponde a conteúdo (nenhum indicador, nenhuma variação entre os dois fetches).

- Título: `Zion Tech Group | Advanced AI Services & IT Solutions`.
- Página de marketing completa: hero, Free AI Discovery (5 idiomas), planos Consulting/Starter/Growth com preços Stripe, guias de field service, Apps Network, engagement models, compliance, footer real e links de idiomas. Conteúdo real, não fallback.
- Os 7 indicadores do script sobre o texto completo: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- Nuances de rigor:
  - `error` aparece 1x na copy “A component was reporting an error.” — sem dois-pontos; o marcador é `error:` e não foi encontrado.
  - `fallback` aparece 1x em “Multi-model routing, fallback, cost optimization.” — copy de produto, não página de fallback.
  - “Build Failure Explainer” aparece 1x como card de produto (`/ai-lab/build-failure-explainer/`) — não é marcador de falha; presença/ausência não é indicador.
  - `maintenance` aparece 8x, todas em copy legítima (maintenance window, predictive maintenance, Multi-Vendor Maintenance, Patch Window Planner) — nenhum banner de manutenção; “under construction” 0.
- Sem 404, sem título de erro, sem “under construction”/manutenção. HTTP 200 confirmado pelo script e pelo fetch independente.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`; tracker atualizado para o SHA desse commit pelo commit de sync imediatamente seguinte; push e verificação `local == origin == GitHub API` nesta execução.
- Arquivos não relacionados em trabalho pendente (`_fresh_site_integrity_check.py`, `site_integrity_report_20261114.json`, `../outreach-send-log.jsonl`, relatórios untados de ciclos anteriores) **não** foram commitados — apenas o relatório e o tracker, por caminho explícito.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.

## Próximo passo

Nenhuma correção de site necessária. Se o cron continuar a cada 30 min, o ciclo pode rodar o comando exato normalmente; manter o tracker sincronizado a cada execução.

## Post-mortem

- **O que funcionou:** spawn disponível, comando exato com exit 0 e saída esperada; fetch independente com cache-busting confirmou 0/7 e HTTP 200; fetch sem query byte-a-byte idêntico; `git add` explícito isolou o relatório.
- **O que poderia ser melhor:** o repo continua acumulando entradas não commitadas — manter a regra de `git add` por caminho.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Repositório com muitos arquivos sujos/untados de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Fetch independente com cache-busting] → [Registrar URL, bytes e contagem dos 7 indicadores; comparar com e sem query para separar variação de fetch de variação de build.]

## Gap check

- [GAP: ~100 entradas não commitadas acumulam no repo; considerar política de limpeza/commit por ciclo.]
- [GAP: o 107601 B do script vs 108139 B no fetch direto não foi explicado por headers/compressão; registrar se persistir na próxima execução.]