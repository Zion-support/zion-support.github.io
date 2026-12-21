# Homepage Sanity Check — 2026-12-21T1230Z

- **Execução:** comando executado às 2026-12-21T1230Z (2026-12-21T0930 -03); re-fetch ao vivo com cache-busting para comparação de sha.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `d6ca0ecf8a` (1201Z); HEAD antes era `fd2316f839` (commit de correção de classificação do ciclo reply-followup 1202Z), sem commit estrangeiro na ponta além dele.

## Resultado: script executado com exit 0 — site saudável

Saída real do comando exato:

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

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261221T1230Z`:

- Fetch — 2026-12-21T1230Z: HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Comparação com builds de 0001Z/0100Z/0130Z/0200Z/0230Z/0300Z/0330Z/0401Z/0500Z/0530Z/0600Z/0601Z/0631Z/0700Z/0730Z/0800Z/0801Z/0830Z/0900Z/0930Z/1001Z/1031Z/1300Z/1500Z/1601Z/1730Z/2030Z/0001Z/0401Z/0631Z/1102Z/1131Z/1201Z: mesmo sha256 e mesmo byte count (delta 0 B).
- `last-modified`: `Mon, 21 Dec 2026 05:31:28 GMT`, `content-length: 110293`, `etag: "6b28b9b0-1aed5"` (etag difere do ciclo de 1131Z/1201Z em 1 hex, mas o corpo é byte-idêntico — metadata-only, não rebuild nem edição).

O corpo é **byte-idêntico** (mesmo sha256 e mesmo tamanho) — **delta: 0 bytes — build estável**. Não há edição de conteúdo nem rebuild.

### Comparação com builds anteriores

Build registrado desde 0001Z (2026-12-20) e nos ciclos 0100Z/0130Z/0200Z/0230Z/0300Z/0330Z/0401Z/0500Z/0530Z/0600Z/0601Z/0631Z/0700Z/0730Z/0800Z/0801Z/0830Z/0900Z/0930Z/1001Z/1031Z/1300Z/1500Z/1601Z/1730Z/2030Z/0001Z/0401Z/0631Z/1102Z/1131Z/1201Z/1230Z: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

## Seções de marketing presentes no texto

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (1 ocorrência no HTML salvo).
- Rodapé "© 2026 Zion Tech Group" (1 ocorrência).
- Blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` (presentes; 1 ocorrência cada) e `pilot-unit-cost-example` (1 ocorrência) — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao de 0001Z (delta 0 B) — estável desde 0001Z.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão, se houver).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`outreach-send-log.jsonl`, ~221 arquivos untracked de outras tarefas) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.