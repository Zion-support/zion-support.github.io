# Homepage Sanity Check — 2026-12-20T0100Z

- **Execução:** comando executado às 2026-12-20T0101Z (2026-12-19T22:01 -03); re-fetches ao vivo com cache-busting em 0109Z e 0110Z (dois fetches ~13 s apart, mesma sessão HTTP/2 — mesmo sha) e verificação de headers em 0111Z.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `b811c6af93` (relatório de 0030Z, corrigido), igual ao estado de `origin`/`ls-remote`/GitHub API antes desta execução (`e1357514c3`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução. Saída real do comando exato:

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

- Fetch 1 — 2026-12-20T0109Z: HTTP **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Fetch 2 — 2026-12-20T0110Z: HTTP **200**, 110.293 bytes brutos, mesmo sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- HEAD — 2026-12-20T0111Z: HTTP **200**, `content-length: 110293`, `etag: "6b26f44a-1aed5"`, `last-modified: Sat, 19 Dec 2026 21:16:58 GMT`.

As duas buscas foram **idênticas** — build estável nesta janela. O `last-modified` varia em 1 s contra 0030Z (21:16:59 GMT), mas o HTML entregue é byte-a-byte o mesmo — metadado de deploy/ETag, não um rebuild.

### Comparação com o build de 0030Z

Build registrado em 0030Z: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

**Delta: 0 bytes — nenhuma edição de conteúdo desde 0030Z (nem desde 0001Z).** O build servido é o mesmo de 1932Z–0030Z; continua sendo o build estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo em 0109Z)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0. `maintenance` aparece em contexto legítimo de produto/serviço (janela de manutenção, manutenção preditiva, Multi-Vendor Maintenance, Patch Window Planner), não em página de manutenção/downtime.

## Seções de marketing presentes no texto

Hero / "Design, Launch, and Scale AI Operations With Confidence", CTA final, rodapé "© 2026 Zion Tech Group" (1 ocorrência no HTML bruto) e os blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` (1 ocorrência cada) — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente 1 ocorrência. `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions".

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao de 0030Z (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.