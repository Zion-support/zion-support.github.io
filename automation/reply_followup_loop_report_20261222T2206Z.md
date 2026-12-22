# reply_followup_loop.py — 2026-12-22T2206Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T22:06:37.285644+00:00`, `run_id 20261222-220637`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

O classificador corrigido está ativo (`automation/scripts/reply_followup_loop.py`, 235 linhas / 8490 B, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`). Ele só aceita status explícito de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) e endereços válidos; `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce_thread_already_present`, `sent`, `draft_ceo_reply` e `last_status: sent` não são resposta.

- `hot_followup_reply_ledger.jsonl` — 11 linhas, todas de saída/draft de 2026-07-12 (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `decision: no_reply`, `action: draft_ceo_reply`) ou `last_status: sent`. Nenhuma linha com status de reply. `to` em lista (`rsingh@solyssey.com`) e self (`kleber@ziontechgroup.com`) são descartados por `_is_valid_recipient()`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas: 3 `sent` + 2x404 sem `to`/assunto.
- Nenhum destino é novo no `sent_map` auto-referencial; mesmo que houvesse sinal, não haveria envio duplicado.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script compila (`python3 -m py_compile` OK) e permanece intacto (sem drift de sha).
- JSON do run: `ts 2026-12-22T22:06:37.285644+00:00`, 0/0/0/0, `selected []`, `errors []`.

## Gmail — scan read-only (janela `newer_than:2h` até 22:07Z)

`gog gmail search "newer_than:2h" --all --max=300 -j --results-only` → **44 threads**. **0 novas respostas humanas comerciais a assuntos dos ledgers.** A composição é: threads internas de `carlos@ziontechgroup.com`, envios de campanha do Kleber, notificações GitHub Actions/PR, uma associação (`dcr@rivierasl.com.br`) e uma promoção (Restaurante Jangada). Nenhum fio externo humano não-campanha com pergunta, pedido ou follow-up.

O loop não lê Gmail (gap conhecido); este scan é read-only e não gera envio. Não houve novo fio humano a responder nas últimas ~2h.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; `py_compile` OK.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta apenas artefatos de ledger; dedupe auto-referente e ledgers parados em 2026-07-12; relatórios acumulam sem poda/rotção e o working tree já vem com dirty/untracked pré-existentes.
- Risco observado: `reply_signals_found=0` é ausência de detecção no ledger, não prova de que não existe resposta real — o scan Gmail é o contraponto e não encontrou fio humano novo.

## Regras extraídas

- [Classificador com status explícito] → [manter `_NOT_REPLY_STATUS`/`_REPLY_STATUS` e validar destinatário; nunca usar substring para decidir envio.]
- [Loop que só lê ledgers] → [cruzar sempre Gmail em read-only antes de concluir "0 sinais" e reportar inbound real fora dos ledgers como item humano/comercial; nunca citar relatório antigo como resultado de hoje.]
- [Commit concorrente no mesmo minuto] → [conferir HEAD == `ls-remote` antes de commitar; se o push for rejeitado, rebase/merge preservando commits alheios; nunca amend/force-push.]
- [Tracker raiz pode ser reescrito por sync concorrente] → [depois do push, conferir `git show HEAD:.cron_last_commit_tracker` termina no SHA do relatório; se um sync posterior remover a entrada, reanexar e re-push preservando as duas.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers parados em 2026-07-12 / envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commits: relatório + sync do tracker (os SHAs ficam no `.cron_last_commit_tracker`, não neste corpo, para não criar cadeia de commits de preenchimento). Push fast-forward, sem amend/force; `git add` por caminho explícito.
- `M outreach-send-log.jsonl` e untracked pré-existentes permanecem intactos/não commitados.