# Homepage Sanity Check — 2026-12-21T0231Z

- **Execução:** comando executado às 2026-12-21T0231Z (2026-12-20T23:31 -03); re-fetch ao vivo com cache-busting em ~0231Z para comparação de sha.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no hash do relatório de 0201Z; o HEAD já continha commit de reply-followup concorrente que gravou outro hash de entrega, sem commits homepage-sanity concorrentes; o tracker permaneceu inalterado até este ciclo.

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

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261221T0231Z`:

- Fetch — ~2026-12-21T0231Z: HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Comparação com o build de 0201Z (e com 0001Z, 0100Z–0230Z, 0300Z–2030Z): mesmo sha256 e mesmo byte count.
- `last-modified`: `Sun, 20 Dec 2026 21:35:08 GMT` (~5h antes desta execução), `content-length: 110293`, `etag: "6b284a0c-1aed5"`.

O `last-modified` é um metadata-only touch (corpo byte-idêntico ao de 0001Z–0230Z); não é rebuild nem edição de conteúdo. **Delta: 0 bytes — build estável desde 0001Z** (única fetch suficiente porque o sha já coincidia com a janela estável atual).

### Comparação com builds anteriores

Build registrado em 0001Z (e nos ciclos 0100Z/0130Z/0200Z/0230Z/0300Z/0330Z/0500Z/0530Z/0600Z/0801Z/0931Z/1031Z/1131Z/1200Z/1232Z/1300Z/1330Z/1400Z/1430Z/1500Z/1530Z/1600Z/1601Z/1630Z/1700Z/1730Z/2000Z/2030Z/2100Z/2130Z/2200Z/2231Z/0100Z/0130Z/0200Z/0230Z): sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

## Seções de marketing presentes no texto

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (1 ocorrência no HTML salvo).
- Rodapé "© 2026 Zion Tech Group" (1 ocorrência).
- Blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` (1 ocorrência cada) — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente 1 ocorrência.

## Veredito

Homepage saudável pelo script (exit 0, `✅ Homepage OK`) e verificada ao vivo por conteúdo: HTTP 200, title normal, 0/7 indicadores de build-failed, build byte-idêntico ao estável desde 0001Z. Sem fallback de build falhado. Script intacto.