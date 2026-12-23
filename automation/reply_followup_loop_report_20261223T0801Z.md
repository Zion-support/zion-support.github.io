# Reply-followup loop — 2026-12-23T08:01Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T08:01:05.725897+00:00", "run_id": "20261223-080105", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` gravado com os mesmos campos (mtime 08:01:05Z).

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado do ciclo 07:01Z (última linha: SYSTEMSI, 04:01:30Z): hot 11 linhas / 3547 B / SHA `21872e53b58374ec…`; ceo 11 linhas / 4438 B / SHA `32ceb5657c763e9a…`; `outreach_sent_history` 1 linha / 168 B / SHA `78633093146e9b9f…`. `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --max 400` + página 2 (`--page <token>`) → **757 mensagens / 514 threads** (2026-12-22 08:01Z → 2026-12-23 08:01Z), paginação completa (`nextPageToken` vazio ao final).
- Classificação por thread (última mensagem por header `Date`, convertida para UTC; a ordem da list não é cronológica): **15 threads com última externa não automática**, das quais **5 substantivas** (humanas com pendência/revisão) e **10 de ruído** (recesso, promoção, newsletter, boleto ou auto-marketing). As 5 anteriores eram internas/automáticas; nenhuma nova entrou na janela 07:02Z→08:01Z como humana externa.
- As 5 threads substantivas foram baixadas com `gog gmail threads get -a kleber@ziontechgroup.com <threadId>` (5/5 OK, 0 erros) e o corpo foi lido no offset de cada mensagem. As 10 de ruído foram confirmadas pelo remetente/assunto/tema, sem necessidade de abertura.

### Detalhe das 5 threads substantivas

1. `1a29ae9104cbcb00` — Aventis Rental / Regis Casellato — última 2026-12-22 18:02Z — "RES: Consulta de disponibilidade | Locação HPE Aruba por seis meses na Bahia". Confirma os itens (imagem), pergunta se a Zion atende e informa entrega a partir de 04/jan/2027 com frete por conta do cliente. Kleber já ajustou o prazo para 12 meses na mensagem anterior (15:43Z).
2. `1a29ea9691da646a` — Acolucci / Giuseppe Colucci — última 2026-12-22 18:03Z — "Re: Acolucci | triagem de pedidos de máquinas de embalagem". "Verdade, não estou entendendo o que vc faz? Pode contatar-me no meu cel 41988213118".
3. `1a2080e53e507106` — Vanessa Santos / LD Soluções — última 2026-12-22 12:19Z — "RE: NF 134/26 - (Zion)". Agradece a resposta de Kleber (12:17Z) e segue no aguardo da conciliação da NF 134/26 (R$ 1.400,00 / R$ 1.313,90, vencimento 19/12/2026).
4. `1a29db47114307fe` — Edna Silva / Controle Net — última 2026-12-22 12:22Z — "Orçamento 116407-1". Entrega a proposta com link "Visualizar Proposta: 116407-1"; é entrega de orçamento para revisão, não uma pergunta que exija reply automático.
5. `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo — última 2026-12-23 01:05Z — "Re: Átomo e Zion | apoio presencial em redes de Maringá". "Ficamos à disposição para avaliar os próximos chamados... confirmaremos por este fio o escopo, o valor e a disponibilidade antes do agendamento." Thread encerrada sem pendência.

### As 10 de ruído (sem ação)

- `contato@brcompressores.ind.br` — 23/12 05:09Z — recesso de fim de ano.
- `dcr@rivierasl.com.br` — 22/12 21:09Z — fatura/boleto INV/2162595.
- `dcr@rivierasl.com.br` — 22/12 19:08Z — fatura/boleto INV/2162677.
- `vendas@megabelt.com.br` — 22/12 16:21Z — férias coletivas.
- `ea@e.ea.com` — 22/12 15:39Z — promoção EA Sports FC 27.
- `comercial@tbergamin.com.br` — 22/12 15:33Z — ausência por férias.
- `comunicacao.rivierasl@...` — 22/12 13:02Z — informativo semanal.
- `hello@canary.is` — 22/12 13:01Z — promoção.
- `spmsuvadcomunicaservicos6@correios.com.br` — 22/12 12:09Z — atualização de prazos.
- `pictest@pictest.com.br` — 22/12 10:31Z — mensagem automática de marketing.

## 4. Backlog

**Decisão pendente (3):**

- `1a29ae9104cbcb00` — Aventis / Regis Casellato (18:02Z 22/12): decisão comercial/estoque pendente (locação 12 meses, frete por conta do cliente, entrega a partir de 04/01/2027). Sem resposta automática.
- `1a29ea9691da646a` — Acolucci / Giuseppe Colucci (18:03Z 22/12): decisão de ligação pendente (41 98821-3118). Sem resposta por e-mail.
- `1a2080e53e507106` — Vanessa Santos / LD Soluções (12:19Z 22/12): conciliação financeira da NF 134/26 pendente; Kleber já respondeu em 12:17Z que retorna após a baixa. Sem novo envio.

**Sem ação / só revisão (2):**

- `1a29db47114307fe` — Edna Silva / Controle Net (12:22Z 22/12): orçamento 116407-1 para revisão interna; não é reply.
- `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo (01:05Z 23/12): ack final, thread concluída; sem ação.

> Obs.: a janela de backlog desde o ciclo 07:01Z não trouxe nenhuma mensagem nova de humano externo. Os 5 itens acima têm última mensagem anterior a 07:02Z e permanecem registrados aqui por não terem sido resolvidos. As 10 de ruído não entram no backlog de ação.

## 5. Ação manual

Nenhum envio manual nesta execução. Nenhum candidato tinha inbound claro que dispensasse decisão comercial/telefônica/financeira pendente. Não houve linha nova em `lead-crm/ceo_outreach_ledger.jsonl`, nenhum `body-*.txt` e nenhum append em qualquer ledger.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, 4438 bytes; inalterado (mtime 2026-12-23T04:04:30Z).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, 3547 bytes; `grep -c followup_sent` = 0 (mtime 2026-09-20T12:50:13Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha, 168 bytes, SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem novo envio (mtime 2026-09-20T12:50:13Z).
- Gmail: 757 mensagens / 514 threads; 15 threads com última externa não automática (5 substantivas + 10 ruído); 0 mensagens humanas externas em 07:02Z→08:01Z; 0 erros de leitura; 0 envios.
- 0 `body-*.txt`; 0 appends; ledgers com mtime inalterada (ceo 04:04:30Z; hot/history 2026-09-20T12:50:13Z).

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail não encontrou nenhuma resposta nova que precisasse de envio automático; as 5 threads externas não automáticas seguem como backlog de decisão (Aventis/Acolucci/Vanessa) ou revisão/encerrada (Edna/Átomo). A checagem da última hora confirmou que as mensagens externas são promoção/recesso/auto-replies/boletos, não leads.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/telefônica/financeira pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T0801Z — exit 0, 0 ledger signals, 0 sends, 5 backlog`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T0801Z`.
- Push FF sobre `c3b1a1a0d5` (base `deliver-homepage-sanity-20261114`, sem commit estrangeiro na ponta); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; sem amend/force; commit por caminho explícito; dirty/untracked pré-existentes intactos.