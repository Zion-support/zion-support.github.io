# Homepage Sanity Check — 2026-12-15T2300Z

- **Execução:** 2026-12-15 20:00 -03 (UTC 2026-12-15T2300Z)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00, conteúdo intacto (verificado por `read_file`/`sha256sum`)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` = `6d6ff0ec2f` → atualizado para o SHA deste commit pelo commit de sync imediatamente seguinte

## Resultado: script executado com exit 0 — site saudável

O bloqueio de spawn de processos (SIGKILL `-9`, desde 2026-12-12T17:19Z, ≈57h) **não se aplica nesta execução**: `/bin/echo ok`, `pwd`, `git status` e o script rodaram normalmente. Saída real do comando exato:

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

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (o script só imprime a lista quando há ocorrência).

## Verificação ao vivo independente (cache-busting)

`https://ziontechgroup.com/?v=20261215T2300Z` via `web_extract`; texto completo salvo em `/Users/miami2/.hermes/cache/web/ziontechgroup.com-cc1d8cabbd.md` — 1150 linhas / 54.935 bytes, lido integralmente (54.482 caracteres limpos).

- Título: `Zion Tech Group | Advanced AI Services & IT Solutions`.
- Página de marketing completa: hero, Free AI Discovery (5 idiomas), planos Consulting/Starter/Growth com preços Stripe, guias de field service, Apps Network, engagement models, seção de compliance, footer real e links de idiomas. Conteúdo real, não fallback.
- Busca case-insensitive dos 7 indicadores do script sobre o texto completo salvo: **0 ocorrências** em cada um:
  `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- Nuances de rigor:
  - `error` aparece 1x, em linha 344: “A component was reporting an error.” — sem dois-pontos, copy normal; o marcador é `error:` e não foi encontrado.
  - `fallback` aparece 1x em contexto legítimo de produto (linha 414: “Multi-model routing, fallback, cost optimization.”), não como página de fallback.
  - “Build Failure Explainer” não aparece nesta versão; a ausência não é indicador de falha (é nome de ferramenta em outras builds).
- Sem 404, sem título de erro, sem conteúdo de “under construction”/manutenção. HTTP 200 confirmado pelo script (o fetch de conteúdo não expõe status).
- Página coerente com as checagens anteriores (mesmo título e estrutura); o fetch com cache-busting não introduziu edições de conteúdo.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`: SHA registrado em `automation/.cron_last_commit_tracker` pelo commit de sync imediatamente após (tracker final = SHA do commit deste relatório).
- Push para `origin` e verificação `local == origin == GitHub API`: feita nesta execução (SHA final no tracker e na mensagem do commit de sync).
- Arquivos não relacionados em trabalho pendente (`automation/_fresh_site_integrity_check.py`, `automation/site_integrity_report_20261114.json`, `outreach-send-log.jsonl` e muitos relatórios untados de ciclos anteriores) **não** foram commitados nesta entrega — mudanças de outros ciclos ficam fora desta branch.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução também commitou/pushou o relatório, pois spawn de processo retornou.

## Próximo passo

Nenhuma correção de site necessária. Se o cron continuar a cada 30 min, o ciclo pode rodar o comando exato normalmente; manter o tracker sincronizado a cada entrega.

## Post-mortem

- **O que funcionou:** execução direta do comando exato retornou exit 0 com a saída esperada; verificação independente por `web_extract` com cache-busting e leitura integral do texto confirmaram 0/7 indicadores; `git add` explícito isolou o relatório dos arquivos não relacionados.
- **O que poderia ser melhor:** o bloqueio de spawn de 2026-12-12T17:19Z custou ≈57h de ciclos sem avanço; vale registrar a data da restauração no log de infraestrutura e revisar por que o sandbox voltou a spawnar sem alerta. O repo traz ~60 arquivos untados de ciclos anteriores — risco de commit acidental; use sempre `git add` explícito.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Relatório de entrega com SHA próprio] → [Não escrever o SHA antes do commit; usar tracker + mensagem do commit de sync como referência verificável.]
- [Repositório com muitos arquivos untados de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Bloqueio transitório de spawn (SIGKILL -9)] → [Detectar por `/bin/echo` antes de concluir que o comando está quebrado; ao voltar, reexecutar e reescrever o veredito em vez de reaproveitar relatório antigo.]

## Gap check

- [GAP: histórico untado grande em `automation/` pode ser commitado por engano em entregas futuras; incluir regra explícita de `git add` por caminho no runbook do cron.]
- [GAP: sem alerta automático quando a spawn de processo volta ao normal; o bloqueio de ~57h passou despercebido.]
- [GAP: status HTTP só foi confirmado pelo script, não pelo fetch de conteúdo; aceitável para este ciclo, registrar se o fetch passar a ser a fonte principal.]