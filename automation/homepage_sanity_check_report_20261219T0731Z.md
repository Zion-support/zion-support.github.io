# Homepage Sanity Check — 2026-12-19T0731Z

- **Execução:** 2026-12-19 04:31 -03 (UTC 2026-12-19T0731Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do sync de 0700Z (`dc886e596f`), igual a `origin` e ao API.

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 107772 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

## Verificação ao vivo independente (cache-busting)

`curl -sS 'https://ziontechgroup.com/?v=20261219T0731Z'` (sem `--compressed`, HTML bruto) e leitura do arquivo salvo: HTTP **200**, **108.310 bytes** brutos, 107.772 caracteres, sha256 `af6340f1469d8106de688ac5129c3eb5bc09a7f991818374eeeeab1f3bdca07d`. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- **Estabilidade:** sha256 e tamanho **idênticos** ao build de 0700Z e de 0631Z (108.310 B / `af6340f1…`) — **nenhuma mudança de conteúdo** nesta execução. O build anterior estável antes da edição de 0631Z (108.155 B, sha `9408bff1…`) segue substituído pelo CTA de +155 B registrado em 0631Z.
- **Diff contra o build anterior estável:** sem diferença (mesmo sha). A única edição de conteúdo acumulada continua sendo a de 0631Z: +155 B = um único `<a>` adicionado (`/zion-app-network/app-to-pilot-paths-2026.html#pilot-unit-cost-example`, "Compare cost per correct result"), endpoint 200 (12.173 B) e ausente da fonte do repo (busca em `*.ts/*.tsx/*.js/*.jsx/*.json/*.md` excluindo `node_modules` retorna 0).

### Contagem independente dos 7 indicadores sobre o HTML atual (arquivo salvo, sem depender do script)

Case-insensitive no arquivo completo: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.

- `under construction`: 0 (case-insensitive).
- Nuances de rigor: `error` sem dois-pontos apenas em frase legítima de copy ("A component was reporting an error."); `fallback` aparece como copy de produto ("Multi-model routing, fallback, cost optimization"), não como página de fallback. Nenhum marcador real.
- Seções de marketing presentes: título normal, rodapé "© 2026 Zion Tech Group", cartões de conteúdo (ex.: `field-calculators`, seção de piloto com os três links de CTA) — página normal, sem página de construção/erro.

## Endpoints referenciados (regressão de link)

- `https://ziontechgroup.com/apps-network/` → **200** (66.637 B)
- `https://ziontechgroup.com/apps/` → **200** (32.005 B)
- `https://ziontechgroup.com/zion-app-network/app-to-pilot-paths-2026.html` → **200** (12.173 B)

Todos 200 — a edição de conteúdo de 0631Z segue válida.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. 0/7 indicadores, título normal, conteúdo de marketing completo. Nesta execução **sem mudança de conteúdo** (sha idêntico a 0700Z/0631Z).
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`. Script intacto (hash/mtime inalterados).

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (com a espera de ~20 s se a API estiver atrasada; `git ls-remote` é a referência autoritativa da ref).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). Isso inclui `M outreach-send-log.jsonl` e os arquivos não rastreados do workspace (probes de rota/sitemap, relatórios antigos não rastreados, `_cron_probe_content.py`, etc.).
- O tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). `automation/.cron_last_commit_tracker` permanece parado e fora do fluxo — não foi tocado.
- Ciclos concorrentes de 0700Z já haviam commitado nesta branch antes desta execução; esta é a execução 0731Z, com relatório próprio.

## Post-mortem

- **O que funcionou:** spawn normal (`/bin/echo ok` exit 0); comando exato com exit 0 e saída esperada; verificação independente com cache-busting identificou sha idêntico a 0700Z (nenhuma mudança); contagem independente dos 7 indicadores no arquivo bruto; `git add` por caminho explícito isola o relatório; push e verificação local==origin==ls-remote==API.
- **O que poderia ser melhor:** nada de novo — o fluxo já cobre a verificação de estabilidade por sha; manter a leitura explícita do arquivo salvo em vez de confiar em `search_files` degradado.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz) com o SHA do commit do relatório, push e verificar local==origin==API. Não deixar o relatório só local.]
- [HTML com sha/bytes iguais ao ciclo anterior] → [Registrar estabilidade como "sem mudança de conteúdo" e não reabrir o diff; se o sha mudar, isolar o trecho por prefixo/sufixo e confirmar direção com contagem de ocorrência antes de classificar.]

## Gap check

- Sem improviso de regra nova: o fluxo estava coberto pela skill `homepage-sanity-check` (path do tracker, add explícito, verificação de SHA, regra de não enumerar SHA no corpo). Nenhuma lacuna real nesta execução.