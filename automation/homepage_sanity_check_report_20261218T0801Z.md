# Homepage Sanity Check — 2026-12-18T0801Z

- **Execução:** 2026-12-18 05:01 -03 (UTC 2026-12-18T0801Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, conteúdo **intacto** (mesmo sha256 das execuções anteriores; o script na raiz do repo é outra variante e não foi usado)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA `a05aa7abee` (relatório de 0730Z); HEAD antes era `bc8b6ef037` (tracker sync de 0730Z).
- **Contexto de concorrência:** ciclos anteriores rodaram 30 min antes (0700Z / 04:00 -03 e 0730Z / 04:30 -03) e já commitaram relatório + sync (`7cca41c9fa` → `aa0392a0ec` → `a05aa7abee` → `bc8b6ef037`). Esta execução é um ciclo novo, com verificação independente própria; não foi deduplicada contra eles porque o conteúdo verificado é o mesmo e o registro de entrega continua no tracker.

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0; `date -u` respondeu `Fri Dec 18 08:01:34 UTC 2026`). Saída real do comando exato:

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

`curl -sS -o /Users/miami2/.hermes/cache/scratch/hp_20261218T0801Z.html 'https://ziontechgroup.com/?v=20261218T0801Z'` (sem `--compressed`): HTTP **200**, **108.139 bytes** brutos, sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5` — **idêntico** a todos os ciclos anteriores (2026-12-16T1700Z–2026-12-18T0730Z), ou seja, **sem edição de conteúdo entre ciclos**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- Os 7 indicadores do script sobre o texto extraído (BeautifulSoup `get_text(separator=" ", strip=True)`, **44.272 caracteres**), conferidos por contagem sobre o HTML: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Nuances de rigor: `error` sem dois-pontos aparece 2 vezes, apenas em copy legítima; `fallback` aparece 1 vez, apenas como copy de produto ("Multi-model routing, fallback, cost optimization" — orquestração de modelo, não página de fallback); "Build Failure Explainer" é nome de produto (1 ocorrência), não marcador de falha. Nenhum marcador real.
- `maintenance`: ocorrências só em contexto legítimo de produto/serviço (janelas de manutenção, manutenção preditiva, janela de patch, manutenção multi-fornecedor) — não é página de manutenção/downtime.
- Nota de métrica: o script mede `len(resp.text)` = **107.601 caracteres** (o rótulo "bytes" do print é do HTML, não do texto); o `curl` mede **108.139 bytes** brutos — mesma página, métricas diferentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs ficam no tracker, não neste corpo (regra: sem enumeração de SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`; a branch tem centenas de entradas não commitadas de outros ciclos).
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). O `automation/.cron_last_commit_tracker` é uma cópia parada, fora do fluxo de sync; nesta execução o append do SHA do relatório foi feito no tracker de raiz, e a cópia de `automation/` não foi usada nem modificada pelo fluxo.

## Post-mortem

- **O que funcionou:** spawn normal, comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7 e sha256 de HTML idêntico a todos os ciclos anteriores (estabilidade de conteúdo); `git add` por caminho explícito isola o relatório; push e verificação local==origin==API.
- **O que poderia ser melhor:** o tracker de raiz continua incompleto vs. a cadeia real de commits (só relatórios, sem SHAs de commits de sync); vale padronizar append de todos os SHAs.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz) com o SHA do commit do relatório, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Sanity check de homepage em ciclo com concorrência] → [Confirmar se há commit de ciclo anterior na mesma janela e registrá-lo no corpo do relatório como contexto, sem deduplicar a verificação; cada ciclo precisa de relatório próprio.]
