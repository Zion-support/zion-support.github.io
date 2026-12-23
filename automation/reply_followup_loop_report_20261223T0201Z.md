# reply_followup_loop.py — 2026-12-23T0201Z (EXECUTED, 0 sinais de ledger / 0 envios / 1 resposta nova para triagem — Átomo, encerramento)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-23T02:01:08Z`, `run_id 20261223-020108`.
- Saída do loop: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.
- Script intacto: `automation/scripts/reply_followup_loop.py`, 8490 B, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` (mesmo sha dos runs 0007Z, 0101Z e este — sem drift). `python3 -m py_compile` OK.

## Por que 0 sinais no loop

O classificador só aceita status explícito de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) e endereços válidos. `sent`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, `draft_ceo_reply` (sem `status`) e `last_status: sent` não são resposta.

- `hot_followup_reply_ledger.jsonl` — 11 linhas, todas de saída/draft de 2026-07-12 (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `decision: no_reply`, `action: draft_ceo_reply`) ou `last_status: sent`. Nenhuma linha com status de reply. `to` em lista, self e `to_addr` são descartados.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 10 linhas (9 anteriores + TCE-GO do run 0101Z). Nenhum destino novo no `sent_map` auto-referencial.

**Gap conhecido (repetido):** o loop lê apenas os três ledgers e não lê Gmail. `reply_signals_found=0` é ausência de detecção no ledger, não prova de que não existe resposta real. Por isso este run incluiu scan de Gmail em read-only.

## Gmail — scan read-only (janela 24h)

- Fonte: `gog gmail messages list -j --max 500 "newer_than:24h -in:sent"` com exclusão de GitHub/OpenAI/mailer-daemon/calendar-notifications → 202 mensagens, 87 externas de 71 remetentes; ~24 fios de negócio examinados com `threads get -j` (headers, `internalDate`, último remetente).
- **1 entrada externa nova desde o run 0101Z (01:07Z):** Átomo — Deivid Jefferson Kutschenko (`deivid@atomo.net.br`), thread `1a2886a33b88d6fa`, msg `2026-12-23T01:05:40Z`, "Obrigado pela confirmação. Ficamos à disposição para avaliar os próximos chamados em Maringá. A cada solicitação, confirmaremos por este fio o escopo, o valor e a disponibilidade antes do agendamento." Encerramento cordial, sem pergunta e sem decisão comercial/telefone pendente → **sem resposta necessária**; registrado no backlog como "sem ação".
- **7 fios em backlog não respondidos** (últimas mensagens externas exatas):
  - **SystemSI** (`contato@systemsi.com.br`, thread `1a23c063b4511908`) — 11:56:45Z; confirma condições (visita até 2h R$ 350,00; hora adicional R$ 150,00; antecedência 24h úteis; validade 90 dias; pagamento até 15 dias após NF; PIX/transferência). Falta data/horário da visita em Caruaru para agendar.
  - **Agis** (`keilla.gama@agis.com.br`, thread `1a29d527382378db`) — 12:53:34Z; lista de preços CSP e item destacado, validade 30/12/2026. Falta revisão e retorno antes do prazo.
  - **SND** (`polyana.leite@snd.com.br`, thread `1a281404f5120205`) — 11:00:00Z; detalhou etapas de habilitação como parceira Huawei. Falta decisão/início do cadastro.
  - **Aventis Rental** (`regis.casellato@aventisrental.com.br`, thread `1a29ae9104cbcb00`) — 18:02:23Z; lista itens (anexo imagem), entrega a partir de 04/01/2027, frete por conta do cliente; pergunta se Zion atende. Falta confirmar quantidades/modelos.
  - **Controle Net** (`edna@controle.net`, thread `1a292e164c698427`) — 13:04:26Z; esclarece que o item da proposta vai para especificações técnicas e linka TS-216G Pro; troca de modelo/escopo ambígua, precisa clarificar antes de cotar.
  - **Acolucci** (`giuseppe@acolucci.com.br`, thread `1a29ea9691da646a`) — 18:03:11Z; não entendeu a proposta e pede contato por celular 41988213118. Necessita ligação, não e-mail genérico.
  - **LDSistemas** (`vanessa.santos@ldsistemas.com.br`, thread `1a2080e53e507106`) — 12:19:07Z; agradecimento após NF/orçamento; não requer resposta (só acompanhamento interno de conciliação).
- **Fios respondidos desde 0107Z:** TCE-GO (`licitacoes@tce.go.gov.br`, thread `1a29b48ab82cca7b`) última mensagem Zion `1a2a06fd48adade8` em 01:06:53Z (resposta do run 0101Z); Espigão (`1a29e8171206905c`) em 00:13:52Z; FoxTI/InLog (`1a29d0e5b57f5bce`) em 00:05:52Z; Andrey/Santana (`1a28b7a4512f4f35`) em 00:05:50Z. Nenhuma outra entrada externa depois de 01:07Z.
- **Ruído filtrado (sem ação):** aviso de férias da Tbergamin (`comercial@tbergamin.com.br`), newsletter do Jangada (`atendimento@restaurantejangada.com.br`), GitHub/OpenAI/LinkedIn/Google/Airbnb, bounces e notificações.

## Ações fora do loop

- **0 envios neste run.** Não houve inbound claro que exigisse resposta sem decisão pendente; o loop não lê Gmail e não deve receber fila genérica sobre os 7 fios em backlog (dependem de agendamento, revisão de preço, decisão de cadastro, quantidades, esclarecimento técnico ou ligação).
- Nenhuma linha `followup_sent`, nenhum `body-*.txt` gerado, nenhum append nos três ledgers.

## Verificação pós-execução

- Ledgers inalterados vs run 0101Z: `hot_followup_reply_ledger.jsonl` 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 10 linhas, sha256 `7f278422ae21bb45cfd964d58fde9de0de6764f4a91de35d4be35918c6a9fbe4`.
- `grep -c followup_sent` = **0** nos três ledgers; 0 `body-*.txt`; nenhuma linha `followup_sent`.
- Threads verificadas via `threads get -j`: Átomo 6 mensagens, última externa `2026-12-23T01:05:40Z`; LDSistemas 4, última externa `12:19:07Z`; TCE-GO 3, última Zion `01:06:53Z` (headers de reply e Cc `commercial@ziontechgroup.com` conforme run 0101Z).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON re-lido; varredura de 24h confirmou que a única entrada externa nova (Átomo, 01:05:40Z) é encerramento sem ação e que os 7 fios do backlog continuam os mesmos, sem mensagem nova.
- O que poderia ser melhor: o loop continua cego ao Gmail e limitado a 3 envios/run; o backlog de 7 fios aguarda triagem humana/decisão comercial e não deve ser respondido em massa. Recomendação: incorporar scan read-only de Gmail (janela deslizante de 24h) ao loop, com fila de backlog e regra de "não responder o que exige decisão comercial/telefone".
- Risco observado: `reply_signals_found=0` sozinho não prova ausência de resposta; o scan Gmail é o contraponto. Neste run, ele encontrou 1 entrada nova (encerramento) e 7 fios em backlog.

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commits: relatório + sync do tracker (os SHAs ficam no `.cron_last_commit_tracker`, não neste corpo, para não criar cadeia de commits de preenchimento). Push fast-forward, sem amend/force; `git add` por caminho explícito.
- `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc`, `M outreach-send-log.jsonl` e untracked pré-existentes permanecem intactos/não commitados.