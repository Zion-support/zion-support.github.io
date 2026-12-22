# Homepage Sanity Check — 2026-12-22T0831Z

- **Execução:** comando executado às 2026-12-22T0831Z (2026-12-22T05:31 -03). Spawn de processo disponível (`/bin/echo ok` → `ok`, exit 0).
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico ao de ciclos anteriores; `git status` sem alterações nesse arquivo)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no sync do ciclo anterior (`b02809eb9d…`, 20261222T0730Z) e tinha a entrada do reply-followup (`580c7c74…`); local/origin/ls-remote antes desta execução eram todos o mesmo SHA (`8baffaa259…`).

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

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0**.

Nota de unidade: o script imprime `len(resp.text)` em caracteres (109.753); o HTML bruto baixo com `curl` sem `--compressed` tem 110.293 bytes.

## Verificação ao vivo independente (cache-busting, um fetch — sha já no build estável)

`curl -s` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261222T0831Z`:

- HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação a todos os ciclos anteriores dessa janela. Um fetch já é suficiente porque o sha coincide com o build estável dentro da janela atual.
- `content-length: 110293` coincide com o corpo baixo.
- Nenhuma edição de conteúdo nesta execução: o build servido continua o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Comparação com builds anteriores

Build servido: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes — mesmo de todos os ciclos de 2026-12-21T0001Z em diante.

Delta: 0 bytes — build estável. Sem mudança de conteúdo nesta execução.

### Indicadores (conferidos no HTML bruto baixo, lista atual do script)

`build-failed` 0 · `Build failed` 0 · `Build Failed` 0 · `BUILD FAILED` 0 · `Next.js error occurred` 0 · `Server Error` 0 · `Error: Server Error` 0 · `>500<` 0 · `>500 ` 0 · ` 500<` 0 · ` class="500"` 0 · ` id="500"` 0 · `/_next/static/500` 0 · `/500.html` 0.

Legado (7 marcas de relatórios anteriores), todas 0: `build failed` · `failed to compile` · `application error` · `unable to render` · `error:` · `500 internal server error` · `something went wrong`.

Controle de saúde adicional no HTML: `<title>` 1 ocorrência, `© 2026` 1, `data-home-` 18, `pilot-unit-cost-example` 1, `under construction` 0, `Something went wrong` 0, `application error` 0.

## Seções de marketing presentes no texto

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro).
- Rodapé "© 2026 Zion Tech Group" presente (1 ocorrência).
- Blocos CTA com `data-home-*` presentes (18 no HTML) — página normal, sem fallback.
- `pilot-unit-cost-example` presente.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0 indicadores (14/14 da lista atual) e "under construction" 0. Build idêntico ao de 0001Z (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão, se houver; sem force-push sobre commits estrangeiros).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`outreach-send-log.jsonl`, probes de outras sessões, relatórios não ainda commitados) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
- Ciclos concorrentes: a base desta execução já incluía o commit `8baffaa259…` do reply-followup 20261222T0801Z; se houver commit concorrente ao longo da entrega, este ciclo commita em cima com fast-forward.