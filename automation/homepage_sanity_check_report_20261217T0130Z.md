# Homepage Sanity Check — 2026-12-17T0130Z

- **Execução:** 2026-12-16 22:30 -03 (UTC 2026-12-17T0130Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34 (-03), conteúdo **intacto** (mesmo sha256 das execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `dfe1d781a059`; HEAD antes = `a9b1bac69e`; `local == origin == GitHub API` antes (`a9b1bac69ec615a606627a68e52dbf931a85c242`, confirmado por `git ls-remote`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato:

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

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0**.

## Verificação ao vivo independente (cache-busting)

`curl -sS -m 30 'https://ziontechgroup.com/?v=20261217T0130Z'` (sem `--compressed`): HTTP **200**, **108.139 bytes** brutos, sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5` — **idêntico** aos ciclos de 2026-12-16T1700Z–2330Z e de 2026-12-17T0100Z, ou seja, **sem edição de conteúdo entre ciclos**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- Os 7 indicadores do script sobre o texto completo, conferidos por contagem em Python: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Nuances de rigor: `maintenance` só em copy legítima de produto; `error` em "A component was reporting an error." sem dois-pontos; `fallback` em "Multi-model routing, fallback, cost optimization." é copy de produto; "Build Failure Explainer" é card de produto. Nenhum marcador real.
- Nota de métrica: o script mede `len(resp.text)` (107.601 caracteres decodificados); o `curl` mede 108.139 bytes brutos — mesma página, métricas diferentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`: `8c4effb1c4`, seguido do commit de sync `ceeab67698` que o registra em `.cron_last_commit_tracker` (`sync: cron-last-commit tracker with report 20261217T0130Z`).
- Commits de preenchimento de SHAs: `3d78948fde` e `318e8d9b5e`; o commit de sync final é o commit entregue e registra `318e8d9b5e` em `.cron_last_commit_tracker` (`sync: cron-last-commit tracker with report final 20261217T0130Z`).
- Push feito e verificação `local == origin == GitHub API` confirmada após o último push. Este commit final é o estado entregue (relatório + tracker com os SHAs).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`; a branch tem centenas de entradas não commitadas de outros ciclos).
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.

## Post-mortem

- **O que funcionou:** spawn normal, comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7 e sha256 de HTML idêntico a todos os ciclos anteriores (estabilidade de conteúdo); `git add` por caminho explícito isola o relatório; push e verificação local==origin==API.
- **O que poderia ser melhor:** o tracker de raiz continua incompleto vs. a cadeia real de commits; vale padronizar append de todos os SHAs.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz), push e verificar local==origin==API. Não deixar o relatório só local.]