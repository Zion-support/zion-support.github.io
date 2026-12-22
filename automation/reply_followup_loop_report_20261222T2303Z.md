# reply_followup_loop.py — 2026-12-22T2303Z (EXECUTED, 0 sinais / 0 envios; 1 inbound humano tratado fora do loop)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T23:03:25.448480+00:00`, `run_id 20261222-230325`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

O classificador corrigido está ativo (`automation/scripts/reply_followup_loop.py`, 8490 B, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`). Ele só aceita status explícito de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) e endereços válidos; `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce_thread_already_present`, `sent`, `draft_ceo_reply` e `last_status: sent` não são resposta.

- `hot_followup_reply_ledger.jsonl` — 11 linhas, todas de saída/draft de 2026-07-12 (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `decision: no_reply`, `action: draft_ceo_reply`) ou `last_status: sent`. Nenhuma linha com status de reply. `to` em lista (`rsingh@solyssey.com`) e self (`kleber@ziontechgroup.com`) são descartados por `_is_valid_recipient()`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas antes desta execução: 3 `sent` + 2x404 sem `to`/assunto. Nenhum destino é novo no `sent_map` auto-referencial; mesmo que houvesse sinal, não haveria envio duplicado.

**Gap conhecido:** o loop lê apenas os três ledgers e não lê Gmail. Um `reply_signals_found=0` é ausência de detecção no ledger, não prova de que não existe resposta real. Por isso este run incluiu um scan de Gmail em read-only antes de concluir "0 sinais".

## Gmail — scan read-only (janela `newer_than:3h`, 80 mensagens)

- **1 resposta humana externa nova:** `Contato Veritas Pericia <contato@veritasconnect.com.br>`, assunto `Qualificação de parceria regional – Field Service | Veritas & Zion Tech Group`, mensagem `1a29ff7de804859a`, thread `1a2874749c4c13d0`, internalDate `2026-12-22T22:55:50Z` (19:55:50 -03). É a mensagem 9/9 do fio, dirigida a Carlos, respondendo as perguntas dele: nova tabela vigente a partir de **04/01/2027** durante os primeiros **180 dias** de operação; os 180 dias de revisão contam do **início efetivo dos serviços**, não da vigência da tabela; permanecem pendentes a minuta contratual e o fechamento semanal.
- **Não é resposta:** Dhravya Shah (Supermemory) — changelog/product update, não fio de negociação; Riviera — fatura; Restaurante Jangada — promoção; Airbnb — automatizado; ChatGPT — atualizações internas de tarefas; Carlos/Kleber e notificações GitHub — internos/automação.
- Nenhum outro fio externo humano com pergunta, pedido ou follow-up nas últimas 3h.

## Ação fora do loop (necessária porque o loop não lê Gmail)

Enviado de Kleber Garcia Alcatrão `<kleber@ziontechgroup.com>` para `contato@veritasconnect.com.br`, CC `carlos@ziontechgroup.com`, no mesmo fio `1a2874749c4c13d0`, mensagem `1a2a00020477f2e8`, internalDate `2026-12-22T23:04:52Z` (20:04:52 -03). Conteúdo: confirma as datas informadas pela Veritas (tabela a partir de 04/01/2027 por 180 dias; revisão após 180 dias do início efetivo), reitera que minuta contratual e fechamento semanal seguem em análise interna e reafirma que não há reserva, ordem de serviço, volume ou compromisso de faturamento.

- Registrado em `lead-crm/ceo_outreach_ledger.jsonl` (linha nova, `status: sent`, `purpose: reply_veritas`, `trigger: inbound_reply`, `source: gog_gmail`).
- Verificação pós-envio: a mensagem aparece como **10/10** do thread, label `SENT`, `To: contato@veritasconnect.com.br`, `Cc: carlos@ziontechgroup.com`, com `In-Reply-To`/`References` preenchidos.

## Verificação pós-execução

- Ledgers:
  - `hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (inalterado).
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (inalterado).
  - `lead-crm/ceo_outreach_ledger.jsonl` — 6 linhas, sha256 `225bba1051c1100b1951c9dad451b0adc7ee444334176541c8c203c8231658f1` (só a linha de log do envio manual de Veritas).
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova no ledger do loop.
- Script compila (`python3 -m py_compile` OK) e permanece intacto (sem drift de sha).
- JSON do run: `ts 2026-12-22T23:03:25.448480+00:00`, 0/0/0/0, `selected []`, `errors []`.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; scan de Gmail identificou o inbound real que o ledger não tinha; envio manual feito no fio correto, com CC e headers de reply; log gravado e verificado.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta apenas artefatos de ledger; dedupe auto-referente e ledgers parados em 2026-07-12; relatórios acumulam sem poda/rotção e o working tree já vem com dirty/untracked pré-existentes. A recomendação é incorporar um scan read-only de Gmail ao loop (ou tratar `reply_veritas` como receita de resposta, não de follow-up genérico) e não deixar inbound real depender de ação manual.
- Risco observado: `reply_signals_found=0` sozinho não prova ausência de resposta; o scan Gmail é o contraponto. Neste run, ele encontrou um caso real e a ação foi tomada fora do loop.

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commits: relatório + ledger do envio manual + sync do tracker (os SHAs ficam no `.cron_last_commit_tracker`, não neste corpo, para não criar cadeia de commits de preenchimento). Push fast-forward, sem amend/force; `git add` por caminho explícito.
- `M outreach-send-log.jsonl` e untracked pré-existentes permanecem intactos/não commitados.