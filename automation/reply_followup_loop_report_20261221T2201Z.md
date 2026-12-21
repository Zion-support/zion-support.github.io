# reply_followup_loop.py — 2026-12-21T2201Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (ignorado pelo git), `ts 2026-12-21T22:01:49Z`, `run_id 20261221-220149`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto | linha |
|---|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow | 5 |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement | 6 |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee | 8 |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas — sha256 idêntico ao pré-run de 21:01Z). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** em todos.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não contém `reply` como substring e `\breplied\b` não casa porque `_` é caractere de palavra; o status não é lido como sinal. A linha também está mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela 20:01Z→22:01Z / 17:01→19:01 -03)

`gog gmail ls "newer_than:2h" -j --max=200` → 29 threads (janela 17:02–18:57 -03). Nenhuma resposta inbound comercial nova após 21:01Z.

| thread / remetente | data (-03) | leitura |
|---|---|---|
| Fahad Afzal <engineerfahadafzal@gmail.com> — "Network Engineer" | 17:05 | candidato a talento/tecnico (CCNA/CCNP, Riyadh; currículo PDF 823,8 KB); não é lead comercial; sem auto-send (o loop não lê Gmail) |
| Honda Automóveis <noreply@autos.myhonda.com.br> — promocional | 18:02 | marketing |
| SAP CloudSupport Alerts — degradação EVC500107 | 17:14 | alerta de ops interno |
| GitHub/CI notifications, ChatGPT "[Task Update]", Nous Research receipts | 17:02–18:25 | ruído interno / billing |
| demais threads de `kleber@ziontechgroup.com` | 17:31–18:52 | envio próprio / thread enviada |

Fora da janela, pendências conhecidas inalteradas (conforme 21:01Z): Timberlake/Ana Lemgruber; NB Tech/Murilo Domingues; Cheyanne Boyce. Nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run de 21:01Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T22:01:49Z`, conteúdo 3/0/0/0, `selected []`, `errors []`.
- Nenhum `body-*.txt` em `automation/reports/` (0). `followup_sent` = 0 e nenhuma linha nova nos três ledgers.
- Gmail: 29 threads, nenhuma resposta inbound comercial nova após 21:01Z; Fahad Afzal segue como talento, não lead.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito).

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base da janela: `08d71e8f25` (tracker sync homepage sanity 2201Z), igual a `origin/...` antes do push (verificado por `git ls-remote`).
- Commit do relatório: `e900f13e5317b7ec3174046be6f6b237811363eb` (`chore(report): reply-followup loop 20261221T2201Z — 3 sinais, 0 envios (no-op)`).
- Sync do tracker: `e5df54d94393c78164bb50ba7e3b70b220ec5f72` (`chore(sync): tracker sync for reply-followup 20261221T2201Z`), append de `e900f13e5317b7ec3174046be6f6b237811363eb`.
- Commit de verificação: este commit (`chore(reply-followup): fill delivery verification 20261221T2201Z`), push `08d71e8f25..HEAD` → `origin` (exit 0).
- Sem amend/force-push; `git add` por caminho explícito (relatório + tracker).
- Verificação four-way em HEAD (este commit): local == origin == ls-remote == GitHub API, 0/0.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 2h com 29 threads e nenhuma resposta inbound comercial nova.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: uma resposta real passa batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1–2h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commits concorrentes no mesmo minuto (homepage/reply)] → [Buscar base e `ls-remote` antes de commitar/push; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job; nunca amend/force-push.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Fahad Afzal (talento) e eventual resposta real não detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~225 dirty/untracked]
