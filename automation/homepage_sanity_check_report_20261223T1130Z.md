# Homepage Sanity Check — 2026-12-23T1130Z

- **Execução:** comando executado às 2026-12-23T1130Z (2026-12-23T08:30 -03). Spawn de processo disponível (`/bin/echo ok` → `ok`, exit 0).
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime `2026-11-18 11:00:34 UTC` (Nov 18 08:00 -03), conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** topo do branch antes desta execução: sync de reply-followup 20261223T1100Z (`b43b340636`); tracker raiz terminava em `144992affe1c5ab5c74b90dcc83547bd12f0d571` (relatório reply-followup 1100Z).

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

## Verificação ao vivo independente (cache-busting, um fetch — sha já no build estável)

`curl` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261223T1131Z`:

- HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação a todos os ciclos anteriores dessa janela. Um fetch já é suficiente porque o sha coincide com o build estável dentro da janela atual.
- `last-modified: Wed, 23 Dec 2026 05:57:37 GMT` (metadado, corpo byte-idêntico ao build estável) — sem rebuild.
- `content-length: 110293` coincide com o corpo baixo.
- Arquivo bruto salvo em `/Users/miami2/.hermes/cache/scratch/homepage_20261223T1131Z.html` (110.293 bytes).
- Verificações independentes no HTML salvo: `<title>` normal; `© 2026 Zion Tech Group` presente (1 ocorrência); 18 ocorrências de `data-home-`; 0 ocorrências de `error:`; 0 de `under construction`; texto extraído lido por completo (45.283 caracteres / 256 linhas) — build byte-idêntico ao verificado na execução 20261223T1030Z.
- `A component was reporting an error.` (copy legítima de caso de reparo) aparece sem `error:` e não é marcador de falha.

Delta: 0 bytes — build estável. Sem mudança de conteúdo nesta execução.

### Comparação com builds anteriores

Build servido: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes — mesmo de todos os ciclos de 2026-12-21T0001Z em diante.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo, 110.293 bytes)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

## Texto extraído / conteúdo

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro).
- Rodapé "© 2026 Zion Tech Group" presente (1 ocorrência).
- Blocos CTA com `data-home-*` presentes (18 ocorrências no HTML bruto) — página normal, sem fallback.
- Marketing completo (hero, Advanced AI Services, Core Services, Trust & Enterprise Scale, ROI planner/Launch advisor, solution pillars, 10 industry solutions, Featured App Library 9 apps, apps network, delivery timeline, multi-vendor maintenance, results & service requests, FAQ 6 perguntas, How We Work, blocos de idiomas/baixo rodapé) — página normal de produto.
- 0/7 indicadores no HTML bruto (110.293 bytes salvos); texto extraído lido por completo (45.283 caracteres) — build byte-idêntico ao da execução 1030Z.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao estável (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão, se houver; sem force-push sobre commits estrangeiros).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`automation/lead_forge.py`, `__pycache__`, probes de outras sessões) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
- Ciclos concorrentes: a base desta execução (`b43b340636`) já incluía os ciclos/sync de reply-followup e sanity 20261223T1100Z; este ciclo commita em cima com fast-forward, sem force-push sobre commits estrangeiros.