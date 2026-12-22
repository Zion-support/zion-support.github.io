# reply_followup_loop.py — 2026-12-22T1201Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T12:01:53.252153+00:00`, `run_id 20261222-120153`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (`_load_jsonl_sent_emails()` carrega o próprio `LEDGER` de sinais no mapa de envios):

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

## Gmail — scan read-only

`gog gmail ls "newer_than:2d" -j --all --max=300` → **674 threads**. Abertas individualmente as 5 candidatas a fio humano em andamento:

| thread | de | msgs | última mensagem | leitura |
|---|---|---|---|---|
| `1a2652de1144f688` | Shriparna Bhattacharyya (HCL) | 33 | Kleber 2026-12-22T07:53Z (04:53 -03) | Kleber por último — respondido |
| `1a29a1713dc0f874` | Vasconcelos (Ewalesco) | 2 | Kleber 2026-12-22T06:13Z (03:13 -03) | Kleber por último — respondido |
| `1a275fd97c92d15e` | Tiago Oliveira (Ingram) | 4 | Kleber 2026-12-21T16:04Z (13:04 -03) | Kleber por último — respondido |
| `1a299312ca35c41b` | Timberlake Analytics Brasil | 1 | 2026-12-21T15:20Z (12:20 -03), UNREAD | **1 fio humano não respondido** — handoff humano/comercial, não é follow-up automático (nem cumpri os 7 dias completos de silêncio) |
| `1a29cf15b23e371f` | Airan Pires (Performax) | 1 | 2026-12-22T08:49Z (05:49 -03) | "Selic de 13,75% e Focus em 12,75%" — alerta/notícia, sem `Re:` e sem contexto de outreach; não é resposta comercial |

**Resultado: 0 respostas comerciais humanas pendentes para resposta automática.** O 0 envios é o resultado correto, porém por outro motivo que o que o loop reporta (ele não lê Gmail).

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T12:01:53.252153+00:00`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 2 dias (674 threads) com 5 fios candidatos abertos — 3 com Kleber por último, 1 handoff humano (Timberlake) e 1 alerta sem contexto de outreach. Sem resposta comercial pendente.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Os fios Timberlake/Ewalesco/Shriparna/Ingram mostram o caso concreto: respostas reais que o loop não detecta (algumas já respondidas por Kleber; Timberlake segue handoff).
- Job concorrente: base `34e71d1407f9be715b9a948df610c3382c50129e` (sync homepage 1200Z) == local == origin == ls-remote antes de commitar; sem commit estrangeiro no tip. Sem amend/force; `git add` por caminho explícito; `M outreach-send-log.jsonl` e untracked pré-existentes intocados/não commitados.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano/comercial; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage 1200Z já commitado/pushado antes deste run)] → [Conferir HEAD == `ls-remote` antes de commitar; se o push for rejeitado, rebase/merge e re-push preservando o commit do outro job; nunca amend/force-push.]
- [Tracker raiz é append por job concorrente] → [Depois de cada push, conferir `git show HEAD:.cron_last_commit_tracker`; se a entrada deste run não for a última, reanexar e re-push preservando as linhas; nunca assumir que o append sobreviveu por ter acontecido.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12/16; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `34e71d1407f9be715b9a948df610c3382c50129e` == `ls-remote` antes de commitar (inclui o sync homepage 1200Z `34e71d1407`).
- Commits: relatório `ea78cf5aed7d424bf8cf567b9547710c83844c12` (A), sync do tracker `016f401a17ead99836944613b5bf6d852498422c` (B), preenchimento da verificação `C` (este commit).
- Push fast-forward `34e71d1407..C` (após C).
- Verificação four-way em `C` (este commit): local == origin == ls-remote == GitHub API; `git show HEAD:.cron_last_commit_tracker` termina em `ea78cf5aed7d424bf8cf567b9547710c83844c12` (commit do relatório); a sincronização do tracker é `016f401a17ead99836944613b5bf6d852498422c`; nenhum commit estrangeiro no tip (só commits deste run), preservados os commits concorrentes do homepage 1200Z (`85d15e9711`, `34e71d1407`). Sem amend/force; `git add` por caminho explícito. `M outreach-send-log.jsonl` e untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em `C` (este commit); o commit que a atualiza é este (C), seguido de novo push + four-way em C.