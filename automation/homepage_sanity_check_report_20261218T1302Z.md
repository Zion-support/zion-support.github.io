# Homepage Sanity Check — 2026-12-18T1302Z

- **Execução:** 2026-12-18 10:02 -03 (UTC 2026-12-18T1302Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto**. O script na raiz do repo (`../scripts/homepage_sanity_check.py`) é outra variante (3440 bytes) e **não** foi usado.
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do relatório do ciclo de 1231Z (`d2d118bd44`); HEAD antes era o commit de sync de 1231Z (`f6c1116ad1`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato (segunda execução — a primeira falhou com `NameResolutionError` transitório, exit 2, DNS; a reexecução imediata do mesmo comando retornou exit 0):

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 107601 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

## Verificação ao vivo independente (cache-busting)

`curl -sS -o /Users/miami2/.hermes/cache/scratch/hp_now_20261218T1302Z.html 'https://ziontechgroup.com/?v=20261218T1302Z'` (sem `--compressed`): HTTP **200**, **108.139 bytes** brutos, sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5` — **idêntico** ao arquivo de 1231Z rebaixado nesta execução e a todos os ciclos anteriores (2026-12-16T1700Z–2026-12-18T1302Z), ou seja, **sem edição de conteúdo entre ciclos**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- Os 7 indicadores do script sobre o texto extraído (BeautifulSoup `html.parser`, `get_text(separator=" ", strip=True)`), conferidos por contagem independente sobre o HTML baixado: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0. Texto extraído: 44.272 caracteres.
- `under construction`: 0.
- Nuances de rigor: `error` sem dois-pontos apenas em frases de copy legítima; `fallback` aparece 1× apenas como copy de produto ("Multi-model routing, fallback, cost optimization"); "Build Failure Explainer" é nome de produto (1 ocorrência). Nenhum marcador real.
- `maintenance`: 7 ocorrências em contexto legítimo de produto/serviço — não é página de manutenção/downtime.
- Seções de marketing presentes no HTML: "AI Delivery Studio" (1), "Discovery" (76), "Pricing" (12), "engagement" (3), "Footer" (9), "Skip to main content" (1) — página normal, sem página de construção/erro.
- Nota de métrica: o script mede `len(resp.text)` = **107.601 caracteres** (o rótulo "bytes" do print é do HTML, não do texto); o `curl` mede **108.139 bytes** brutos — mesma página, métricas diferentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs ficam no tracker, não neste corpo (regra: sem enumeração de SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`; a branch tem centenas de entradas não commitadas de outros ciclos).
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.

## Post-mortem

- **O que funcionou:** spawn normal, comando exato com exit 0 e saída esperada (após uma falha transitória de DNS na primeira tentativa); verificação independente com cache-busting confirmou sha256 de HTML idêntico a todos os ciclos anteriores (estabilidade de conteúdo); `git add` por caminho explícito isola o relatório; push e verificação local==origin==API.
- **O que poderia ser melhor:** o tracker de raiz continua incompleto vs. a cadeia real de commits (só relatórios, sem SHAs de commits de sync); vale padronizar append de todos os SHAs. Registrar a falha transitória de DNS e a reexecução evita confundi-la com bloqueio de spawn.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz) com o SHA do commit do relatório, push e verificar local==origin==API. Não deixar o relatório só local. Um erro transitório de DNS não deve ser confundido com bloco de spawn: reexecutar uma vez e registrar.]