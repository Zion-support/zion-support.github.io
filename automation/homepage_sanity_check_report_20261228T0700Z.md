# Homepage Sanity Check — 2026-12-28T0700Z

- **Execução:** comando executado às 2026-12-28T0701Z (2026-12-28T04:01 -03); spawn de processo normal (`/bin/echo ok` → ok, exit 0) e `/usr/local/bin/python3` (3.15.3) com `requests` 2.34.2 / `beautifulsoup4` 4.15.0 — sem problema de dependências.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, `*/30 * * * *`)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 2519 bytes, 92 lines, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, **intacto** (`git show HEAD:<path>` == disco; mesmo sha de todos os ciclos desde 2026-12-19). Nota: a cópia legada na raiz (`scripts/homepage_sanity_check.py`, 3440 bytes / 94 lines) não é executada pelo comando e não é a referência.
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Base:** HEAD remoto antes deste commit — o sync do ciclo 0630Z, cujo tracker tail é o SHA do relatório de 0630Z; `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` == local HEAD antes do commit (sem commits novos remotos; sem rebase/force).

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

## Verificação ao vivo independente (cache-busting)

`curl` (HTML bruto, sem `--compressed`) com cache-busting `?v=20261228T0700Z`:

- HTTP **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação ao ciclo anterior (20261228T0630Z). Um fetch já é suficiente porque o sha coincide com o build estável dentro da janela atual.
- `x-cache: HIT`, `x-github-edge-region: iad`, `x-proxy-cache` MISS, `content-length: 110293` = body, `last-modified: Mon, 28 Dec 2026 06:16:39 GMT` + `etag: "6b31fec7-1aed5"` → metadados de cache/edge, sem rebuild (body byte-identical ao build estável; o avanço de last-modified é touch de metadata, não rebuild).

Arquivo bruto salvo em `/Users/miami2/.hermes/cache/scratch/homepage_now_20261228T0701.html` (110.293 bytes, sha igual ao baixo ao vivo).

Delta: 0 bytes — build estável. Sem mudança de conteúdo nesta execução.

### Indicadores (conferidos no HTML bruto salvo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0 · `error:` 0. Texto extraído (bs4 `get_text`): 45.283 chars.

Nuance: "A component was reporting an error." aparece no texto sem `error:` e não é marcador de falha. `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro). `fallback` em "Multi-model routing, fallback, cost optimization" é copy de produto, não página de fallback.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, 0/7 indicadores no script (0/8 no HTML bruto, incluindo `under construction` e `error:`) e build idêntico ao estável (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`. Sem problema de dependências neste ciclo.
- **Ambiente:** spawn normal, sem SIGKILL. Arquivos do repo não alterados pelo ciclo; estado modificado/untracked pré-existente (~326 linhas, incluindo `automation/lead_forge.py`, `outreach-send-log.jsonl`, scans `.gmail_*`) permanece intacto e não foi commitado.

## Entrega ao origin

- Este relatório é commitado em `deliver-homepage-sanity-20261114` e o SHA dele é registrado no `.cron_last_commit_tracker` (raiz do repo) em commit de sync posterior.
- Push e verificação `local == origin == ls-remote == GitHub API` são executados após o commit deste relatório; o resultado fica registrado no tracker. Sem force-push sobre commits estrangeiros; reavaliado após commits concorrentes de outra sessão, se houver.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).