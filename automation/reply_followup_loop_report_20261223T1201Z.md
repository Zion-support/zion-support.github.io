# Reply-followup loop — 2026-12-23T12:01Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T12:01:00.067832+00:00", "run_id": "20261223-120100", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado do ciclo 11:00Z:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (mtime 2026-11-06T12:34:31Z).
- `lead-crm/ceo_outreach_ledger.jsonl`: 11 linhas / SHA `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef` (mtime 2026-12-23T01:04:30Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (mtime 2026-09-20T09:50:13Z).
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --all` (paginação completa, `nextPageToken` vazio ao final) → **928 mensagens / 642 threads** (2026-12-22T12:01Z → 2026-12-23T12:01Z).
- Janela nova (11:01Z→12:01Z, desde o ciclo 11:00Z): **84 mensagens**. Composição: 38 mensagens internas do Carlos, 10 externas variadas, 14 envios de Kleber, 7 atualizações de task do ChatGPT, 13 notificações de bots do GitHub e 2 DSN.
- **18 threads** com mensagem de entrada após 11:01Z. Classificação:
  - **Humanas/externas substantivas (5):**
    1. `1a255a1ccef449d8` — Primex Distribuidora / vendas28@primexdistribuidora.com.br — 12:09Z — cotação de nobreak 1000VA com saída 115 V; ofertaram NHS de 120 V, não atende ao requisito; aguardando cotação do SKU 115 V / Force Line 636. Sem pedido formal.
    2. `1a2a04fe93613f4e` — Ingrid Assad / vendas2@scbrasil.com — 11:56Z e 12:04Z — cotação de 2 ribbons HID Fargo YMCKO 75458; coletou CNPJ/entrega e propôs orçamento para retirada; Carlos respondeu em 12:05Z pedindo confirmação de cidade/UF, disponibilidade, preço, tributos e garantia. Sem pedido formal/PO.
    3. `1a2a23b3f45d30ab` — Rodrigo Machado / rodrigo@rpminformatica.com — 11:29Z — RFQ de 60 conectores RJ45 Keystone Cat6; pediu dados/quantidade para cotação; Carlos respondeu em 11:31Z com quantidade, requisitos técnicos e prazo. Aguardando cotação.
    4. `1a2a296763ccf1bd` — Icaro Soares / Waz Distribuição (via comercial@ziontechgroup.com) — 11:08Z — solicitação de dados para cotação QNAP; Carlos respondeu em 11:09Z com razão social, CNPJ, IE, contatos e destino. Aguardando cotação.
    5. `1a2652de1144f688` — Shriparna Bhattacharyya / HCLTech — 11:48Z — status da proposta TIM Multi Vendor: aguardando feedback do cliente na 1ª/2ª semana de janeiro de 2027; sem necessidade de resposta imediata; deck técnico consolidado ainda pendente.
  - **Resolvida por envio de Carlos:** `1a2a21a56782baa4` — FUNTEC — entrada de 11:18Z confirmando recebimento do cadastro Conveniar; Carlos respondeu em 11:18:40Z confirmando recebimento e reemissão se o convite expirar. Thread encerrada sem pendência.
  - **Internas/bots/newsletters/DSN, sem ação:** Restaurante Jangada (promoção de Natal), Portal de Compras Públicas (alerta de licitações), Hemmersbach (lembrete automático de assinatura), 2 DSN de falha de entrega, ChatGPT (atualização de task), notificações do GitHub (falhas de PR/CI) e a nota interna de cotação QNAP/Waz.
- As 5 threads humanas/externas foram baixas com `gog gmail threads get -a kleber@ziontechgroup.com <threadId>` (5/5 OK, 0 erros) e o corpo foi lido no offset de cada mensagem.

## 4. Backlog

**Novo neste ciclo (5):**

- `1a255a1ccef449d8` — Primex / Karolayne (12:09Z 23/12): cotação de nobreak 1000VA com saída 115 V; NHS de 120 V não atende. Retomar com cotação do SKU 115 V / Force Line 636; sem pedido formal.
- `1a2a04fe93613f4e` — Sc Brasil / Ingrid (11:56Z e 12:04Z 23/12): cotação de 2 ribbons 075458; Carlos já enviou CNPJ/entrega e pediu confirmação de cidade/UF, disponibilidade, preço, tributos e garantia. Retomar com confirmação e condição de retirada/frete; sem PO.
- `1a2a23b3f45d30ab` — RPM Informática / Rodrigo (11:29Z 23/12): RFQ de 60 conectores RJ45 Keystone Cat6; Carlos enviou quantidade e requisitos. Retomar com cotação, ficha, garantia 12 meses e prazo.
- `1a2a296763ccf1bd` — Waz / Ícaro (11:08Z 23/12): cotação QNAP; Carlos enviou dados cadastrais. Retomar com cotação e validação de endereço/Uberlândia/MG.
- `1a2652de1144f688` — HCLTech / Shriparna (11:48Z 23/12): status da proposta TIM; aguardando feedback do cliente na 1ª/2ª semana de 01/2027. Sem resposta automática; acompanhar deck técnico consolidado.

**Carregado do ciclo anterior (4, sem novo inbound):**

- `1a29eeb4e1918f66` — Aventis / Regis Casellato (18:02Z 22/12): decisão comercial/estoque pendente (locação 12 meses, frete por conta do cliente, entrega a partir de 04/01/2027).
- `1a29db0fbfc46d77` — Vanessa Santos / LD Soluções (12:19Z 22/12): conciliação financeira da NF 134/26 pendente; Kleber já respondeu que retorna após a baixa.
- `1a29db47114307fe` — Edna Silva / Controle Net (12:22Z 22/12): orçamento 116407-1 para revisão interna; não é reply.
- `1a2a2808cbe28903` — C&F Plásticos / cfplasticos@gmail.com (07:44Z 23/12): recesso coletivo até 05/01/2027; retomar após essa data, sem novo envio.

**Resolvido neste ciclo:** `1a2a21a56782baa4` — FUNTEC — ack de recebimento do cadastro Conveniar, thread encerrada por Carlos.

## 5. Ação manual

Nenhum envio manual nesta execução. Nenhum candidato tinha inbound claro que dispensasse decisão comercial/técnica/financeira pendente. Não houve linha nova em `lead-crm/ceo_outreach_ledger.jsonl`, nenhum `body-*.txt` e nenhum append em ledger.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, inalterado (mtime 2026-12-23T01:04:30Z).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas; `grep -c followup_sent` = 0 (mtime 2026-11-06T12:34:31Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha, SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem novo envio (mtime 2026-09-20T09:50:13Z).
- Gmail: 928 mensagens / 642 threads em 24h; 84 mensagens na janela 11:01Z→12:01Z; 18 threads com entrada; 5 humanas/externas lidas (5/5, 0 erros); 1 resolvida (FUNTEC); 0 envios; 0 `body-*.txt`; 0 appends; ledgers com SHA/linhas inalterados.
- Git: branch `deliver-homepage-sanity-20261114`; report e tracker commitados por caminho explícito; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa, identificou cinco entradas humanas/externas novas — quatro negociações comerciais ativas (Primex, Sc Brasil, RPM, Waz) e um status de proposta (HCLTech) — mais uma thread resolvida por Carlos (FUNTEC). Nenhum envio automático se aplicava.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/técnica/financeira pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`; `[GAP] 4 threads comerciais novas aguardam atribuição/resposta de Kleber ou Carlos`; `[GAP] ledgers param em 2026-12-23T01:04:30Z e envios manuais não são logados`; `[GAP] relatos por ciclo acumulam sem poda`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1201Z — exit 0, 0 ledger signals, 0 sends, 4 new commercial threads + 1 bid status, 0 manual sends`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1201Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.
