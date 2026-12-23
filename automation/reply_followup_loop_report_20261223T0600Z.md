# Reply-followup loop — 2026-12-23T06:00Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T06:00:58.091183+00:00", "run_id": "20261223-060058", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` gravado com os mesmos campos.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado do ciclo 04:01Z (última linha: SYSTEMSI, 04:01:30Z): hot 11 linhas / 3547 B / SHA `21872e53b58374ec…`; ceo 11 linhas / 4438 B / SHA `32ceb5657c763e9a…`; `outreach_sent_history` 1 linha / 168 B / SHA `78633093146e9b9f…`. `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --max 400 --all` → **679 mensagens** (2026-12-22 06:00 a 2026-12-23 06:00 UTC), com paginação completa (`nextPageToken` até ficar vazio). 225 threads com remetente externo não automático (incluindo `carlos@`/`commercial@` internos), **53 threads** com remetente externo fora do domínio `ziontechgroup.com` — todas baixadas com `gog gmail threads get -a kleber@ziontechgroup.com <threadId> -j` (53/53 OK, 0 erros).
- Ordem histórica corrigida pelo header `Date` de cada mensagem (converter para UTC e ordenar; a ordem da list não é cronológica). Filtros: self (`kleber@`, `carlos@`, `comercial@`), notificações/automação (GitHub, OpenAI/ChatGPT, calendário, LinkedIn, Instagram, Airbnb, Mailer-Daemon/bounce, newsletters/promos, `CATEGORY_PROMOTIONS`, mensagens sem corpo, `Auto-Submitted: auto-replied/auto-generated`, `Precedence: bulk/junk/list`, reuso de domínios de promoção).
- Resultado: **34 threads com última mensagem externa não automática nas 24h**. Na janela de backlog **2026-12-22 17:00Z → 2026-12-23 06:00Z**: 33 threads com última mensagem na janela — **17 externa, 14 interna, 2 automática**.
- **Nenhuma mensagem externa não automática entre 05:00Z e 06:00Z.** A única mensagem externa pós-05:00Z foi `1a2a14dc39a6bb70` (contato@brcompressores.ind.br, 05:09Z) — auto-reply de recesso de final de ano (`Auto-Submitted: auto-replied`, `X-Auto-Response: All`), sem ação.

### Backlog na janela (17 com última externa)

**Decisão pendente (2):**

- `1a29ea9691da646a` — Acolucci / Giuseppe Colucci (18:03Z): "Verdade, não estou entendendo o que vc faz? Pode contatar-me no meu cel 41988213118". Decisão de ligação pendente; sem resposta por e-mail.
- `1a29ae9104cbcb00` — Aventis / Regis Casellato (18:02Z): confirma os itens (imagem), pergunta se a Zion atende e informa prazo a partir de 04/jan/2027 com frete por conta do cliente (Kleber já ajustou o prazo para 12 meses). Decisão comercial/estoque pendente.

**Sem ação nesta execução (15):**

- `1a29eb836359f20b` — Restaurante Jangada: marketing de Natal.
- `1a29ec24432173d0` — Kenlo: promoção/newsletter "Papo com Produto #22".
- `1a29f05bae72b9b1` — Samsung: promoção.
- `1a29f2812955f522` — Riviera: fatura INV/2162677 (cobrança, não reply).
- `1a29f5a5aa17fa6e` — Beehiiv: newsletter ByteSize.
- `1a29f922a298317d` — Restaurante Jangada: marketing de Natal/Ano Novo.
- `1a29f96bfc08adf1` — Riviera: fatura INV/2162595 (cobrança).
- `1a29fdcb75415fe0` — Exa: anúncio de lançamento.
- `1a29fdfa3993ced0` — Supermemory: update de produto.
- `1a29ff9ee709c8ab` e `1a29ffa61b2ab5c7` — Airbnb: código de confirmação e alteração de e-mail (operacional/segurança).
- `1a2a050dff82c12a` — Info BR / Watson-Marlow: auto-ack de CRM (CAS-1802679-X5B3Y5).
- `1a2a059d3d301111` — Contato Skid: resposta automática de triagem/recesso.
- `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo: ack final ("ficamos à disposição"); thread concluída.
- `1a2a14dc39a6bb70` — BR Compressores Radiais: auto-reply de recesso (05:09Z).

> Obs.: a janela de 17:00Z→06:00Z é a de backlog desde o ciclo 05:00Z; itens com última mensagem anterior a 2026-12-22 17:00 UTC permanecem o registrado nos relatórios de 04:01Z/05:00Z, sem novo movimento.

## 4. Ação manual

Nenhum envio manual nesta execução. Nenhum candidato tinha inbound claro que dispensasse decisão comercial/telefônica pendente. Não houve linha nova em `lead-crm/ceo_outreach_ledger.jsonl`, nenhum `body-*.txt` e nenhum append em qualquer ledger.

## 5. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, 4438 bytes; inalterado.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, 3547 bytes; `grep -c followup_sent` = 0.
- `lead-crm/outreach_sent_history.jsonl`: 1 linha, 168 bytes, SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem novo envio.
- Gmail: 679 mensagens / 53 threads lidas / 0 erros; 2 backlog; 0 envios.
- 0 `body-*.txt`; 0 appends; ledgers com mtime 2026-12-23T01:04Z (ceo) e 2026-09-20 (hot/history).

## 6. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail não encontrou nenhuma resposta nova que precisasse de envio automático; as 2 mensagens externas da janela seguem bloqueadas por decisão comercial/telefônica (Acolucci/Aventis). A checagem pós-05:00Z confirmou que a única mensagem nova foi um auto-reply de recesso, não um lead.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/telefônica pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta Gmail — 0 signals não é prova de ausência de replies`.

## 7. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T0600Z — exit 0, 0 ledger signals, 0 sends, 2 backlog`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T0600Z`.
- Re-checar `git ls-remote`, push FF (sem amend/force) e checagem de quatro vias: local == origin == ls-remote == API.