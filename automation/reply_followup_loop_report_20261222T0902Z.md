# reply_followup_loop.py — 2026-12-22T0902Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T09:02:05.354415+00:00`, `run_id 20261222-090205`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto | linha |
|---|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow | 5 |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement | 6 |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee | 8 |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas desde 2026-07-12). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** em todos; 0 `body-*.txt`.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é caractere de palavra; a linha também está mascarada no `sent_map`.
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela `in:inbox after:2026/12/22`)

`gog gmail search "in:inbox after:2026/12/22" --all --max 300 --results-only -j` → **108 threads** (contra 100 no scan de 0801Z). Filtro de remetentes externos não-sistema: **0 fios com mensagem nova depois das 05:01 (-03; 08:01Z)**. As 3 mensagens externas do período são 2 promoções (Agrius IT, Airan Pires) + 1 envio saído de Kleber (LabFour) — nenhuma é resposta humana comercial.

Inbound real fora dos ledgers (itens humano/comercial; não detectados pelo loop), sem nova mensagem desde 0902Z:

| fio / remetente | última mensagem (-03) | leitura |
|---|---|---|
| Timberlake — `info@timberlake-analytics.com.br`, `Re: Consulta técnica \| manutenção de licenças EViews 14 do tipo Seat` | 2026-12-21 12:20 | mensagem única no fio → **awaiting Kleber** (ação humana) |
| Ewalesco — `vasconcelos@ewalesco.com.br`, `Pontes rolantes e talhas elétricas` | 2026-12-22 03:13 | oportunidade inbound, sem resposta automática |
| SEJUSP — Orçamento Data Center - 2° Chamada | 2026-12-21 08:29 | handoff comercial |
| NB Tech — `RES: NB Tech × Zion \| Cotação de 1 nobreak SMS Lite 1200 VA.` | 2026-12-21 09:08 | handoff comercial |
| marcelo.silveira — Orçamento Cabo intelbras | 2026-12-21 11:49 | handoff comercial |
| Ingram Micro — `OPORTUNIDADE - INGRAM - HP SIMPRESS` | 2026-12-21 13:04 | handoff comercial |
| City of Abilene — RFP Internet/Managed IT | 2026-12-21 15:03 | handoff comercial |
| BRA Customer Support — Case #128296882 | 2026-12-21 15:18 | handoff suporte |

Nenhum recebeu resposta automática; todos são handoff comercial/suporte. O loop não deve responder sozinho a esses fios.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T09:02:05.354415+00:00`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 24h com 108 threads e 0 fios externos novos depois de 05:01(-03).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Os fios acima são o caso concreto: a resposta é ação humana/comercial, não follow-up automático.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano/comercial; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage sanity 0902Z já commitado/pushado antes deste run)] → [Conferir HEAD == `ls-remote` antes de commitar; se o push for rejeitado, rebase/merge e re-push preservando o commit do outro job; nunca amend/force-push.]
- [Tracker raiz pode ser reescrito por sync concorrente] → [Depois de cada push, conferir `git show HEAD:.cron_last_commit_tracker` termina no SHA do relatório; se um sync posterior remover a entrada, reanexar e re-push preservando as duas; nunca assumir que o append sobreviveu por ter acontecido.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e os inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `321aa8fb71788932a8f5b00a17d1eb0abf9be2f8` == `ls-remote` antes de commitar (inclui os commits concorrentes do homepage sanity 0902Z: `a3cbfefeae`, `321aa8fb71`).
- Commits: relatório `793f63644757724f8ef02d28ee10d2ae116d88bc` (`chore(report): reply-followup loop 20261222T0902Z — 3 sinais, 0 envios (no-op)`), sync do tracker `78a2a888b1a530f6ea5dfe09cb44657d4cb72182` (`chore(sync): tracker sync for reply-followup 20261222T0902Z`) e verificação `21462cfe0441ae1811ab872994fd0fd9c60eb177` (`chore(reply-followup): fill delivery verification 20261222T0902Z`).
- Push fast-forward `321aa8fb71788932a8f5b00a17d1eb0abf9be2f8..21462cfe0441ae1811ab872994fd0fd9c60eb177`.
- Verificação four-way em HEAD `21462cfe0441ae1811ab872994fd0fd9c60eb177`: local == origin == ls-remote == GitHub API = `21462cfe0441ae1811ab872994fd0fd9c60eb177`; `git show HEAD:.cron_last_commit_tracker` termina em `793f63644757724f8ef02d28ee10d2ae116d88bc`; nenhum commit estrangeiro no tip (só commits deste run: relatório, sync, fill e esta verificação), preservados os commits concorrentes do homepage sanity 0902Z (`a3cbfefeae`, `321aa8fb71`). Sem amend/force; `git add` por caminho explícito. `M outreach-send-log.jsonl` e untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em F (`21462cfe0441ae1811ab872994fd0fd9c60eb177`); o commit que a atualiza é este (G), seguido de novo push + four-way.