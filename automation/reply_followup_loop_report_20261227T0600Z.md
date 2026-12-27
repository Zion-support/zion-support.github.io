# Reply-followup loop — 20261227T0600Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T06:00:35.062095+00:00","run_id":"20261227-060035","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T06:00Z (27/12 03:00 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas): `hot_followup_reply_ledger` (11) só com `sent_found`/`already_replied_in_thread`/`bounce_thread_already_present`/`already_sent_ceo_reply`/`no_reply`/`draft_ceo_reply` sem status/body; `outreach_sent_history` (1) `send_blocked_analysis`; `ceo_outreach_ledger` (23) 21 `status: sent` + 2 sem `status`/`body`. Nenhuma linha inbound, nenhuma com corpo de reply.

SHAs/linhas **antes e depois idênticos** (sem append manual):
- `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:24h` executada 2026-12-27T06:00Z: **371 mensagens / 313 threads**, 1 página, `nextPageToken` vazio, 0 erros. Sem truncamento de 400 nessa escala.
- Janela `newer_than:2h` executada 2026-12-27T06:05Z: **29 mensagens / 29 threads**, 1 página, `nextPageToken` vazio, 0 erros.
- Janela `newer_than:1h` executada 2026-12-27T06:05Z: **10 mensagens / 10 threads**, 1 página, `nextPageToken` vazio, 0 erros. Subconjunto estrito das 29 (10 threads só na janela de 2h).
- Cobertura: a triagem de 05:00Z cobriu até 05:00Z; as janelas de 2h e 1h re-cobrem 04:00–06:00Z e 05:00–06:00Z. A cadeia sem buraco vai de 19:01Z (26/12) até 06:00Z (27/12); o scan de 24h cobre 06:00Z (26/12)→06:00Z (27/12) e fecha a parte inicial da cadeia.
- Todas as threads da janela de 2h foram lidas por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` e ordenadas por `internalDate`/UTC, não pela listagem nem pelo header `Date` (este carrega o offset do remetente). Dump completo das 29 threads em scratch para validar o 0. As 10 threads de cliente do scan de 24h e as 2 de bounce também foram lidas por corpo.
- Categorias do scan de 24h (313 threads): `zion_only` 209, `github` 81, `other_auto` 11, `customer_external` 10, `bounce` 2 = 313.

### Threads de cliente (10) — classificação por último mensagem

| Thread | Contraparte | Última mensagem | Classificação |
|---|---|---|---|
| `1a2b0a98e0a7d7ea` | Rohan Krishna (recrutamento) | Kleber, 10:02Z (dois envios 11s apartados) | Respondido/fechado pelo Kleber; gap de ledger (2 envios, 1 linha) |
| `1a2aee384827db38` | Jan Nielsen (AMETA) | Kleber, 11:07Z | Respondido/fechado pelo Kleber |
| `1a2a6a6c36d29f9e` | FoxTI (Brocade G610) | Carlos, 11:33Z | Propriedade do Carlos; última é envio, sem pendência de Kleber |
| `1a2ae004865ad391` | Armando/AMM (Storwize V7000) | Armando, 12:33Z — ack ao envio do Carlos | Propriedade do Carlos; ack externo, sem pergunta |
| `1a2ae7a57f5117ea` | FoxTI (disco FRU 00L4568) | Carlos, 13:33Z | Propriedade do Carlos; última é envio |
| `1a2b27876ef2bfe7` | CajamarTec | CajamarTec, 19:01Z — concordância com o envio do Carlos | Propriedade do Carlos; ack de fechamento externo |
| `1a2b5d076639c953` | Conceito Tecnologia | Atendimento, 04:44Z — auto-ack do protocolo 40816 | Auto-ack do envio do Kleber 04:43Z; 1 mensagem, sem `In-Reply-To`; backlog, sem ação |
| `1a2b15be66543877` | XING → Ana Martinez | XING, 07:58Z — sugestão de contatos | Notificação/recrutamento, não é do Kleber (To: Ana) |
| `1a2b2e91a5a8e899` | Samsung | Samsung, 15:12Z — marketing | Marketing, sem ação |
| `1a2b3df5d3755021` | Samsung | Samsung, 19:41Z — marketing | Marketing, sem ação |

Além dessas, `1a2a87ddd9b9d865` (Airbnb, 6 mensagens promocionais) caiu em `other_auto` e não é cliente.

### Bounces (2) — higiene de lista, não reply

- `1a2a4487c397d192` — Astral Cloud: Kleber enviou 23/12 19:02:23Z a `contato@astralcloud.com.br`; falha final 26/12 21:06:41Z, `454 4.7.1 ... Relay access denied`, servidor remoto mal configurado. Classificação: misconfigurado/inválido; higiene/retry posterior, nunca reply. O último mensagem do fio é o bounce, não o envio de 23/12.
- `1a2a163598da9514` — Aletech: Kleber enviou 23/12 05:32:52Z a `contato@aletech.org`; falha final 26/12 08:38:58Z, timeout `2.57.91.92`. Classificação: temporário/bloqueado; higiene/retry posterior, nunca reply.

### Janela de 2h/1h — categorias

- 2h (29 threads): 21 envios de descoberta do Kleber/Carlos (última é o envio; fio fechado), 7 notificações GitHub (6 `kilo-code-bot` + 1 run failed), 1 auto-ack do Conceito. **0 último-externo de cliente não automatizado.**
- 1h (10 threads): 7 envios do Carlos + 3 notificações GitHub. Subconjunto estrito das 29; 0 externo.
- Nenhum bounce novo, consulta de proposta/estoque ou pedido de reserva/despacho nessas janelas.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches). Envio manual seria `status: sent`, não `followup_sent`.
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Não houve novo envio neste ciclo.
- 21 envios de descoberta na janela de 2h são envios de prospecção (última mensagem é o envio), não envios do loop; não geram ledger de reply.

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 05:00Z–06:00Z nem no scan de 24h com último-externo de cliente não automatizado endereçado ao Kleber em To/Cc.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Conceito Tecnologia:** auto-ack do protocolo 40816 recebido 04:44Z; aguardar contato da equipe, sem ação de Kleber.
  - **Higiene:** Astral Cloud (misconfigurado) e Aletech (temporário) — retry posterior/list hygiene, não reply.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/Instagram/LinkedIn/Wincher → automação/ignorado; XING → Ana, não Kleber.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do ciclo anterior (23/1/11); sem diff.
- Gmail: 371/313 (24h), 29/29 (2h), 10/10 (1h), 1 página, token vazio, 0 erros; 1h ⊆ 2h (sem ids fora); 10 threads de cliente + 2 bounces lidas por corpo; 29/29 da janela de 2h dumpadas e classificadas.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, probes, `__pycache__` e scripts de scan não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 86b8e7d85ee57db76c0dbf022e353210d6fdda83` (concorrente de tracker sync em 06:01Z) e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 86b8e7d85ee57db76c0dbf022e353210d6fdda83`. Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, janelas de 2h e 1h completas com token vazio, 1h subconjunto das 2h, classificação por remetente real e propriedade da thread (Kleber em To/Cc), `internalDate`/UTC em vez de offset de remetente, e dump das 29 threads da janela de 2h + 12 threads de cliente/bounce para validar o 0.
- Melhor: separar 21 envios de descoberta e 7 notificações GitHub do auto-ack do Conceito; sem isso os 29 fios da janela de 2h poderiam ser lidos como threads abertas. O único externo fora do GitHub foi reconhecido como auto-ack, não reply.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes no mesmo branch (o tracker sync de 06:01X já estava em HEAD antes desta execução); a janela incremental herda a cobertura da triagem anterior.
- `[GAP: a janela incremental herda a cobertura da triagem anterior; incluir assert de que a janela anterior termina antes do início da nova, senão um 0 é falso]` (observado 20261227T0600Z: 2h 04:00–06:00Z só é seguro porque a triagem de 05:00Z cobriu até 05:00Z).
- `[GAP: auto-ack de helpdesk ("Recebido ... protocolo Nº") é resposta a envio do próprio Kleber, não reply; classificar por corpo/protocolo e pelo envio anterior, não só por remetente externo]` (observado 20261227T0600Z: Conceito 04:44:26Z, 1 mensagem, cita o envio do Kleber 04:43Z, protocolo 40816).
- `[GAP: 0 candidatos só é confiável com dump não vazio e todas as threads classificadas; validar cada thread, não só o contador]` (observado 20261227T0600Z: 29/29 da janela de 2h e 10/10 de cliente + 2 bounces dumpados).
- `[GAP: bounce final com `454 4.7.1 Relay access denied` e timeout `2.57.91.92` são falhas de entrega, não replies; classificar por código/diagnóstico e tratar como higiene]` (observado 20261227T0600Z: Astral Cloud e Aletech).
- `[GAP: Rohan com 2 envios 11s apartados e 1 linha de ledger]` — gap pré-existente; não duplicar nem reenviar.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -2` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.
