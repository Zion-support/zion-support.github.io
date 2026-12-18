# Homepage Sanity Check — 2026-12-18T1531Z

- **Execução:** 2026-12-18 12:31 -03 (UTC 2026-12-18T1531Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores; o script na raiz do repo é outra variante e não foi usado)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de sync de 1502Z; HEAD antes era esse mesmo commit de sync (`e73b755cde10d3ad5881fda59baac506e050bbc9`), igual a `origin`.

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato (primeira e única tentativa, sem falha de DNS):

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

> Nota de leitura: o `Content-Length: 107617 bytes` impresso é `len(resp.text)` (string HTML), não bytes de transferência — o corpo real é 108.155 bytes. Esse artefato existe desde o script original e não afeta o veredito.

## Verificação ao vivo independente (cache-busting)

`requests` com sessão e User-Agent próprio sobre `https://ziontechgroup.com/` (sem cache-busting; a sessão já é uma requisição nova) e `curl` com `?v=20261218T1531Z` (sem `--compressed` para o hash bruto): HTTP **200**, **108.155 bytes** de conteúdo, sha256 `9408bff1194a5670f510571b19d1bc0b0a997100ee018e0f7119e6e4ec3edeb2` — **idêntico ao ciclo de 1502Z**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- Texto visível extraído (BeautifulSoup `html.parser`, `get_text(separator=" ", strip=True)`): **44.272 caracteres**.
- Os 7 indicadores do script sobre esse texto, conferidos por contagem independente: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Nuances de rigor: `error` sem dois-pontos apenas em frases de copy legítima; `fallback` aparece como copy de produto ("Multi-model routing, fallback, cost optimization"), não como página de fallback. Nenhum marcador real.
- `maintenance`: 7 ocorrências em contexto legítimo de produto/serviço — não é página de manutenção/downtime.
- Seções de marketing presentes no HTML: hero "Design, Launch, and Scale AI Operations With Confidence", "AI Delivery Studio", Discovery, AI consulting/automation plans, engagement models e CTA final — página normal, sem página de construção/erro.

## Estabilidade de conteúdo

- SHA do HTML estável: `9408bff1194a5670f510571b19d1bc0b0a997100ee018e0f7119e6e4ec3edeb2` (108.155 bytes) desde o ciclo de **1502Z** — esta execução (1531Z) não tem edição de conteúdo em relação ao ciclo anterior.
- A única mudança de conteúdo das últimas horas foi o de 1502Z (+16 bytes = dois `href` `/apps/` → `/apps-network/`), já registrada no relatório de 1502Z; ambos os endpoints respondem 200. Nenhuma alteração nova nesta execução.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O html tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumeração de SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`; a branch tem centenas de entradas não commitadas de outros ciclos).
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.

## Post-mortem

- **O que funcionou:** spawn normal, comando exato com exit 0 e saída esperada na primeira tentativa; verificação independente com hash bruto confirmou 0/7 e estabilidade exata (mesmo sha256) em relação ao ciclo de 1502Z; `git add` por caminho explícito isola o relatório; push e verificação local==origin==ls-remote==API.
- **O que poderia ser melhor:** o tracker de raiz continua incompleto vs. a cadeia real de commits (só relatórios, sem SHAs de commits de sync); vale padronizar append de todos os SHAs.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz) com o SHA do commit do relatório, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Homepage com estabilidade entre ciclos] → [Comparar sha256/bytes contra o HTML anterior; mesmo sha e mesmo tamanho = sem edição de conteúdo — registrar estabilidade explícita em vez de repetir "idêntico a todos os ciclos".]