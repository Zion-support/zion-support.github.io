# Homepage Sanity Check — 2026-12-18T2000Z

- **Execução:** 2026-12-18 17:19 -03 (UTC 2026-12-18T2019Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00, conteúdo **intacto** (idêntico ao ciclo de 1930Z)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Interpretador:** `python3` resolveu para `/usr/local/opt/python@3.14/bin/python3.14` (3.14.7, com `bs4`/`requests`). Primeira tentativa rodou limpo, sem retry de falha.
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de sync de 1930Z (`f7b785158c…`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 107617 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

## Verificação ao vivo independente (cache-busting)

`curl -sS 'https://ziontechgroup.com/?v=20261218T2019Z'` (sem `--compressed`, HTML bruto) e leitura do arquivo salvo: HTTP **200**, **108.155 bytes**, 107.617 caracteres, sha256 `9408bff1194a5670f510571b19d1bc0b0a997100ee018e0f7119e6e4ec3edeb2`. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- **Sha256 idêntico ao ciclo de 1930Z (e a 1832Z, 1801Z, 1502Z)** — **não houve edição de conteúdo** desde a edição de 1502Z. O conteúdo continua sendo o do ciclo de 1502Z (108.155 bytes / 107.617 caracteres), que já difere do ciclo de 1400Z (108.139 bytes, sha `6ff89e51…`) apenas pelos dois `href` `/apps/` → `/apps-network/`.
- Os 7 indicadores do script sobre o HTML baixado, conferidos por contagem independente: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Nuances de rigor: `error` sem dois-pontos apenas em frase legítima de copy ("A component was reporting an error."); `fallback` aparece como copy de produto ("Multi-model routing, fallback, cost optimization"), não como página de fallback. Nenhum marcador real.
- `maintenance`: ocorrências apenas em contexto legítimo de produto/serviço — não é página de manutenção/downtime.
- Seções de marketing presentes no HTML: hero "Design, Launch, and Scale AI Operations With Confidence", "AI Delivery Studio", Discovery, AI consulting/automation plans (R$499 / US$499 / R$8.000 / US$8.000), engagement models, CTA final — página normal, sem página de construção/erro.

### Endpoints referenciados (regressão de link)

- `https://ziontechgroup.com/apps-network/` → **200** (66.637 bytes)
- `https://ziontechgroup.com/apps/` → **200** (32.005 bytes)

Ambos responderam 200 nesta execução, com os mesmos tamanhos do ciclo de 1930Z, então a edição de conteúdo de 1502Z continua válida (sem link quebrado).

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O HTML tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7. Sem edição de conteúdo novo neste ciclo.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumeração de SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`; a branch tem centenas de entradas não commitadas de outros ciclos).
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.

## Post-mortem

- **O que funcionou:** spawn normal; comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7 e sha256 idêntico ao ciclo de 1930Z, provando ausência de edição de conteúdo neste ciclo; `git add` por caminho explícito isola o relatório; push e verificação local==origin==API.
- **O que poderia ser melhor:** nada novo neste ciclo; manter o `PATH` com `/Users/miami2/.local/bin` antes do `python3` do sandbox para que o primeiro erro do run seja sempre de rede/conteúdo, não de dependência faltando no interpretador do agente.