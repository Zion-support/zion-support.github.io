# Reply-followup loop — 20261227T0500Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T05:00:43.146924+00:00","run_id":"20261227-050043","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T05:01Z (27/12 02:01 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas): `hot_followup_reply_ledger` (11) só com `sent_found`/`already_replied_in_thread`/`bounce_thread_already_present`/`already_sent_ceo_reply`/`no_reply`/`draft_ceo_reply` sem status/body; `outreach_sent_history` (1) `send_blocked_analysis`; `ceo_outreach_ledger` (23) 21 `status: sent` + 2 sem `status`/`body`. Nenhuma linha inbound, nenhuma com corpo de reply.

SHAs/linhas **antes e depois idênticos** (sem append manual):
- `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:2h` executada 2026-12-27T05:02Z: **44 mensagens / 44 threads**, 1 página, `nextPageToken` vazio, 0 erros. Sem truncamento de 400 nessa escala.
- Janela `newer_than:1h` executada 2026-12-27T05:02Z: **19 mensagens / 19 threads**, 1 página, `nextPageToken` vazio, 0 erros. Subconjunto estrito das 44 (25 threads só na janela de 2h).
- Cobertura: a triagem de 04:00Z cobriu até 04:00Z; esta janela de 2h re-cobre 03:00–05:00Z e fecha 04:00Z→05:00Z. A cadeia sem buraco vai de 19:01Z (26/12) até 05:00Z (27/12).
- Cada thread lida por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` e ordenada por `internalDate`/UTC, não pela listagem nem pelo header `Date` (este carrega o offset do remetente). Dump completo das 44 threads em scratch para validar o 0.
- **Categorias:**

| Categoria | Threads | Observação |
|---|---|---|
| Kleber — envios de descoberta (última é dele; fio fechado, sem resposta pendente) | 21 | sem último-externo de cliente |
| Carlos Alcatrão — prospecção (última é dele; Kleber não participa) | 14 | sem Kleber em To/Cc |
| GitHub automação (`notifications@github.com`, `kilo-code-bot[bot]`, `github-actions[bot]`) | 8 | release, comentários de code review, run failed |
| Conceito Tecnologia — auto-ack de protocolo Nº 40816 | 1 | resposta ao envio do Kleber 04:43Z; 1 mensagem, sem `In-Reply-To` próprio |
| **Total** | **44** | 0 último-externo de cliente não automatizado |

- **0 threads candidatas**: nenhuma última mensagem externa não automatizada de cliente. O único externo fora da GitHub é o auto-ack do Conceito (recebimento de pedido do próprio Kleber, sem pendência comercial/telefônica; o próximo contato é da equipe deles). Sem bounce novo, sem consulta de proposta/estoque, sem pedido de reserva/despacho.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches). Envio manual seria `status: sent`, não `followup_sent`.
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`).

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 04:00Z–05:00Z.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Conceito Tecnologia:** auto-ack do protocolo 40816 recebido 04:44Z; aguardar contato da equipe, sem ação de Kleber.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/Instagram/LinkedIn/Wincher → automação/ignorado.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do ciclo anterior (23/1/11); sem diff.
- Gmail: 44 mensagens/44 threads (2h) e 19/19 (1h), 1 página, token vazio, 0 erros; 1h ⊆ 2h; 44 threads classificadas; 0 candidatos; dump completo conferido.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, probes, `__pycache__` e scripts de scan não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 4e18fab4198b88bc23a8e01040d5a1b764c0663a` (concorrente de homepage sanity em 05:00Z) e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 4e18fab4198b88bc23a8e01040d5a1b764c0663a`. Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, janelas de 2h e 1h completas com token vazio, 1h subconjunto das 2h, classificação por remetente real e propriedade da thread (Kleber em To/Cc), `internalDate`/UTC em vez de offset de remetente, e dump das 44 threads para validar o 0.
- Melhor: separar 21 envios do Kleber e 14 do Carlos (fios de prospecção) de 8 notificações GitHub e 1 auto-ack — sem isso os 35 fios "self" poderiam ser lidos como threads abertas; o único externo real foi reconhecido como auto-ack, não reply.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch (dois jobs em 05:00Z); a janela incremental herda a cobertura da triagem anterior.
- `[GAP: a janela incremental herda a cobertura da triagem anterior; incluir assert de que a janela anterior termina antes do início da nova, senão um 0 é falso]` (observado 20261227T0500Z: janela de 2h 03:00–05:00Z só é segura porque a triagem de 04:00Z cobriu até 04:00Z).
- `[GAP: auto-ack de helpdesk ("Recebido ... protocolo Nº") é resposta a envio do próprio Kleber, não reply; classificar por corpo/protocolo e pelo envio anterior, não só por remetente externo]` (observado 20261227T0500Z: Conceito 04:44:26Z, 1 mensagem, cita o envio do Kleber 04:43Z).
- `[GAP: 0 candidatos só é confiável com dump não vazio e todas as threads classificadas; validar cada thread, não só o contador]` (observado 20261227T0500Z: 44/44 classificadas, 1 externo fora do GitHub identificado como auto-ack).

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.