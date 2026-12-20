# Homepage Sanity Check — 2026-12-20T2231Z

- **Execução:** comando executado às 2026-12-20T2231Z (2026-12-20T19:31 -03); re-fetch ao vivo com cache-busting em ~2231Z para comparação de sha.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no hash do relatório de 2200Z (`ee5206504e`), e `origin`/`ls-remote`/GitHub API estavam nesse mesmo ponto antes desta execução (sem commits homepage-sanity concorrentes; houve commits de reply-followup em `1cb58b3404` antes deste ciclo, não afetando o tracker).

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

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261220T2231Z`:

- Fetch — ~2026-12-20T2231Z: HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Comparação com o build de 2200Z (e com 0001Z): mesmo sha256 e mesmo byte count.
- `last-modified`: `Sun, 20 Dec 2026 21:35:08 GMT` (~56 min antes desta execução), `content-length: 110293`, `etag: "6b284a0c-1aed5"`.

O `last-modified` é um metadata-only touch (corpo byte-idêntico ao de 0001Z–2200Z); não é rebuild nem edição de conteúdo. **Delta: 0 bytes — build estável desde 0001Z.**

### Comparação com builds anteriores

Build registrado em 0001Z (e nos ciclos 0100Z/0130Z/0200Z/0230Z/0300Z/0330Z/0500Z/0530Z/0600Z/0801Z/0931Z/1031Z/1131Z/1200Z/1232Z/1300Z/1330Z/1400Z/1430Z/1500Z/1530Z/1600Z/1601Z/1630Z/1700Z/1730Z/2000Z/2030Z/2100Z/2130Z/2200Z): sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

## Seções de marketing presentes no texto

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (1 ocorrência no HTML salvo).
- Rodapé "© 2026 Zion Tech Group" (1 ocorrência).
- Blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` (1 ocorrência cada) — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente 1 ocorrência.
- `<h1>` com "Design, Launch, and Scale **AI Operations** With Confidence" (o título está partido por um `<span>`, por isso a frase literal não aparece concatenada); "AI Operations" aparece 1 ocorrência.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao de 0001Z (delta 0 B) — estável desde 0001Z.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`outreach-send-log.jsonl`, scripts/relatórios de outras tarefas, incluindo ciclos de reply-followup) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
- Ciclo concorrente: a sessão de reply-followup havia feito commits concorrentes na mesma branch anteriormente (`1cb58b3404`); este ciclo recebeu o seu próprio relatório e commits, sem force-push sobre commits estrangeiros.