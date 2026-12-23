# Reply-followup loop — 2026-12-23T11:00Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T11:01:07.692177+00:00", "run_id": "20261223-110107", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado (mtime 2026-12-23T08:01:07-03) com os mesmos campos.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado do ciclo 10:00Z:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (mtime 2026-11-06T12:34:31Z).
- `lead-crm/ceo_outreach_ledger.jsonl`: 11 linhas / SHA `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef` (mtime 2026-12-23T01:04:30Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (mtime 2026-09-20T09:50:13Z).
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --all` (paginação completa, `nextPageToken` vazio ao final) → **872 mensagens / 597 threads** (2026-12-22 07:00 -03 → 2026-12-23 08:00 -03).
- Janela nova (07:00→08:01 -03, desde o ciclo 10:00Z): **73 mensagens**. Composição: 26 mensagens internas do Carlos (Zion), 16 envios de Kleber (SENT), 21 notificações de bots do GitHub (github-actions, kilo-code, cloudflare, bolt-new), 5 atualizações de task do ChatGPT, 1 newsletter (Revista Empreende), 1 promoção (EngCabling), 1 aviso de atraso de entrega (Mail Delivery Subsystem), 1 resposta externa (Abrahão/Delbras) e 1 resposta externa (C&F Plásticos). Nenhum outro humano externo.
- Classificação por thread (última mensagem por header `Date`, convertida para o offset de cada mensagem; a ordem da list não é cronológica): **2 threads com humano externo** (abaixo) e **1 thread operacional** (bounce/limite de entrega). As demais são internas, bots, newsletters, promoções ou atualizações automáticas.
- As 2 threads externas foram baixas com `gog gmail threads get -a kleber@ziontechgroup.com <threadId>` (2/2 OK, 0 erros) e o corpo foi lido no offset de cada mensagem.

### As 2 threads humanas/externas

1. `1a2a2808cbe28903` — C&F Plásticos / cfplasticos@gmail.com — única mensagem em 2026-12-23 07:44 -03 — "FERIAS COLETIVAS Re: C&F Plásticos + Zion | Triagem de peças técnicas e nacionalização". É aviso de recesso coletivo de 16/12/2026 a 05/01/2027, respondendo ao outreach de Kleber enviado às 07:44 -03. Não há pergunta nem decisão a tratar agora; o contato retorna em 05/01/2027. **Backlog: retomar após 05/01/2027, sem novo envio.**
2. `1a2580a9e82a1f10` — Abrahão (Delbras UPS) / coordenacaotecnica@delbrasups.com.br — 6 mensagens; a última é de Carlos Alcatrão em 2026-12-23 07:46 -03. Abrahão confirmou cobertura nacional e a necessidade de modelo/foto/descrição da falha; Carlos já respondeu que aguarda a identificação do equipamento antes de avançar. **Thread encerrada sem pendência — sem ação.**

### Evento operacional (não é reply)

- `1a2a163598da9514` — Mail Delivery Subsystem — "Delivery Status Notification (Delay)" para `contato@aletech.org`, sobre o envio frio de Kleber de 2026-12-22 21:32 -0800. Gmail vai reentregar por mais 66h; motivo: timeout de conexão (`aletech.org 2.57.91.92: timed out`). É retorno de envio outbound antigo, não resposta de lead. Registrar para checagem de entregável/endereço, sem reenvio automático.

### Ruído, sem ação

- Internas do Carlos (26), envios de Kleber (16), bots do GitHub (21), atualizações de task do ChatGPT (5), newsletter Revista Empreende, promoção EngCabling e o aviso de atraso acima. Nenhuma exige reply automático.

## 4. Backlog

**Novo neste ciclo (1):**

- `1a2a2808cbe28903` — C&F Plásticos / cfplasticos@gmail.com (07:44 -03 23/12): recesso coletivo até 05/01/2027. Retomar após essa data; sem envio automático.

**Carregado do ciclo anterior (3, sem novo inbound):**

- `1a29ae9104cbcb00` — Aventis / Regis Casellato (18:02Z 22/12): decisão comercial/estoque pendente (locação 12 meses, frete por conta do cliente, entrega a partir de 04/01/2027). Sem resposta automática.
- `1a2080e53e507106` — Vanessa Santos / LD Soluções (12:19Z 22/12): conciliação financeira da NF 134/26 pendente; Kleber já respondeu em 12:17Z que retorna após a baixa. Sem novo envio.
- `1a29db47114307fe` — Edna Silva / Controle Net (12:22Z 22/12): orçamento 116407-1 para revisão interna; não é reply.

**Resolvido no ciclo anterior:** `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo: ack final, thread concluída.

## 5. Ação manual

Nenhum envio manual nesta execução. Nenhum candidato tinha inbound claro que dispensasse decisão comercial/telefônica/financeira pendente, e o único recesso (C&F) é assíncrono por natureza. Não houve linha nova em `lead-crm/ceo_outreach_ledger.jsonl`, nenhum `body-*.txt` e nenhum append em ledger.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, inalterado (mtime 2026-12-23T01:04:30Z).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas; `grep -c followup_sent` = 0 (mtime 2026-11-06T12:34:31Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha, SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem novo envio (mtime 2026-09-20T09:50:13Z).
- Gmail: 872 mensagens / 597 threads; `nextPageToken` vazio; 73 novas em 07:00→08:01 -03; 2 threads externas humanas lidas (2/2, 0 erros); 1 thread operacional; 0 envios; 0 `body-*.txt`; 0 appends; ledgers com mtime e SHA inalterados.
- Git: branch `deliver-homepage-sanity-20261114`; report e tracker commitados por caminho explícito; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa, identificou duas respostas externas no intervalo: uma thread já encerrada por Carlos (Delbras) e um recesso coletivo (C&F) que só precisa de retomada após 05/01/2027. Nenhum envio automático se aplicava.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/telefônica/financeira pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1100Z — exit 0, 0 ledger signals, 0 sends, 2 external human threads (1 backlog, 1 resolved), 0 manual sends`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1100Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.