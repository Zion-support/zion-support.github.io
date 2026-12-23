# Reply-followup loop — 2026-12-23T05:00Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T05:00:54.421018+00:00", "run_id": "20261223-050054", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` gravado com os mesmos campos.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:12h` (332 mensagens no total, 44 em SENT), 288 mensagens inbound após excluir `me`/`sent`, 211 threads únicas — cobrindo 2026-12-22 17:00 a 2026-12-23 05:00 UTC (-03: 14:00 a 02:00).
- 211 threads baixadas com `gog gmail threads get` (0 erros); ordem histórica corrigida pelo header `Date` de cada mensagem.
- Filtros: self (`kleber@`, `carlos@`, `comercial@`, `commercial@`), notificações/automação (GitHub, OpenAI/ChatGPT, calendário, LinkedIn, Instagram, Airbnb, Airbnb automático, Mailer-Daemon/bounce, newsletters/promos, `CATEGORY_PROMOTIONS`, mensagens sem corpo).
- Resultado: **23 candidatos com última mensagem externa não automática**.
  - **2** com decisão comercial/telefônica pendente (backlog).
  - **21** sem ação nesta execução (ack, notificação, fatura, marketing ou update de produto).

## 4. Ação manual

Nenhum envio manual nesta execução. Nenhum candidato tinha inbound claro que dispensasse decisão comercial/telefônica pendente.

- Não houve linha nova em `lead-crm/ceo_outreach_ledger.jsonl`.

## 5. Backlog

### Decisão comercial/telefônica pendente (2)

- `1a29ea9691da646a` — Acolucci / Giuseppe Colucci: pediu contato por celular (41 98821-3118) porque não entendeu a proposta. Decisão de ligação pendente; sem resposta por e-mail.
- `1a29ae9104cbcb00` — Aventis / Regis Casellato: confirmou itens e pergunta se a Zion atende; prazo corrigido para 12 meses. Decisão comercial/estoque pendente.

### Sem ação nesta execução (21)

- `1a29bf99d9cd6ed7` — ChatGPT: update automático de tarefas internas.
- `1a2a11e77b3a274c` — HuskyVoiceAI: newsletter.
- `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo: ack final ("ficamos à disposição"); thread concluída.
- `1a2a059d3d301111` — Contato Skid: resposta automática de triagem.
- `1a2a050dff82c12a` — Info BR: auto-ack de CRM (CAS-1802679-X5B3Y5).
- `1a2a03d5b7ea7720` — Mail Delivery System: bounce/entrega falha.
- `1a2a036c05187151` — Instagram: sugestão de follow.
- `1a29ff9ee709c8ab` e `1a29ffa61b2ab5c7` — Airbnb: código de confirmação e alteração de e-mail (segurança/operacional).
- `1a29fdfa3993ced0` — Dhravya / Supermemory: update de produto.
- `1a29fde1181deb21` e `1a29f7030ce7c709` — LinkedIn: grupos/notícias.
- `1a29fdcb75415fe0` — Exa: anúncio de lançamento.
- `1a29f96bfc08adf1` e `1a29f2812955f522` — Riviera: faturas INV/2162595 e INV/2162677 (cobrança, não reply).
- `1a29f922a298317d` e `1a29eb836359f20b` — Restaurante Jangada: marketing de Natal.
- `1a29f38d6eaabe8d` — TikTok For Business: créditos de anúncio.
- `1a29f3b51f84dbea` — NiceHash: marketing/bounce.
- `1a29f05bae72b9b1` — Samsung: promoção.
- `1a29ec24432173d0` — Kenlo: promoção/newsletter de "Papo com Produto".

> Obs.: a varredura cobre 12h; o backlog de threads com última mensagem anterior a 2026-12-22 17:00 UTC permanece o registrado no relatório de 04:01Z (6 revisões comerciais/técnicas + 20 sem ação).

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, 4438 bytes; inalterado (última linha SYSTEMSI de 04:01Z).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, 3547 bytes; `grep -c followup_sent` = 0.
- `lead-crm/outreach_sent_history.jsonl`: 1 linha, `analysis_only`, sem novo envio.
- Varredura: 211/211 threads lidas; 23 candidatos; 0 envios.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail não encontrou nenhuma resposta nova que precisasse de envio automático; os 2 itens reais continuam bloqueados por decisão comercial/telefônica.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/telefônica pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta Gmail — 0 signals não é prova de ausência de replies`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T0500Z — exit 0, 0 ledger signals, 0 sends, 2 backlog`
- Append do SHA do commit em `.cron_last_commit_tracker`.
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T0500Z`.
- Re-checar `git ls-remote`, push FF (sem amend/force) e checagem de quatro vias: local == origin == ls-remote == API.