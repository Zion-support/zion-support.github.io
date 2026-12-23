# Reply-followup loop — 2026-12-23T1406Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T14:01:17.193522+00:00", "run_id": "20261223-140117", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado antes da minha ação manual (só o `ceo_outreach_ledger` recebeu append depois):

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (mtime 2026-11-06T12:34:31Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (mtime 2026-09-20T09:50:13Z).
- `lead-crm/ceo_outreach_ledger.jsonl`: 12 linhas antes do append (última linha `2026-12-23T13:08:00Z`); 14 linhas depois.
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --all` (paginação completa, `nextPageToken` vazio ao final) → **1051 mensagens / 721 threads** (2026-12-22T14:00Z → 2026-12-23T14:00Z).
- Filtro `-from:me` para candidatos: **587 threads**; depois, por thread, a última mensagem foi determinada pelo header `Date` (offset próprio), não pela ordem de lista.
- **35 threads com última mensagem externa** (excluindo Kleber/Carlos, domínios internos, automatizados, promoções e listas). Classificação:

  - **1a23c063b4511908** — SYSTEMSI / contato@systemsi.com.br — 23/12 10:13 -03 — Davison confirma equipe disponível até o fim do ano, sem agendamentos. **Reply claro; resposta enviada.**
  - **1a2886a33b88d6fa** — Átomo / deivid@atomo.net.br — 22/12 22:05 -03 — Deivid agradece e fica à disposição para avaliar próximos chamados, confirmando escopo/valor/disponibilidade por fio. **Reply claro; resposta enviada.**
  - `1a2a235b62d8e91f` — 2M Digital / Elvis Martins — 23/12 13:07Z — Carlos encerrou a consulta de revenda em 13:04Z ("sem pedido ou reserva"); Elvis só cumprimenta. Thread encerrada; sem ação.
  - `1a2a29838a5872fb` — MANS-NET / André Malige — 23/12 12:27Z — "leider nicht verfügbar" (não disponível). Recusa; sem ação.
  - `1a2652de1144f688` — HCLTech / Shriparna — 23/12 11:48Z — nota interna: aguardando feedback do cliente, resposta esperada na 1ª/2ª semana de 01/2027. Sem ação até então.
  - `1a29ae9104cbcb00` — Aventis / Regis Casellato — 22/12 18:02Z — itens disponíveis, envio a partir de 04/01/2027, frete por conta do cliente; pergunta "Poderia nos dizer se atendem?". **Decisão comercial/estoque pendente** (locação 12 meses) → backlog para Kleber/Carlos; sem envio automático.
  - `1a2a2db2c9af084c` — Lanworks — 23/12 12:23Z — orientação genérica de consulta de preços (PJ de SP, sem revenda, órgão público deve informar edital/TR). Não é reply; sem ação.
  - `1a2a050dff82c12a` — Info BR / Watson-Marlow — 23/12 00:33Z — aceite automático de enquiry CAS-1802679-X5B3Y5. Sem ação.
  - `1a2a2b498e353de8` — Hemmersbach — 23/12 12:41Z — lembrete automático de assinatura de contrato. Ação administrativa fora do escopo do loop.
  - `1a2a2c2b02841c26` — Portal de Compras Públicas — 23/12 11:56Z — alerta de licitações para a Zion. Não é reply; sem ação.
  - `1a2a1faf757bd88a` — Marbella — 23/12 05:18 -03 — aceite automático, resposta em até 2 dias úteis. Sem ação.
  - `1a2a2808cbe28903` — C&F Plásticos — 23/12 02:44 -08 — recesso coletivo de fim de ano. Sem ação.
  - `1a2a1d66013b5284` — CBTEI — 23/12 07:38Z — "Resposta automática". Sem ação.
  - `1a2a1d65b7caa483` — Aépio — 23/12 07:38Z — "Resposta automática". Sem ação.
  - `1a2a2e739a101c56` — Sigma — 23/12 12:36Z — "Resposta automática". Sem ação.
  - `1a2a059d3d301111` — SKID — 23/12 00:42Z — "Resposta automática". Sem ação.
  - `1a2a21a56782baa4` — FUNTEC — última mensagem de Carlos (resposta interna, 23/12 03:18 -08). Sem ação.
  - `1a255a1ccef449d8` — Primex — última mensagem de Carlos (12:26Z). Sem ação.
  - `1a2a17e6e6a7c268` — pH Científica — recesso/férias coletivas. Sem ação.
  - `1a2a14dc39a6bb70` — BR Compressores — recesso de fim de ano. Sem ação.
  - `1a29e8f292112853` — Megabelt — aviso de férias coletivas. Sem ação.
  - `1a29e62b7085c6e1` — Tbergamin — ausência temporária (férias). Sem ação.
  - `1a29f96bfc08adf1` / `1a29f2812955f522` — Riviera — faturas/assinaturas (INV 2162595 e 2162677). Não são replies; sem ação.
  - `1a29fdfa3993ced0` — Supermemory — anúncio de produto. Sem ação.
  - `1a29fdcb75415fe0` — Exa — anúncio de produto. Sem ação.
  - `1a29e44aba145ac6` — noCRM — prospecção de venda. Sem ação.
  - `1a29e3f1a57d6c55` — BrokerIA — newsletter. Sem ação.
  - `1a29f5a5aa17fa6e` — ByteSize — newsletter. Sem ação.
  - `1a29f38d6eaabe8d` — TikTok For Business — créditos de anúncio. Sem ação.
  - `1a29ffa61b2ab5c7` / `1a29ff9ee709c8ab` — Airbnb — atividade de conta / código de verificação. Sem ação.
  - `1a2a28f4c09ed157` — Revista Empreende — newsletter. Sem ação.
  - `1a2a31d7813914c8` — Semrush — atualização de position tracking. Sem ação.

- As 35 threads foram baixas com `gog gmail thread get -j <threadId>` (35/35 OK, 0 erros); o corpo foi lido no offset de cada mensagem. A ordenação final usa o header `Date` em UTC, conforme a regra do skill — a ordem de lista não é cronológica.

## 4. Ação manual

- **Enviado 1:** `contato@systemsi.com.br` (Davison / SYSTEM), CC `commercial@ziontechgroup.com`.
- Assunto: `Re: SYSTEM e Zion | apoio presencial a servidores e redes em Caruaru`.
- Thread: `1a23c063b4511908`; mensagem: `1a2a338de680d740`.
- Conteúdo: reconheceu a disponibilidade até o fim do ano, pediu dia/horário e escopo do atendimento por este fio e deixou explícito que a visita só será reservada e a ordem de serviço emitida após essa confirmação — nada reservado até lá.
- Verificação: `gog gmail threads get -j 1a23c063b4511908` → 10 mensagens, última `1a2a338de680d740`, labels `SENT`, To `contato@systemsi.com.br`, CC `commercial@ziontechgroup.com`, `In-Reply-To` e `References` presentes.
- Ledger: linha append em `lead-crm/ceo_outreach_ledger.jsonl` com `ts=2026-12-23T11:06:06-03:00`, `status=sent`, `purpose=reply_systemsi_availability_ack`, `trigger=inbound_reply`, `source=gog_gmail`; diff de 1 inserção, CRLF preservado.

- **Enviado 2:** `deivid@atomo.net.br` (Deivid / Átomo), CC `commercial@ziontechgroup.com`.
- Assunto: `Re: Átomo e Zion | apoio presencial em redes de Maringá`.
- Thread: `1a2886a33b88d6fa`; mensagem: `1a2a338ece3c30e8`.
- Conteúdo: agradeceu o retorno e a disponibilidade, confirmou que cada solicitação será confirmada por este fio com escopo, valor e disponibilidade antes do agendamento, e deixou o próximo passo aberto.
- Verificação: `gog gmail threads get -j 1a2886a33b88d6fa` → 7 mensagens, última `1a2a338ece3c30e8`, labels `SENT`, To `deivid@atomo.net.br`, CC `commercial@ziontechgroup.com`, `In-Reply-To` e `References` presentes.
- Ledger: linha append com `ts=2026-12-23T11:06:06-03:00`, `status=sent`, `purpose=reply_atomodo_availability_ack`, `trigger=inbound_reply`, `source=gog_gmail`; diff de 1 inserção, CRLF preservado.

- Nenhum outro envio. Não houve `body-*.txt` residual e nenhum append nos outros dois ledgers.

## 5. Backlog

**Respondido neste ciclo (2):**

- `1a23c063b4511908` — SYSTEMSI / Davison: disponibilidade confirmada até o fim do ano; resposta enviada; aguardando dia/horário e escopo; sem visita/OS reservada.
- `1a2886a33b88d6fa` — Átomo / Deivid: disponibilidade para próximos chamados; resposta enviada; próximos chamados avulsos a confirmar escopo/valor/disponibilidade; sem reserva.

**Novo neste ciclo (33 threads externas; 2 respondidas, 31 classificadas/sem ação):**

- `1a2a235b62d8e91f` — 2M Digital / Elvis: consulta de revenda encerrada por Carlos (13:04Z, sem pedido/reserva); só cumprimento. Sem ação.
- `1a2a29838a5872fb` — MANS-NET / André: não disponível. Encerrado; sem ação.
- `1a2652de1144f688` — HCLTech / Shriparna: aguardando feedback do cliente na 1ª/2ª semana de 01/2027; deck técnico consolidado ainda pendente. Sem resposta automática.
- `1a29ae9104cbcb00` — Aventis / Regis: disponibilidade confirmada, entrega a partir de 04/01/2027, frete por conta do cliente; decisão comercial/estoque pendente (locação 12 meses). Retomar com cotação formal após decisão; sem reserva.
- `1a2a2db2c9af084c` — Lanworks: orientação genérica de preços, não reply. Sem ação.
- `1a2a050dff82c12a` — Info BR / Watson-Marlow: aceite automático de enquiry. Sem ação.
- `1a2a2b498e353de8` — Hemmersbach: lembrete automático de assinatura; ação administrativa fora do escopo.
- `1a2a2c2b02841c26` — Portal de Compras: alerta de licitações, não reply. Sem ação.
- `1a2a1faf757bd88a` — Marbella: aceite automático. Sem ação.
- `1a2a2808cbe28903` — C&F Plásticos: recesso coletivo. Sem ação.
- `1a2a1d66013b5284` — CBTEI: resposta automática. Sem ação.
- `1a2a1d65b7caa483` — Aépio: resposta automática. Sem ação.
- `1a2a2e739a101c56` — Sigma: resposta automática. Sem ação.
- `1a2a059d3d301111` — SKID: resposta automática. Sem ação.
- `1a2a21a56782baa4` — FUNTEC: última mensagem de Carlos. Sem ação.
- `1a255a1ccef449d8` — Primex: última mensagem de Carlos. Sem ação.
- `1a2a17e6e6a7c268` — pH Científica: recesso/férias. Sem ação.
- `1a2a14dc39a6bb70` — BR Compressores: recesso. Sem ação.
- `1a29e8f292112853` — Megabelt: férias coletivas. Sem ação.
- `1a29e62b7085c6e1` — Tbergamin: ausência temporária. Sem ação.
- `1a29f96bfc08adf1` / `1a29f2812955f522` — Riviera: faturas. Sem ação.
- `1a29fdfa3993ced0` — Supermemory: anúncio de produto. Sem ação.
- `1a29fdcb75415fe0` — Exa: anúncio de produto. Sem ação.
- `1a29e44aba145ac6` — noCRM: prospecção. Sem ação.
- `1a29e3f1a57d6c55` — BrokerIA: newsletter. Sem ação.
- `1a29f5a5aa17fa6e` — ByteSize: newsletter. Sem ação.
- `1a29f38d6eaabe8d` — TikTok: créditos de anúncio. Sem ação.
- `1a29ffa61b2ab5c7` / `1a29ff9ee709c8ab` — Airbnb: atividade/código. Sem ação.
- `1a2a28f4c09ed157` — Revista Empreende: newsletter. Sem ação.
- `1a2a31d7813914c8` — Semrush: position tracking. Sem ação.

**Carregado de ciclos anteriores (sem novo inbound):**

- `1a2a04fe93613f4e` — Sc Brasil / Ingrid: cotação de 2 ribbons HID Fargo YMCKO 75458; Carlos pediu confirmação de cidade/UF, disponibilidade, preço, tributos e garantia. Sem PO; aguardando.
- `1a29db47114307fe` — Edna Silva / Controle Net: orçamento 116407-1 para revisão interna; não é reply.
- `1a2a28f2063071b5` — EngCabling: agradecimento; sem ação.
- `1a1888364fd1470a` — J&T / DEYSE: resposta de Carlos em 12:58Z; thread encerrada. Sem ação.
- `1a292e164c698427` — Edna / Controle Net: Kleber respondeu em 12:53Z; thread encerrada. Sem ação.
- `1a281404f5120205` — Polyana / SND: Carlos respondeu em 12:53Z; thread encerrada. Sem ação.
- `1a2a2ca1e0fca795` — Restaurante Jangada: promoção de Natal. Sem ação.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c`; diff `2 insertions(+)`; CRLF preservado; `grep -c followup_sent` = 0.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; inalterado; `grep -c followup_sent` = 0.
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; inalterado; `grep -c followup_sent` = 0.
- Gmail: 1051 mensagens / 721 threads em 24h; 35 threads com última mensagem externa; 2 replies enviados (SYSTEMSI, Átomo); 33 classificadas/sem ação.
- Thread SYSTEMSI: 10 mensagens, última `1a2a338de680d740` (`SENT`), To/CC corretos, `In-Reply-To`/`References` presentes.
- Thread Átomo: 7 mensagens, última `1a2a338ece3c30e8` (`SENT`), To/CC corretos, `In-Reply-To`/`References` presentes.
- Git: branch `deliver-homepage-sanity-20261114`; relatório, ledger e tracker commitados por caminho explícito; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa e ordenação por header `Date`, capturou duas respostas reais (SYSTEMSI e Átomo) que o ledger não tinha. Ambos os replies foram enviados, verificados e logados com CRLF preservado.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/técnica/financeira pendente". A thread de Aventis fica como exemplo de inbound que exige decisão humana antes de qualquer resposta.
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`; `[GAP] 33 threads externas novas precisam de atribuição/próxima ação`; `[GAP] ledgers param em 2026-12-23T13:08:00Z e o append manual precisa de preservação CRLF`; `[GAP] relatos por ciclo acumulam sem poda`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1406Z — exit 0, 0 ledger signals, 2 manual sends (SYSTEMSI/Átomo), 33 classified/closed, ledger 14 lines`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1406Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.