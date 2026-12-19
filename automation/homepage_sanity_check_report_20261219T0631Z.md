# Homepage Sanity Check — 2026-12-19T0631Z

- **Execução:** 2026-12-19 03:31 -03 (UTC 2026-12-19T0631Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do relatório de 0600Z, igual a `origin`.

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

`curl -sS 'https://ziontechgroup.com/?v=20261219T0631Z'` (sem `--compressed`, HTML bruto) e leitura do arquivo salvo: HTTP **200**, **108.310 bytes** brutos, 107.772 caracteres, sha256 `af6340f1469d8106de688ac5129c3eb5bc09a7f991818374eeeeab1f3bdca07d`. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

- **Estabilidade:** duas buscas independentes a 13 s de distância (063123Z e 063136Z) retornaram o mesmo sha256 `af6340f1…` e o mesmo tamanho (108.310 B) — conteúdo estável, não transient/mitigação de cache.
- **Diff contra o build anterior estável (108.155 B, sha `9408bff1…`, válido de 1502Z a 0600Z):** **+155 bytes** = **um único `<a>` adicionado**. Não há remoção nem troca de conteúdo; `A_mid=155` / `B_mid=0` no diff por prefixo/sufixo comum.
  - Acréscimo exato, entre "Estimate time saved" e `</article>`, na seção de piloto:
    `<a href="/zion-app-network/app-to-pilot-paths-2026.html#pilot-unit-cost-example" hreflang="en" data-pilot-cost-example>Compare cost per correct result</a>`
  - O build anterior (108.155 B) contém **0** ocorrências do texto "Compare cost per correct result"; o atual contém **1**.
- **Endpoint adicionado validado:** `https://ziontechgroup.com/zion-app-network/app-to-pilot-paths-2026.html#pilot-unit-cost-example` → **200** (12.173 B), igual com e sem fragmento. Link não quebrado.
- **Origem da edição:** busca por `app-to-pilot-paths-2026` em `*.ts/*.tsx/*.js/*.jsx/*.json/*.md` do repo (excluindo `node_modules`) retorna **0** — o âncora não está na fonte atual; aparece só no HTML servido. Registrado como edição de conteúdo de build/serviço, sem alteração no script.

### Contagem independente dos 7 indicadores sobre o HTML atual (arquivo salvo, sem depender do script)

Case-sensitive no arquivo completo: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.

- `under construction`: 0 (case-insensitive).
- `maintenance`: 8 ocorrências, todas em contexto legítimo de produto/serviço ("maintenance" como termo de serviço), não em página de manutenção/downtime.
- Nuances de rigor: `error` sem dois-pontos apenas em frase legítima de copy ("A component was reporting an error."); `fallback` aparece como copy de produto ("Multi-model routing, fallback, cost optimization"), não como página de fallback. Nenhum marcador real.
- Seções de marketing presentes: título normal, rodapé "© 2026 Zion Tech Group", cartões de conteúdo (ex.: `field-calculators`, seção de piloto com os dois links de CTA intactos mais o novo) — página normal, sem página de construção/erro.

## Endpoints referenciados (regressão de link)

- `https://ziontechgroup.com/apps-network/` → **200** (66.637 B)
- `https://ziontechgroup.com/apps/` → **200** (32.005 B)
- `https://ziontechgroup.com/zion-app-network/app-to-pilot-paths-2026.html` → **200** (12.173 B)

Todos 200 — as edições de conteúdo dos ciclos anteriores seguem válidas.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. 0/7 indicadores, título normal, conteúdo de marketing completo. Nesta execução houve **1 edição de conteúdo legítima** (+155 B: um CTA novo, link válido 200).
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`. Script intacto (hash/mtime inalterados).

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (com a espera de ~20 s se a API estiver atrasada; `git ls-remote` é a referência autoritativa da ref).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). Isso inclui `M outreach-send-log.jsonl` e os arquivos não rastreados do workspace (probes de rota/sitemap, relatórios antigos não rastreados, `_cron_probe_content.py`, etc.).
- O tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). `automation/.cron_last_commit_tracker` permanece parado e fora do fluxo — não foi tocado.
- Ciclos concorrentes de 0500Z/0530Z/0600Z já haviam commitado nesta branch antes desta execução; esta é a execução 0631Z, com relatório próprio.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.

## Post-mortem

- **O que funcionou:** spawn normal (`/bin/echo ok` exit 0); comando exato com exit 0 e saída esperada; verificação independente com cache-busting identificou o aumento de 155 B e o diff apontou exatamente um `<a>` novo; validação do endpoint novo (200) e contagem independente dos 7 indicadores no arquivo bruto; `git add` por caminho explícito isola o relatório; push e verificação local==origin==ls-remote==API.
- **O que poderia ser melhor:** confundir o sentido do diff no primeiro (`A_mid`/`B_mid` foi lido como remoção); a checagem de ocorrência por arquivo antes de concluir evitou o erro — regra: sempre confirmar direção do diff com contagem de ocorrência em ambos os lados.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz) com o SHA do commit do relatório, push e verificar local==origin==API. Não deixar o relatório só local.]
- [SHA/bytes diferentes do ciclo anterior] → [Fazer diff por prefixo/sufixo comum para isolar o trecho alterado e confirmar a DIRECINÃO (adição vs remoção) com contagem de ocorrência nos dois arquivos; validar o endpoint novo/removido com 200 antes de classificar como edição legítima — nunca chamar de build-failed só pelo tamanho.]

## Gap check

- Sem improviso de regra nova: o fluxo estava coberto pela skill `homepage-sanity-check` (path do tracker, add explícito, verificação de SHA, regra de não enumerar SHA no corpo). Um GAP real apareceu: a skill não instrui a **determinar a direção** de um diff de tamanho diferente — adicionada como regra acima. Nenhuma outra lacuna.