# Reply-followup loop — 2026-12-23T1300Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T13:00:53.441312+00:00", "run_id": "20261223-130053", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado do ciclo 12:01Z antes da minha ação manual:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (mtime 2026-11-06T12:34:31Z).
- `lead-crm/ceo_outreach_ledger.jsonl`: 11 linhas / SHA `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef` (mtime 2026-12-23T01:04:30Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (mtime 2026-09-20T09:50:13Z).
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --all` (paginação completa, `nextPageToken` vazio ao final) → **988 mensagens / 686 threads** (2026-12-22T13:00Z → 2026-12-23T13:00Z).
- Janela nova (12:01Z→13:00Z, desde o ciclo 12:00Z): **100 mensagens / 76 threads**. Composição: mensagens internas do Carlos, envios de Kleber, atualizações de task do ChatGPT, notificações de bots do GitHub, DSN e 12 mensagens externas em 10 threads.
- **10 threads com mensagem externa nova após 12:01Z.** Classificação (última mensagem por header `Date`, não por ordem de lista):

  - **1a2a2e1608c951bb** — Nielson Bispo dos Santos / Pauta SEG / 7532 — 12:59Z — cotação de 5x TP-Link LS1005G: R$ 78,99/un., R$ 394,95 total, frete aprox. R$ 65,00 (Braspress, até 5 dias úteis, SC), garantia 7 dias Pauta + 3 anos fabricante, válida até 31/12/2026. **Reply claro; resposta enviada.**
  - `1a255a1ccef449d8` — Primex / Karolayne — 12:32Z — fornecedores em férias; Force Line 636 sem disponibilidade; NHS 120 V não atende aos 115 V exigidos. Carlos já encerrou em 12:26Z; sem nova ação.
  - `1a2a29838a5872fb` — André Malige / MANS-NET — 12:27Z — “leider nicht verfügbar” (não disponível). Sem ação.
  - `1a2a2db2c9af084c` — Lanworks — 12:23Z — procedimento genérico de consulta de preços (PJ de SP, sem revenda, órgão público deve informar edital/TR). Não é reply; sem ação.
  - `1a2a2e739a101c56` — Sigma — 12:36Z — “Resposta automática”. Sem ação.
  - `1a2a04fe93613f4e` — Sc Brasil / Ingrid — 11:56Z e 12:04Z — cotação de 2 ribbons HID Fargo YMCKO 75458; Carlos respondeu em 12:16Z pedindo confirmação de cidade/UF, disponibilidade, preço, tributos e garantia. Sem PO; aguardando.
  - `1a1888364fd1470a` — J&T / DEYSE — 12:25Z — Carlos respondeu em 12:58Z; thread encerrada; sem ação.
  - `1a292e164c698427` — Edna / Controle Net — 12:49Z — Kleber respondeu em 12:53Z; thread encerrada; sem ação.
  - `1a281404f5120205` — Polyana / SND — 12:50Z — Carlos respondeu em 12:53Z; thread encerrada; sem ação.
  - `1a2a2ca1e0fca795` — Restaurante Jangada — 12:04Z — promoção de Natal; sem ação.

- As 10 threads foram baixas com `gog gmail threads get -a kleber@ziontechgroup.com <threadId>` (10/10 OK, 0 erros); o corpo foi lido no offset de cada mensagem. A ordenação final usa o header `Date` em UTC, conforme a regra do skill — a ordem de lista não é cronológica.

## 4. Ação manual

- **Enviado:** `consultor13@pauta.com.br` (Nielson Bispo dos Santos / Pauta SEG), CC `commercial@ziontechgroup.com`.
- Assunto: `RE: Zion | Cotação de revenda 5 switches TP-Link LS1005G`.
- Thread: `1a2a2e1608c951bb`; mensagem: `1a2a30458b6f9594`.
- Conteúdo: reconheceu a cotação (5x R$ 78,99 = R$ 394,95; frete aprox. R$ 65,00; garantia 7 dias Pauta + 3 anos fabricante; validade 31/12/2026) e pediu NF/proposta, tributos e condições de pagamento; deixou claro que não há reserva ou compra enquanto avalia internamente.
- Verificação: `gog gmail threads get -a kleber@ziontechgroup.com -j 1a2a2e1608c951bb` → última mensagem `1a2a30458b6f9594`, labels `SENT`, To `consultor13@pauta.com.br`, CC `commercial@ziontechgroup.com`, `In-Reply-To` e `References` presentes.
- Ledger: linha append em `lead-crm/ceo_outreach_ledger.jsonl` com `ts=2026-12-23T13:08:00Z`, `status=sent`, `trigger=inbound_reply`, `source=gog_gmail`; diff de 1 inserção, CRLF preservado.
- Nenhum outro envio. Não houve `body-*.txt` residual e nenhum append nos outros dois ledgers.

## 5. Backlog

**Novo neste ciclo (10 threads externas):**

- `1a2a2e1608c951bb` — Nielson / Pauta SEG: cotação recebida; resposta enviada; aguardando NF/proposta, tributos e pagamento; sem reserva/compra.
- `1a255a1ccef449d8` — Primex / Karolayne: recesso de fornecedores; Force Line 636 sem disponibilidade; NHS 120 V não atende. Retomar apenas se houver disponibilidade posterior; sem pedido formal.
- `1a2a29838a5872fb` — André Malige / MANS-NET: não disponível. Encerrado; sem ação.
- `1a2a2db2c9af084c` — Lanworks: orientação genérica de preços, não reply. Sem ação.
- `1a2a2e739a101c56` — Sigma: resposta automática. Sem ação.
- `1a2a04fe93613f4e` — Sc Brasil / Ingrid: cotação de 2 ribbons; Carlos pediu confirmação de cidade/UF, disponibilidade, preço, tributos e garantia. Retomar com esses dados; sem PO.
- `1a1888364fd1470a` — J&T / DEYSE: resposta de Carlos em 12:58Z; thread encerrada. Sem ação.
- `1a292e164c698427` — Edna / Controle Net: resposta de Kleber em 12:53Z; thread encerrada. Sem ação.
- `1a281404f5120205` — Polyana / SND: resposta de Carlos em 12:53Z; thread encerrada. Sem ação.
- `1a2a2ca1e0fca795` — Restaurante Jangada: promoção de Natal. Sem ação.

**Carregado do ciclo anterior (sem novo inbound):**

- `1a29ae9104cbcb00` — Aventis / Regis Casellato: disponibilidade confirmada, entrega a partir de 04/01/2027, frete por conta do cliente; decisão comercial/estoque pendente (locação 12 meses). Retomar com cotação formal.
- `1a2652de1144f688` — HCLTech / Shriparna: aguardando feedback do cliente na 1ª/2ª semana de 01/2027; deck técnico consolidado ainda pendente. Sem resposta automática.
- `1a2886a33b88d6fa` — Átomo / Deivid: ack de disponibilidade enviado; próximos chamados avulsos a confirmar escopo/valor/disponibilidade; sem reserva.
- `1a29db47114307fe` — Edna Silva / Controle Net: orçamento 116407-1 para revisão interna; não é reply.
- `1a2a2808cbe28903` — C&F Plásticos: recesso coletivo até 05/01/2027; retomar após essa data, sem novo envio.
- `1a2a14dc39a6bb70` — BR Compressores: recesso de 21/12/2026 a 06/01/2027; sem ação.
- `1a2a28f2063071b5` — EngCabling: agradecimento; sem ação.
- `1a2a2b498e353de8` — Hemmersbach: lembrete automático de assinatura de contrato; ação administrativa fora do escopo do loop.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: 12 linhas / SHA `e4d99bf88777244c2e725fb6d343b21dab3528ade6190ea1be05221b944a901d`; diff `1 insertion(+)`; CRLF preservado.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; inalterado; `grep -c followup_sent` = 0.
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; inalterado; `grep -c followup_sent` = 0.
- Gmail: 988 mensagens / 686 threads em 24h; 100 mensagens / 76 threads na janela 12:01Z→13:00Z; 12 mensagens externas / 10 threads; 5 threads com última externa antes do envio (Lanworks, André, Primex, Sigma, Nielson); 1 reply enviado (Nielson); 9 sem ação/classificadas.
- Thread Nielson: 3 mensagens, última `1a2a30458b6f9594` (`SENT`), To/CC corretos, `In-Reply-To`/`References` presentes.
- Git: branch `deliver-homepage-sanity-20261114`; relatório, ledger e tracker commitados por caminho explícito; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa e ordenação por header `Date`, capturou a cotação do Nielson que o ledger não tinha. O reply foi enviado, verificado e logado com CRLF preservado.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com “sem respostas”. O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de “sem decisão comercial/técnica/financeira pendente”.
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`; `[GAP] 9 threads externas novas precisam de atribuição/próxima ação`; `[GAP] ledgers param em 2026-12-23T04:01:30Z e o append manual precisa de preservação CRLF`; `[GAP] relatos por ciclo acumulam sem poda`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1300Z — exit 0, 0 ledger signals, 1 manual send (Nielson/Pauta), 9 classified/closed, ledger 12 lines`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1300Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.