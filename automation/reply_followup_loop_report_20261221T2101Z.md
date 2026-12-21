# reply_followup_loop.py — 2026-12-21T2101Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (ignorado pelo git), `ts 2026-12-21T21:01:43Z`, `run_id 20261221-210143`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** (em todos os três).

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não contém `reply` como substring e `\breplied\b` não casa porque `_` é caractere de palavra; o status não é lido como sinal. A linha também está mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela 20:01Z→21:01Z / 17:01→18:01 -03)

`gog gmail ls "newer_than:2h" -j --max=200` → 36 threads (janela 19:01–21:01Z). Nenhuma resposta inbound nova a envio próprio após 20:01Z. Os 4 itens novos depois de 20:01Z:

| thread | data (-03) | conteúdo | leitura |
|---|---|---|---|
| Fahad Afzal <engineerfahadafzal@gmail.com> — "Network Engineer" | 17:05 | candidato a emprego/freela, CCNA/CCNP, Riyadh; currículo PDF 823,8 KB; CATEGORY_PERSONAL/INBOX/UNREAD | candidato a talento/tecnico, não lead comercial; sem auto-send (o loop não lê Gmail) |
| kilo-code-bot — PR "feat(apps-network): add 3 new interlinked apps" | 17:27 | notificação interna de PR com 59 mensagens | ruído interno de dev |
| ChatGPT — "[Task Update] Zion \| Novas respostas e pedidos de atendimento" | 17:37 | resumo interno de tarefas | ruído interno |
| kilo-code-bot — reply a "[Zion-support/zion-app-network] Link field service..." | 17:53 | notificação interna de PR | ruído interno |

Honda Automóveis (promo, 18:02) chegou 37s após o fim do run — fora da janela.

Fora da janela, pendências conhecidas inalteradas (conforme 20:01Z): Timberlake/Ana Lemgruber; NB Tech/Murilo Domingues; Cheyanne Boyce. Nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T21:01:43Z`, conteúdo 3/0/0/0, `selected []`, `errors []`.
- Nenhum `body-*.txt` em `automation/reports/` (0). `followup_sent` = 0 e nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito).

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base da janela: `53d5b05c7c` (tracker sync homepage sanity 2101Z), igual a `origin/deliver-homepage-sanity-20261114` antes do push.
- Commit do relatório: `cfac19b13e` (`chore(report): reply-followup loop 20261221T2101Z — 3 sinais, 0 envios (no-op)`).
- Sync do tracker: `fe7b6d52e6` (`chore(sync): tracker sync for reply-followup 20261221T2101Z`), push `53d5b05c7c..fe7b6d52e6` → `origin` (exit 0).
- Sem amend/force-push; `git add` por caminho explícito (relatório + tracker).
- Verificação four-way em `fe7b6d52e6bf09ec02883624343ded0aa436b90e`: local == origin == ls-remote == GitHub API, 0/0.
- Esta seção de verificação é adicionada em commit próprio, seguido de novo push + four-way.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 2h com 36 threads e os 4 itens novos classificados (1 talento, 2 PR internos, 1 task update interno).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: uma resposta real passa batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1–2h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commits concorrentes no mesmo minuto (homepage 2101Z nesta execução)] → [Registrar base atual, não reescrever; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Fahad Afzal (talento) e eventual resposta real não detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~224 dirty/untracked]