# Homepage Sanity Check — 2026-12-16T0830Z

- **Execução:** 2026-12-16 05:30 -03 (UTC 2026-12-16T0830Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00, conteúdo **intacto** (igual ao das execuções 20261216T0401Z/0530Z/0600Z/0630Z/0701Z/0733Z/0801Z)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` = `87a3f7ab515e8fa434e722af619a913b4b755fba`; HEAD antes = `796fd466326d1d4ddcdba96edc414e233f3e43cd`; `local == origin == GitHub API` antes (`796fd46632`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, `pwd` OK, `git status` OK): o bloqueio SIGKILL `-9` de 2026-12-12T17:19Z não se aplica. Saída real do comando exato:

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

`https://ziontechgroup.com/?v=20261216T0830Z` via `requests`: HTTP **200**, **108139 bytes** / **107601 caracteres**, título normal, **0/7** indicadores. O fetch sem query também retornou **200** e **108139 bytes** / **107601 caracteres**, idêntico ao com cache-buster — página estática servida do mesmo artefato.

- Título: `Zion Tech Group | Advanced AI Services & IT Solutions`.
- Página de marketing completa (hero, Free AI Discovery em 5 idiomas, planos Consulting/Starter/Growth com preços Stripe, guias de field service, Apps Network, engagement models, compliance, footer real e links de idiomas). Conteúdo real, não fallback.
- Os 7 indicadores do script sobre o texto completo: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- Nuances de rigor:
  - `error` aparece na copy “A component was reporting an error.” — sem dois-pontos; o marcador é `error:` e não foi encontrado.
  - `fallback` aparece em “Multi-model routing, fallback, cost optimization.” — copy de produto, não página de fallback.
  - “Build Failure Explainer” aparece 1x como card de produto (`/ai-lab/build-failure-explainer/`) — não é marcador de falha.
  - `maintenance` aparece em copy legítima (maintenance window, predictive maintenance, Multi-Vendor Maintenance, Patch Window Planner) — nenhum banner de manutenção; “under construction” 0.

## GAP do tamanho — resolvido nesta execução

A diferença anterior (107601 B no script vs 108139 B no fetch direto) **não é variação de build**: é a mesma página em duas representações. `requests.decompress` entrega **108139 bytes** (corpo decodificado em UTF-8) e **107601 caracteres** (o que o script reporta via `len(r.text)`); o HTML tem caracteres multibyte (emoji/acentos), logo caracteres < bytes. Ambos os fetches (sem query e com cache-buster) deram exatamente 108139/107601 — mesmo artefato, sem edição de conteúdo.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`; tracker atualizado para o SHA desse commit pelo commit de sync imediatamente seguinte; push e verificação `local == origin == GitHub API` nesta execução.
- Arquivos não relacionados em trabalho pendente (`automation/_fresh_site_integrity_check.py`, `automation/site_integrity_report_20261114.json`, `../outreach-send-log.jsonl`, relatórios untados de ciclos anteriores) **não** foram commitados — apenas o relatório e o tracker, por caminho explícito.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.

## Próximo passo

Nenhuma correção de site necessária. O cron pode continuar a cada 30 min rodando o comando exato normalmente; manter o tracker sincronizado a cada execução.

## Post-mortem

- **O que funcionou:** spawn disponível, comando exato com exit 0 e saída esperada; fetch independente com cache-busting confirmou 0/7 e HTTP 200; o GAP de tamanho foi fechado por medição (bytes vs caracteres), não por suposição; `git add` explícito isolou o relatório.
- **O que poderia ser melhor:** o repo continua acumulando entradas não commitadas — manter a regra de `git add` por caminho.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Repositório com muitos arquivos sujos/untados de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Discrepância de tamanho entre script e fetch] → [Testar hipótese (gzip/br, UTF-8 chars vs bytes) antes de chamar de falha; registrar as duas medições no relatório.]

## Gap check

- [GAP: ~100 entradas não commitadas acumulam no repo; considerar política de limpeza/commit por ciclo.]
- [GAP: o script não reporta bytes vs caracteres; vale incluir `len(r.content)` na saída para o próximo ciclo não reabrir essa dúvida.]