# Reply-followup loop — 2026-12-23T04:01Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T04:00:54.603795+00:00", "run_id": "20261223-040054", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` gravado com os mesmos campos.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h` (400 messages) + `older_than:12h newer_than:24h` (333 messages), cobrindo 2026-12-22 01:02 a 2026-12-23 00:58 (-03).
- Mensagens únicas após dedupe: **651**.
- Filtros aplicados: self (`kleber@`), interno (`carlos@`, `comercial@`, `commercial@`), GitHub/OpenAI/calendar/notificações automáticas, newsletters/promos, `Resposta automática`, bounce/mailer-daemon, endereço suprimido e `CATEGORY_PROMOTIONS`/`CEO/Informativos`.
- Resultado: **40 threads externas não automáticas**.
  - **13** com última mensagem de Kleber/Carlos (tratadas): Veritas, RPTECH, Delbras, CoelhoLog, CLS, TCE-GO, Espigão, Andrey, FoxTI, Mantiqueira, Systemframe, EuroInfo e SITEC.
  - **27** com última mensagem externa. Desses, **1** recebeu resposta manual nesta execução (SYSTEMSI) e **26** ficaram em backlog: 6 revisões comerciais/técnicas e 20 sem ação (ack, notícia, fatura, aviso ou marketing).

## 4. Ação manual

- Thread: `1a23c063b4511908` — SYSTEM e Zion | apoio presencial a servidores e redes em Caruaru.
- Para: `contato@systemsi.com.br`; CC: `commercial@ziontechgroup.com`.
- Assunto: `Re: SYSTEM e Zion | apoio presencial a servidores e redes em Caruaru`.
- Message ID: `1a2a1124aa138e9c`.
- Enviado: `2026-12-23T04:01:30+00:00` (exit 0).
- Conteúdo: confirmação das condições informadas por Davison (R$ 350/2h, R$ 150/h adicional, 24h de antecedência, validade de 90 dias, pagamento até 15 dias após NF, PIX/transferência) e registro de que nenhuma visita/OS está reservada até definição de escopo e disponibilidade.
- Verificação: `gog gmail threads get` retorna 8 mensagens; última = `1a2a1124aa138e9c`; To/Cc corretos; `In-Reply-To` e `References` presentes.
- Ledger: linha append em `lead-crm/ceo_outreach_ledger.jsonl` com `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`, `purpose: reply_systemsi_terms_confirmation`.

## 5. Backlog (26 threads com última mensagem externa)

### Revisão comercial/técnica pendente (6)

- `1a29ea9691da646a` — Acolucci / Giuseppe Colucci: pediu contato por celular (41 98821-3118). Decisão de ligação pendente; sem resposta por e-mail.
- `1a29ae9104cbcb00` — Aventis / Regis Casellato: confirmou itens e prazo a partir de 04/01/2027, frete por conta do cliente; pergunta se a Zion atende. Decisão comercial/estoque pendente.
- `1a292e164c698427` — Controle Net / Edna: pergunta se "PRO" é mesmo modelo, ficha QNAP, USB 3.2, SHR/RAID 1 e tributos/frete. Revisão técnica pendente.
- `1a29db47114307fe` — Controle Net / Edna: link do orçamento 116407-1. Mesma negociação já acompanhada em `1a292e164c698427`; sem resposta separada.
- `1a29d527382378db` — Agis / Keilla: enviou lista de preços CSP (validade 30/12/2026), mas não respondeu titularidade/tenant nem confirmou prazo de entrega. Revisão comercial pendente.
- `1a281404f5120205` — SND / Polyana: detalhou o processo de habilitação Huawei; revisão técnica/comercial e checklist pendentes.

### Sem ação nesta execução (20)

- `1a2886a33b88d6fa` — Átomo / Deivid: ack final ("ficamos à disposição"); thread concluída.
- `1a2080e53e507106` — LDSistemas / Vanessa: obrigado após o retorno da NF 134/26; thread concluída.
- `1a2a050dff82c12a` — Info BR / Watson-Marlow: auto-ack de CRM (case CAS-1802679-X5B3Y5).
- `1a29fdfa3993ced0` — Dhravya / Supermemory: atualização de produto.
- `1a29fdcb75415fe0` — Exa: anúncio de lançamento.
- `1a29f96bfc08adf1` e `1a29f2812955f522` — Riviera: faturas INV/2162595 e INV/2162677 (cobrança, não reply).
- `1a29dd8b193f5fdb` — Associação Riviera: informativo semanal.
- `1a29f05bae72b9b1`, `1a29f922a298317d`, `1a29eb836359f20b`, `1a29e682b578a59d`, `1a29cf15b23e371f`, `1a29ced3dbb032da`, `1a29dd8a40d9b68a` — promocões (Samsung, Jangada, EA Sports, Airan, Agrius, Canary).
- `1a29e8f292112853` — Megabelt: aviso de férias coletivas.
- `1a29dae94f4f842c` — Correios: atualização de prazos do ciclo 01/2027.
- `1a29d4eb4b577094` — Pictest: e-mail automático de marketing.
- `1a29c30b44803591` — LADE: e-mail desativado; remover antigo e usar novo endereço. Não responder ao endereço suprimido.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, 4438 bytes; diff = 1 linha adicionada (SYSTEMSI).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, 3547 bytes; `grep -c followup_sent` = 0.
- Thread SYSTEMSI: 8 mensagens; last id `1a2a1124aa138e9c`; To/Cc corretos; headers de reply presentes.
- Arquivos sujos/pré-existentes (`automation/lead_forge.py`, `outreach-send-log.jsonl`, probes/relatórios de sanity) não foram tocados; commit apenas pelos caminhos explícitos.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail encontrou 1 resposta clara e 6 itens que exigem decisão comercial/técnica, evitando envio automático indevido.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/telefônica pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta Gmail — 0 signals não é prova de ausência de replies`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T0401Z — exit 0, 0 ledger signals, 1 manual reply, 26 backlog`
- Append do SHA do commit em `.cron_last_commit_tracker`.
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T0401Z`
- Re-checar `git ls-remote`, push FF (sem amend/force) e checagem de quatro vias: local == origin == ls-remote == API.