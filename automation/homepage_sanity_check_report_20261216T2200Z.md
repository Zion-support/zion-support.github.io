# Homepage Sanity Check — 2026-12-16T2200Z

- **Execução:** 2026-12-16 19:00 -03 (UTC 2026-12-16T2200Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34 (-03), conteúdo **intacto** (mesmo sha256 das execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo, o usado pelos commits de sync) terminava em `577c2583746af99a931dd1796d3ff1eab8e2e082`; HEAD antes = `40ac2bbe10`; `local == origin == GitHub API` antes (`40ac2bbe10`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução. Saída real do comando exato:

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

`curl -sS -m 30 'https://ziontechgroup.com/?v=20261216T2200Z'` (sem `--compressed`): HTTP **200**, **108.139 bytes** brutos, sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5` — **idêntico** aos ciclos de 2026-12-16T1700Z/1730Z/1800Z/1830Z/1900Z/1930Z/2000Z/2030Z/2100Z/2130Z, ou seja, **sem edição de conteúdo entre ciclos**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions". 44.272 caracteres de texto visível (mesmo parser do script: BeautifulSoup `get_text(separator=" ", strip=True)`).

- Os 7 indicadores do script sobre o texto visível, conferidos por contagem: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Seções de marketing completas presentes (hero, "How We Work", CTA de plano, planos Consulting/Starter/Growth, footer real e links de idiomas).
- Nuances de rigor: `maintenance` só em copy legítima; `error` em "A component was reporting an error." sem dois-pontos; `fallback` em "Multi-model routing, fallback, cost optimization." é copy de produto; "Build Failure Explainer" é card de produto. Nenhum marcador real.
- Nota de métrica: o script mede `len(resp.text)` (107.601 caracteres decodificados); o `curl` mede 108.139 bytes brutos — mesma página, métricas diferentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`: `7090e77b0a358b9efae812d476e83e90f569a5ea` (deliverable), seguido do commit de sync `0cc8590d6ab43a204fa98df81cf123a47d97dbe4` que o registra em `.cron_last_commit_tracker`.
- Atualização pós-push (esta versão): commit de update com os SHAs de entrega (`7090e77b0a` / `0cc8590d6a`), seguido do commit de sync que registra o SHA de update. Push feito e verificação `local == origin == GitHub API` confirmada após o último push. Este commit final é o estado entregue (relatório + tracker com todos os SHAs).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`; a branch tem centenas de entradas não commitadas de outros ciclos).
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado em 18 linhas, fora do fluxo de sync — não foi tocado.

## Post-mortem

- **O que funcionou:** spawn normal, comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7 e sha256 de HTML idêntico ao ciclo anterior (estabilidade de conteúdo); `git add` por caminho explícito isolou o relatório; push e verificação local==origin==API.
- **O que poderia ser melhor:** o tracker de raiz tinha só 3 linhas (ciclos 11-13/11-16/11-16) e não acompanhava o histórico completo — vale padronizar append de todos os SHAs de entrega/sync e não misturar o arquivo de `automation/` com o de raiz. Também há muitos relatórios não commitados da branch de entrega; cada execução deve commitar só o seu.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar `.cron_last_commit_tracker` (raiz) com o SHA do sync, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Repositório com muitos arquivos sujos/untracked de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Tracker do job] → [O tracker de sync é `.cron_last_commit_tracker` na raiz do repo; `automation/.cron_last_commit_tracker` é arquivo parado e não deve ser usado.]

## Gap check

- [GAP: o script não reporta contagem explícita de indicadores por padrão; vale incluir um resumo numerado na próxima versão para o ciclo não reabrir a dúvida.]
- [GAP: o tracker tem duas cópias (raiz e automation/) com conteúdo divergente; falta um teste que sinalize divergência para não usar o arquivo errado.]
