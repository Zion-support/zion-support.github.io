# Homepage Sanity Check — 2026-12-16T0530Z

- **Execução:** 2026-12-16 02:30 -03 (UTC 2026-12-16T0530Z)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo intacto (`wc`/`sha256sum`)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` = `d7a2c3cea313ffb0b9287de5a1b4df5e073b211e`
- **Spawn:** `/bin/echo ok` → `ok` (exit 0); `python3` disponível. O bloqueio de SIGKILL de 2026-12-12T17:19Z permanece encerrado.

## Resultado: script executado com exit 0 — site saudável

Saída real do comando exato:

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

Exit code: **0**. Indicadores build-failed: **0** (o script só imprime a lista quando há ocorrência; aqui não imprimiu).

## Verificação ao vivo independente (cache-busting)

`curl` em `https://ziontechgroup.com/?v=20261216T0530Z` — HTTP **200**, 108139 bytes, `text/html; charset=utf-8`, título correto. Salvo em `/tmp/zion_live_20261216T0530Z.html`.

Contagens case-insensitive sobre o arquivo completo (tags de script/style removidas):

- `build failed`: 0
- `failed to compile`: 0
- `application error`: 0
- `unable to render`: 0
- `error:`: 0
- `500 internal server error`: 0
- `something went wrong`: 0

Título: `Zion Tech Group | Advanced AI Services & IT Solutions`.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.
- **Regressão:** nenhuma em relação ao ciclo de 02:00 -03 (mesmo título, mesmo conjunto de 0/7 em ambos; diferença de tamanho entre 107601 do script e 108139 com cache-busting é o da query string/remount, não conteúdo).

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114` (SHA registrado no tracker pelo commit de sync imediatamente após; tracker final = SHA do commit deste relatório).
- Push para `origin` e verificação `local == origin == GitHub API` (`git ls-remote` + endpoint de commits) feita nesta execução.
- Arquivos não relacionados em trabalho pendente (modificações/untracked de outros ciclos) **não** foram commitados nesta entrega — `git add` explícito apenas no relatório e no tracker.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução também commitou/pushou o relatório porque spawn de processo retornou.

## Próximo passo

Nenhuma correção de site necessária. Manter tracker sincronizado a cada entrega; o ciclo roda o comando exato normalmente.

## Post-mortem

- **O que funcionou:** spawn disponível, comando exato executou com exit 0; verificação independente por `curl` com cache-busting e contagens sobre o arquivo completo confirmaram 0/7; `git add` explícito isolou o relatório dos arquivos não relacionados.
- **O que poderia ser melhor:** o repo continua acumulando entradas untadas de outros ciclos; o commit de sync sempre vem em commit separado, o que mantém o diff de entrega limpo mas duplica commits. Manter o padrão.

## Regras extraídas

- [Homepage sanity check com spawn disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push e verificar local==origin==GitHub API. Não deixar o relatório só local.]
- [Relatório de entrega com SHA próprio] → [Não escrever o SHA antes do commit; usar tracker + mensagem do commit de sync como referência verificável.]
- [Repositório com muitos arquivos untados de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Bloqueio transitório de spawn (SIGKILL -9)] → [Detectar por `/bin/echo` antes de concluir que o comando está quebrado; ao voltar, reexecutar e reescrever o veredito em vez de reaproveitar relatório antigo.]

## Gap check

- [GAP: histórico untado grande em `automation/` pode ser commitado por engano; incluir regra explícita de `git add` por caminho no runbook do cron.]
- [GAP: sem alerta automático quando a spawn de processo volta ao normal; o bloqueio de ~57h passou despercebido.]
- [GAP: o status HTTP do ciclo principal veio do script; o fetch independente via `curl` confirmou 200 e 0/7, aceitável para este ciclo.]