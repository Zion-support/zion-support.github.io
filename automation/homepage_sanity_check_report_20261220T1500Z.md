# Homepage Sanity Check — 2026-12-20T1500Z

- **Execução:** comando executado às 2026-12-20T1500Z (2026-12-20T12:00 -03); re-fetches ao vivo com cache-busting em 1501Z e 1502Z (~13 s de intervalo, mesmo sha) e verificação de indicadores no HTML bruto salvo em 1501Z.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de relatório de 1430Z, igual ao estado de `origin`/`ls-remote`/GitHub API antes desta execução (`95bbc3dbe8`, tracker sync de 1430Z).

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

- Fetch 1 — ~2026-12-20T1501Z: HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Fetch 2 — ~2026-12-20T1502Z (~13 s depois): HTTP/2 **200**, 110.293 bytes brutos, mesmo sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Comparação dos dois ficheiros: `cmp` → **IDENTICAL**.
- `last-modified`: `Sun, 20 Dec 2026 12:06:49 GMT`; `etag: "6b27c4d9-1aed5"`; `content-length: 110293`.

As duas buscas foram **idênticas** — build estável nesta janela.

### Comparação com o build de 1430Z e anteriores

Build registrado em 1430Z (e nos ciclos 1400Z/1331Z/1300Z/1031Z/1330Z/1300Z/1232Z/1200Z/1131Z/1100Z/1030Z/1001Z/0931Z/0901Z/0831Z/0800Z/0731Z/0730Z/0631Z/0530Z/0500Z/0300Z/0100Z/0001Z): sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

**Delta: 0 bytes — nenhuma edição de conteúdo desde 0001Z (nem desde 1430Z, 1400Z, 1330Z, 1300Z, 1232Z, 1200Z, 1131Z, 1100Z, 1030Z, 1001Z, 0931Z, 0901Z, 0831Z, 0800Z, 0731Z, 0730Z, 0631Z, 0530Z, 0500Z, 0300Z, 0100Z ou 0001Z).** O build servido é o mesmo de 0001Z–1502Z; continua sendo o build estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

O `last-modified` (`12:06:49 GMT`) é o mesmo metadado já visto nos builds de 1200Z/1232Z/1331Z/1400Z/1430Z — corpo byte-idêntico, portanto não é rebuild nem edição de conteúdo.

### Indicadores (conferidos no HTML bruto salvo em 1501Z)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

## Seções de marketing presentes no texto

- `<h1>` com "Design, Launch, and Scale **AI Operations** With Confidence" — a frase literal não aparece concatenada porque o título está partido por um `<span>`: `<h1 ...>Design, Launch, and Scale <span>AI Operations</span> With Confidence</h1>`.
- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (2 ocorrências no HTML: `<title>` e `og:title`).
- Rodapé "© 2026 Zion Tech Group" (1 ocorrência).
- Blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` (1 ocorrência cada) — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente 1 ocorrência.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao de 1430Z (delta 0 B) — estável desde 0001Z.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`outreach-send-log.jsonl` e scripts/relatórios de outras tarefas) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
