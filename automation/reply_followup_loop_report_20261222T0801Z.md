# reply_followup_loop.py — 2026-12-22T0801Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T08:01:51.379848+00:00`, `run_id 20261222-080151`.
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

`gog gmail search "in:inbox after:2026/12/22" --all --max 300 --results-only -j` → **100 threads** (contra 93 no scan anterior). Filtro de remetentes externos não-sistema: **0 fios com mensagem nova depois das 07:03Z** (hora do run de 0801Z). As 6 mensagens externas do dia são 5 envios saídos de Kleber (`SENT`, labels `LEADS/…`/`CEO/Prospecção enviada`) + 1 mensagem interna de `carlos@ziontechgroup.com` (RFQ HPE Aruba/Bahia) — nenhuma é resposta humana comercial.

Fios humanos que seguem **awaiting Kleber**, sem mensagem nova desde o scan de 0801Z:

| fio / remetente | última mensagem (-03) | leitura |
|---|---|---|
| Timberlake — `info@timberlake-analytics.com.br`, `Re: Consulta técnica \| manutenção de licenças EViews 14 do tipo Seat` | 2026-12-21 12:20 | mensagem única no fio → **awaiting Kleber** (ação humana) |
| Asmontec — `comercial@asmontec.com.br` | 2026-12-21 15:44 | Kleber já respondeu nessa hora (15:44) → encerrado |
| Symmetry — `Carlos Alcatrão`, `ENC: Symmetry × Zion \| Consulta de locação HPE Aruba…` | 2026-12-21 11:44 | thread interna (Carlos), sem ação externa |

Inbound real fora dos ledgers (itens humano/comercial; não detectados pelo loop), sem nova mensagem desde 21/12: Ewalesco (`vasconcelos@ewalesco.com.br`, 21/12 16:32 — oportunidade mais qualificada), City of Abilene (RFPs Internet/Managed IT, 21/12 15:03), Ingram Micro (21/12 13:04), marcelo.silveira (11:49), NB Tech (09:08), SEJUSP (08:29), BRA Customer Support (15:18). Nenhum recebeu resposta automática; todos são handoff comercial/suporte.

**Nenhum envio automático.** O loop não deve responder sozinho a esses fios.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T08:01:51.379848+00:00`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job — não tocado, não commitado. Untracked pré-existentes — não commitados (`git add` por caminho explícito).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 24h com 100 threads e 0 fios externos novos depois de 07:03Z; Timberlake seguia awaiting Kleber e Asmontec já tinha resposta de Kleber.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Os fios acima são o caso concreto: a resposta é ação humana/comercial, não follow-up automático.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano/comercial; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage sanity 0730Z já commitado/pushado antes deste run)] → [Conferir HEAD == `ls-remote` antes de commitar; se o push for rejeitado, rebase/merge e re-push preservando o commit do outro job; nunca amend/force-push.]
- [Tracker raiz pode ser reescrito por sync concorrente] → [Depois de cada push, conferir `git show HEAD:.cron_last_commit_tracker` termina no SHA do relatório; se um sync posterior remover a entrada, reanexar e re-push preservando as duas; nunca assumir que o append sobreviveu por ter acontecido.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e os inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `2bbf008037bfce3be58f1fa7e8798234905e9283` == `ls-remote` antes de commitar (inclui o commit concorrente do homepage sanity 0730Z).
- Commits: relatório `580c7c74038119ef4c848595d2d30b869fb2c557` (`chore(report): reply-followup loop 20261222T0801Z — 3 sinais, 0 envios (no-op)`), sync do tracker `4e63643debae24d641a8516793ce406c4fffd45c` (`chore(sync): tracker sync for reply-followup 20261222T0801Z`) e verificação `b468d81c6bf04de639dd53839f1757d67068836c` (`chore(reply-followup): fill delivery verification 20261222T0801Z`).
- Push fast-forward `2bbf008037bfce3be58f1fa7e8798234905e9283..b468d81c6bf04de639dd53839f1757d67068836c`.
- Verificação four-way em HEAD `b468d81c6bf04de639dd53839f1757d67068836c`: local == origin == ls-remote == GitHub API = `b468d81c6bf04de639dd53839f1757d67068836c`; `git show HEAD:.cron_last_commit_tracker` termina em `580c7c74038119ef4c848595d2d30b869fb2c557`; nenhum commit estrangeiro no tip (só commits deste run: relatório, sync, fill e esta verificação). Sem amend/force; `git add` por caminho explícito. `M outreach-send-log.jsonl` e untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em F (`b468d81c6bf04de639dd53839f1757d67068836c`); o commit que a atualiza é este (G), seguido de novo push + four-way.