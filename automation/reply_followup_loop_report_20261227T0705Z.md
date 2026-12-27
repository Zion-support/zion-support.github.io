# Reply-followup loop — 20261227T0705Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T07:01:30.539163+00:00","run_id":"20261227-070130","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T07:05Z (27/12 04:05 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas): `hot_followup_reply_ledger` (11) só com `sent_found`/`already_replied_in_thread`/`bounce_thread_already_present`/`already_sent_ceo_reply`/`no_reply`/`draft_ceo_reply`; `outreach_sent_history` (1) `send_blocked_analysis`; `ceo_outreach_ledger` (23) 21 `status: sent` + 2 sem `status`/`body`. Nenhuma linha inbound, nenhuma com corpo de reply. Os `status: sent` do CEO ledger são envios manuais anteriores (último em 2026-12-26T11:14:40Z), não respostas de terceiros — o script os exclui por design (`_NOT_REPLY_STATUS`).

SHAs/linhas **antes e depois idênticos** (sem append manual, sem envio):

- `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:24h` executada 2026-12-27T07:03Z: **372 mensagens / 109 threads de remetente externo**, 1 página, `nextPageToken` vazio, 0 erros. Todas as 109 threads foram lidas por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` (109/109, 0 erros) e ordenadas por `internalDate`/UTC, não pela listagem nem pelo header `Date` (este carrega o offset do remetente — a listagem mostra `-03`, ex.: Conceito 04:44Z aparece como 01:44).
- 105 das 109 threads têm a última mensagem de remetente externo; as outras 4 terminam em envio do Kleber/Carlos (fio fechado).
- Janela `newer_than:2h`: **26 mensagens / 11 threads externas**, 1 página, token vazio. Janela `newer_than:1h`: **14 mensagens / 7 threads externas**, 1 página, token vazio. `1h ⊆ 2h` confirmado por ids (12 mensagens só na janela de 2h).
- Cobertura: a triagem de 06:00Z cobriu até 06:00Z; a janela de 24h cobre 07:03Z (26/12)→07:03Z (27/12) e fecha a parte inicial. Sem buraco na cadeia.
- Categorias do scan de 24h (109 threads de remetente externo): GitHub/kilo-code/github-actions/Release ~80, OpenAI ~2, LinkedIn job alert, Instagram, Wincher, Samsung 2, Google Play, Google Calendar 2, HPE onboarding, Gate, XING, mailer-daemon 2 (bounces), Airbnb (booking), Conceito Tecnologia (auto-ack), AMM (thread do Carlos), CajamarTec (thread do Carlos). Nenhuma outra pessoa jurídica/contato real em aberto.

### Threads com última mensagem externa e destinatário real (não notificação)

| Thread | Contraparte | Última mensagem | Classificação |
|---|---|---|---|
| `1a2ae004865ad391` | Armando/AMM (Storwize V7000, FGV) | Armando, 12:33:13Z — ack ao envio do Carlos | Thread do Carlos (TO carlos@, Kleber em Cc); ack externo, sem pergunta, sem pendência de Kleber |
| `1a2b27876ef2bfe7` | CajamarTec | CajamarTec, 19:01:26Z — concordância com o envio do Carlos (faturamento individual, NF após execução) | Thread do Carlos (TO carlos@); ack de fechamento, sem pergunta |
| `1a2b5d076639c953` | Conceito Tecnologia | Atendimento, 04:44:26Z — auto-ack do protocolo 40816 | Auto-ack do envio do Kleber 04:43:29Z (thread separada, 1 mensagem, sem `In-Reply-To`); backlog, sem ação |
| `1a2a87ddd9b9d865` | Airbnb (Denise) | Airbnb, 15:33:23Z — confirmação de pré-aprovação | Notificação de booking, não reply; app/booking |
| `1a2a4487c397d192` | Astral Cloud | Mailer-daemon, 21:06:41Z — bounce `454 4.7.1 Relay access denied` | Bounce final; higiene/retry posterior, nunca reply |
| `1a2a163598da9514` | Aletech | Mailer-daemon, 08:38:58Z — timeout `2.57.91.92` | Bounce final; higiene/retry posterior, nunca reply |

As demais ~99 threads de última-externo são notificações automáticas (GitHub/kilo-code, GitHub Actions/Release, OpenAI/ChatGPT task update, LinkedIn job alert, Instagram, Wincher, Samsung marketing, Google Play/Calendar, HPE onboarding, Gate, XING). Nenhuma é resposta de cliente a uma pergunta aberta do Kleber.

### Reconciliação com o ciclo anterior

- Scan anterior (06:00Z): 371/313 (24h), 29/29 (2h), 10/10 (1h). Este: 372/109 (24h, só threads de remetente externo lidas), 26/11 (2h), 14/7 (1h). Os denominadores diferem por construção (o anterior dumpou todas as threads; este as 109 de remetente externo), não por contradição.
- Aritmética de janelas: 0 mensagens antes do início novo (07:03Z 26/12) e 16 depois do fim anterior (06:00Z 27/12) — 8 envios do Carlos, 6 notificações GitHub, 1 do Kleber (notificação), 1 do ChatGPT (task update). Todas são envio/notificação, não inbound externo.
- O valor 371 do ciclo anterior não é reproduzido por essa aritmética (372 − 0 + 16 = 388); trato a contagem anterior como não diretamente comparável (base/janela diferentes), não como superset nem erro do scan atual. O scan atual é auto-contido: 1 página, token vazio, 0 erros, 372.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches). Envio manual seria `status: sent`, não `followup_sent`.
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Não houve novo envio neste ciclo.
- 21 envios de descoberta no scan anterior são envios de prospecção (última mensagem é o envio), não envios do loop; não geram ledger de reply.

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 06:00Z–07:03Z nem no scan de 24h com último-externo de cliente não automatizado endereçado ao Kleber em To/Cc.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **Conceito Tecnologia:** auto-ack do protocolo 40816 recebido 04:44Z; aguardar contato da equipe, sem ação de Kleber.
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Higiene:** Astral Cloud (misconfigurado) e Aletech (temporário) — retry posterior/list hygiene, não reply.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/Instagram/LinkedIn/Wincher/Samsung/Google/HPE/Gate/XING → automação/ignorado.
  - **Rohan:** gap de ledger (2 envios, 1 linha) pré-existente; não reenviar.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do início do ciclo (23/1/11); sem diff.
- Gmail: 372/109 (24h), 26/11 (2h), 14/7 (1h); 1 página e token vazio em cada; 109/109 threads lidas, 0 erros; 105 últimas externas; 1 auto-ack do próprio Kleber, 2 acks em thread do Carlos, 2 bounces, resto notificação.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, probes, `__pycache__` e scripts de scan não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 9df3b43280560f94f87c97bbe011e124bf91ed67` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 9df3b43280560f94f87c97bbe011e124bf91ed67` (o `HEAD` remoto genérico aponta para outra branch e não é usado). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, scan de 24h com página única e token vazio, 2h/1h com token vazio e `1h ⊆ 2h` por ids, 109/109 threads lidas sem erro, classificação por remetente real e propriedade da thread (Kleber em To/Cc), `internalDate`/UTC em vez de offset de remetente, e reconciliação explícita das contagens.
- Melhor: separar as ~99 notificações (GitHub/ChatGPT/Instagram/LinkedIn/Samsung/Google/HPE/Gate/XING) dos 3 fios com gente (AMM, CajamarTec, Conceito) e dos 2 bounces; sem isso os 105 fios de última-externo poderiam ser lidos como threads abertas. Os 2 fios do Carlos foram reconhecidos como propriedade dele, não como reply do Kleber.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes no mesmo branch (o sync de 07:00X já estava em HEAD antes desta execução); a janela incremental herda a cobertura da triagem anterior; a contagem anterior não é diretamente comparável (ver reconciliação).
- `[GAP: a janela incremental herda a cobertura da triagem anterior; incluir assert de que a janela anterior termina antes do início da nova, senão um 0 é falso]` (observado 20261227T0705Z: 2h 05:03–07:03Z só é seguro porque a triagem de 06:00Z cobriu até 06:00Z).
- `[GAP: auto-ack de helpdesk ("Recebido ... protocolo Nº") é resposta a envio do próprio Kleber, não reply; classificar por corpo/protocolo e pelo envio anterior, não só por remetente externo]` (observado 20261227T0705Z: Conceito 04:44:26Z, 1 mensagem, cita o envio do Kleber 04:43Z, protocolo 40816).
- `[GAP: 0 candidatos só é confiável com dump não vazio e todas as threads classificadas; validar cada thread, não só o contador]` (observado 20261227T0705Z: 109/109 threads lidas, 105 classificadas por última mensagem).
- `[GAP: bounce final com `454 4.7.1 Relay access denied` e timeout `2.57.91.92` são falhas de entrega, não replies; classificar por código/diagnóstico e tratar como higiene]` (observado 20261227T0705Z: Astral Cloud e Aletech).
- `[GAP: Rohan com 2 envios 11s apartados e 1 linha de ledger]` — gap pré-existente; não duplicar nem reenviar.
- `[GAP: contagens de scans com janelas deslocadas não são compensação automática; registrar a aritmética e o denominador, e marcar a anterior como não comparável quando ela não reproduzir]` (observado 20261227T0705Z: 371 anterior vs 372 atual com aritmética de 388).

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito (`automation/reply_followup_loop_report_20261227T0705Z.md`).
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -2` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.