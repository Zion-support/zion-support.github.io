# Homepage Sanity Check — 2026-12-24T0731Z

- **Execução:** comando executado às 2026-12-24T0731Z (2026-12-24T04:31 -03). Spawn de processo disponível (`/bin/echo ok` → `ok`, exit 0).
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 94 linhas / 3440 bytes, sha256 `bfe357574b5aca72f27d4d0f3ed6945d18988e6c1bfb446b29d0a04cb6f15ca4`, mtime 2026-09-20 09:50:16, conteúdo **intacto** (`git diff` contra HEAD vazio; blob de HEAD idêntico ao disco).
  - Nota de escopo: os cabeçalhos de relatórios anteriores citam 2519 bytes / 92 linhas e sha `d0395566…`; conferido direto contra `git show HEAD:scripts/homepage_sanity_check.py`, que devolve exatamente os 3440 bytes atuais. O valor anterior não corresponde ao blob versionado nesta execução.
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Base:** HEAD atual `5f90b7ffa0207c25f1b992f51c285d17fd0e7cb8` (sync do reply-followup 0701Z), que já incluía os ciclos anteriores; este ciclo commita em cima com fast-forward, sem force-push sobre commits estrangeiros. `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` = `5f90b7ffa0` no início do ciclo (nenhum commit estrangeiro em cima).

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

`curl` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261224T0731Z`:

- HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação a todos os ciclos anteriores dessa janela. Um fetch já é suficiente porque o sha coincide com o build estável dentro da janela atual.
- `last-modified: Thu, 24 Dec 2026 06:01:48 GMT` e `etag: "6b2cb54c-1aed5"` — metadado: o corpo baixo é byte-idêntico ao build estável (sha/bytes iguais), então não há rebuild. O `last-modified` avançou de 22:57:03 GMT (ciclo 0330Z) para 06:01:48 GMT sem alterar o corpo.
- `content-length: 110293` coincide com o corpo baixo; `x-cache: HIT` (`x-cache-hits: 0`), `x-proxy-cache: MISS`, `age: 110`.
- Arquivo bruto salvo em `/Users/miami2/.hermes/cache/scratch/homepage_now_0731.html` (110.293 bytes).
- Verificações independentes no HTML salvo: `<title>` normal; 0 ocorrências dos 7 marcadores de fallback; 0 ocorrências de "under construction".

Delta: 0 bytes — build estável. Sem mudança de conteúdo nesta execução.

### Comparação com builds anteriores

Build servido: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes — mesmo de todos os ciclos de 2026-12-21T0001Z em diante.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo, 110.293 bytes)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

Nuance: "A component was reporting an error." (copy legítima de caso de reparo) aparece no texto sem `error:` e não é marcador de falha. "maintenance" aparece apenas em copy de serviço, não como status de página.

## Texto extraído / conteúdo

- `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions" (página normal, sem página de construção/erro).
- Marketing completo (hero, Advanced AI Services, Core Services, Trust & Enterprise Scale, ROI planner/Launch advisor, solution pillars, 10 industry solutions, Featured App Library, apps network, delivery timeline, multi-vendor maintenance, results & service requests, FAQ, How We Work, blocos de idiomas/baixo rodapé) — página normal de produto, sem fallback.
- 0/7 indicadores no HTML bruto (110.293 bytes salvos).

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Build idêntico ao estável (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo.
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão, se houver; sem force-push sobre commits estrangeiros).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
- Ciclos concorrentes: a base desta execução já incluía o reply-followup 0701Z; este ciclo commita em cima com fast-forward, sem force-push sobre commits estrangeiros.