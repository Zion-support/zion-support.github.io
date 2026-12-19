# Homepage Sanity Check — 2026-12-19T1848Z

- **Execução:** comando executado às 2026-12-19T1831Z (15:31 -03); verificações ao vivo com re-fetch em 1835Z e 1848Z (15:35/15:48 -03)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de relatório de 1730Z, igual ao estado de `origin` antes desta execução (`local == origin == ls-remote == GitHub API`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0; `git status --short` → exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 109439 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (109.439); o HTML bruto baixo com `curl` sem `--compressed` tem 110.133 bytes (build atual em 1848Z).

## Verificação ao vivo independente (cache-busting)

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting:

- Fetch 1 — 2026-12-19T1835Z: HTTP **200**, 109.979 bytes brutos, 109.439 caracteres, sha256 `fd2760d8efa40f3f1ab66b5314efc4b40b17ff03464eee63d581fb4ca907eb70`.
- Fetch 2 — 2026-12-19T1848Z: HTTP **200**, 110.133 bytes brutos, 109.593 caracteres, sha256 `3ba91a005f7fb653e32165fe5b994b40cf8a6cc1e12323520cf4cde0d2a25c1e`.

As duas buscas **não** foram idênticas: houve edição de conteúdo entre elas. O build atual (1848Z) é o de referência desta execução; o fetch anterior é registrado abaixo para rastreio.

### Edições de conteúdo vs build estável de 1700Z

Build estável anterior: sha256 `3536fd3a99bcc0755eefd25d8c1fb428347c13acbed437d3389bd4caab54b7c5`, 109.763 bytes (registrado em 1700Z/1730Z). Diff de HTML bruto (inserções/remoções isoladas por prefixo/sufixo e contagem de ocorrências):

1. **1835Z — +216 B, uma única inserção, zero remoções:** bloco `<p data-home-illustrative-workload>` com link `/sla-risk-forecaster/#workload-calculator` ("Try the illustrative workload calculator…").
2. **1848Z — +154 B, uma única inserção, zero remoções:** bloco `<p data-home-procurement-scope>` com link `/ai-procurement-copilot/#scope-example` ("Fictional example: compare quotes for the same scope").

Nenhuma remoção de conteúdo; o delta total (+370 B desde 1700Z) é composto somente por esses dois blocos. Ambos os endpoints respondem **200**: `/sla-risk-forecaster/` (5.648 B) e `/ai-procurement-copilot/` (4.655 B), com o fragmento `#workload-calculator` presente no HTML de `/sla-risk-forecaster/`. Os blocos **não** estão em `app/page.tsx` (grep 0) — são edições publicadas por outro processo/sessão, não por build local.

**Classificação:** edições de conteúdo legítimas (links para páginas existentes, 200), **não** instabilidade e **não** falha de build. A página continua servindo o mesmo layout/marketing com CTAs adicionados.

### Indicadores (conferidos no arquivo completo salvo do build 1848Z)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0. `under construction`: 0. `maintenance`: 7 ocorrências, todas em contexto legítimo de produto/serviço, não em página de manutenção/downtime.

Seções de marketing presentes no texto completo salvo: hero, "AI Delivery Studio", Discovery, planos de consulting/automação, engagement models, CTA final, seção "Explore the Zion apps network by goal" e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Havia edições de conteúdo ao vivo entre 1700Z e 1848Z (dois blocos CTA, ambos apontando para endpoints 200) — registradas como edições, não como estabilidade nem como falha.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.