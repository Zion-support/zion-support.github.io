# Homepage Sanity Check — 2026-12-16T1301Z

- **Execução:** 2026-12-16 10:01 -03 (UTC 2026-12-16T1301Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34 (-03), conteúdo **intacto** (igual às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` = `785c8971be0d6947d70edd464718126e530f2a7a`; HEAD antes = `7f60c266c1`; `local == origin == GitHub API` antes (`7f60c266c1`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução. Saída real do comando exato:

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

`https://ziontechgroup.com/?v=20261216T1301Z` via `requests` + BeautifulSoup: HTTP **200**, título normal, **108.139** bytes de HTML (**107.601** caracteres, como reportado pelo script — bytes vs caracteres) e **44.272** caracteres de texto visível (extraído, sem tags).

- Os 7 indicadores do script sobre o texto completo, conferidos por contagem: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- HTML sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5`, idêntico ao hash do ciclo anterior (20261216T1231Z) — sem edição de conteúdo entre ciclos.
- Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".
- Nuances de rigor: `error` na copy "A component was reporting an error." — sem dois-pontos; o marcador `error:` não aparece. `fallback` em "Multi-model routing, fallback, cost optimization." — copy de produto, não página de fallback.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`; tracker atualizado para o SHA desse commit pelo commit de sync imediatamente seguinte; push e verificação `local == origin == GitHub API` nesta execução.
- Arquivos não relacionados em trabalho pendente (`automation/_fresh_site_integrity_check.py`, `automation/site_integrity_report_20261114.json`, `outreach-send-log.jsonl`, `automation/_extra_links_check.py`, `automation/_fresh_integrity_now.py`, `automation/_live_vs_repo_hash.py`, `automation/_route_sweep.py`, `automation/_sitemap_probe.py`, relatórios untados de ciclos anteriores) **não** foram commitados — apenas o relatório e o tracker, por caminho explícito.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.

## Post-mortem

- **O que funcionou:** spawn disponível, comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7, 0 "under construction" e HTML byte-idêntico ao ciclo anterior (mesmo sha256 de HTML); `git add` por caminho explícito isolou o relatório.
- **O que poderia ser melhor:** o repo continua acumulando entradas não commitadas — manter a regra de `git add` por caminho.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Repositório com muitos arquivos sujos/untados de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Medida "107.601 bytes" do script vs 108.139 bytes na verificação independente] → [O script imprime `len(html)` em caracteres, não bytes; registrar as duas unidades explicitamente para não parecer divergência de conteúdo.]

## Gap check

- [GAP: ~100 entradas não commitadas acumulam no repo; considerar política de limpeza/commit por ciclo.]
- [GAP: o script não reporta contagem explícita de indicadores por padrão; vale incluir um resumo numerado na próxima versão para o ciclo não reabrir a dúvida.]