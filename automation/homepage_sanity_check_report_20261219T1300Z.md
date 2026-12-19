# Homepage Sanity Check — 2026-12-19T1300Z

- **Execução:** 2026-12-19 10:00 -03 (UTC 2026-12-19T1300Z) — comando executado às 13:00Z
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de relatório de 1230Z, igual ao estado de `origin` antes desta execução.

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0; `git status --short` → exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 108346 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (108.346); o HTML bruto baixo com `curl` sem `--compressed` tem 108.884 bytes.

## Verificação ao vivo independente (cache-busting)

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting: HTTP **200**, **108.884 bytes** brutos, 108.346 caracteres, sha256 `2e6edbf531e069e676d39cd7b5ee6ae3386743e17b35f625584dc8530e583b35`. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

Duas buscas com URLs distintas, ~13 s de intervalo, retornaram **idênticas** (mesmo sha256 `2e6edbf5…`) — página estável nesta janela.

### Edição de conteúdo vs 1230Z (não é estabilidade, não é falha)

O sha/bytes atuais (`2e6edbf5…`, 108.884 B) **differiram** do build estável de 1100Z/1230Z (`abf9594e…`, 108.761 B): **+123 bytes**. O delta corresponde exatamente a **um bloco único adicionado** na home em inglês:

```
<p data-home-cloud-budget-review><a href="/cloud-budget-guard/" hreflang="en">Review a fictional cloud budget (USD)</a></p>
```

(123 B brutos — confirmado por contagem de ocorrências: bloco presente 1× no HTML atual e ausente no build anterior; `data-home-cloud-budget-review` 1×.)

A origem é o deploy de conteúdo mais recente, **após** o build de 1230Z; o endpoint novo `/cloud-budget-guard/` responde **200** (4836 bytes). O bloco não aparece no código-fonte do repositório (`grep` em `app/` = 0 ocorrências), consistente com publicação via processo de build/content sync. Registrado como **edição de conteúdo**, nunca como estabilidade nem como falha.

### Indicadores (conferidos no arquivo completo salvo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0. `under construction`: 0. `maintenance`: 7 ocorrências, todas em contexto legítimo de produto/serviço, não em página de manutenção/downtime.

Seções de marketing presentes no texto completo salvo: hero, "AI Delivery Studio", Discovery, planos de consulting/automação, engagement models, CTA final, seção "Explore the Zion apps network by goal" e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O HTML tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7. Houve **uma edição de conteúdo** neste ciclo (+123 B, bloco CTA `/cloud-budget-guard/`, endpoint 200), a partir do build estável de 1230Z; dentro da janela atual (1300Z) a página estável (duas buscas idênticas em 13 s).
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
