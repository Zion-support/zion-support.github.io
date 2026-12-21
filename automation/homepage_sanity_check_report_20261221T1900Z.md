# Homepage Sanity Check — 2026-12-21T1900Z

- **Execução:** comando executado às 2026-12-21T1901Z (2026-12-21T16:01 -03); re-fetch ao vivo com cache-busting em ~1901Z para comparação de sha.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:00, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `bddfacd651b441311166ab23da07092871475cbe` (commit de relatório do ciclo 1830Z).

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

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261221T1901Z`:

- Fetch — ~2026-12-21T1901Z: HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Comparação com builds de 2026-12-19T1932Z (último build do sha cbe95597) e todos os ciclos seguintes até 2026-12-21T1830Z: mesmo sha256 e mesmo byte count (delta 0 B). Este 1900Z confirma a continuidade.
- `last-modified`: `Mon, 21 Dec 2026 16:02:00 GMT`, `content-length: 110293`, `etag: "6b29400d-1aed5"` — metadados iguais aos já registrados em ciclos anteriores com corpo byte-idêntico: metadata-only, não rebuild nem edição de conteúdo.

**Delta: 0 bytes — build estável desde 2026-12-19T1932Z (após a última edição de conteúdo, 1330Z).**

### Comparação com builds anteriores

Build registrado em 2026-12-19T1932Z e mantido estável em todos os ciclos subsequentes até este 1900Z (2026-12-19T1932Z/2000Z/2030Z/2100Z/2130Z/2200Z/2230Z, 2026-12-20T0001Z/0100Z/0130Z/0200Z/0230Z/0300Z/0330Z/0401Z/0500Z/0530Z/0600Z/0601Z/0631Z/0801Z, 2026-12-20T1500Z/1531Z/1600Z/1630Z, 2026-12-21T0001Z/0101Z/0401Z/0631Z/1500Z/1531Z/1600Z/1630Z/1700Z/1730Z/1800Z/1830Z/este 1900Z): sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

Nenhuma edição de conteúdo desde a última registrada (2026-12-19T1330Z, bloco `/cloud-budget-guard/`). O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0. A ocorrência única de "fallback" no texto é copy de produto ("Multi-model routing, fallback, cost optimization"), não página de fallback.

## Seções de marketing presentes no texto

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (título principal no HTML salvo).
- Rodapé "© 2026 Zion Tech Group" (1 ocorrência).
- Blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` (1 ocorrência cada) e `data-home-cloud-budget-review` (1 ocorrência) — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente 1 ocorrência.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores do script e 0/8 com o teste adicional de "under construction". Build idêntico ao de 1830Z (delta 0 B) — estável desde 2026-12-19T1932Z (após a última edição de conteúdo, 1330Z).
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`outreach-send-log.jsonl`, vários scripts e relatórios de outras tarefas) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
- Ciclo concorrente: a sessão de reply-followup havia feito commits concorrentes na mesma branch antes deste ciclo; este ciclo recebeu o seu próprio relatório e commits, sem force-push sobre commits estrangeiros.