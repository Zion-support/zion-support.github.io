# Reply-followup loop — 20261227T0400Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T04:00:57.371674+00:00","run_id":"20261227-040057","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T04:01Z (27/12 01:01 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas):

- `hot_followup_reply_ledger` (11): `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, sem `status` 3. Nenhuma linha inbound, nenhum status `replied`/`inbound_reply`, nenhum corpo de reply. Fios antigos do fio `//A21072705//Need AMC price - Moscow` e do NORMA já respondidos/bounce.
- `outreach_sent_history` (1): `send_blocked_analysis` de 2026-07-15T14:48:34Z (bloqueio de análise, não reply).
- `ceo_outreach_ledger` (23): 21 `status: sent` + 2 sem `status`/`body` (`leads@servi.com`, `anjali@quantomtech.com`). Nenhuma linha inbound.

SHAs/linhas **antes** (idênticos aos do ciclo de 03:00Z): `ceo_outreach_ledger` 23 linhas / `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_sent_history` 1 / `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `hot_followup_reply_ledger` 11 / `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:1h` executada 2026-12-27T04:03Z: **25 mensagens / 25 threads**, 1 página, `nextPageToken` vazio, 0 erros.
- Janela `newer_than:2h` executada 2026-12-27T04:03Z: **36 mensagens / 36 threads**, 1 página, `nextPageToken` vazio, 0 erros. Sem truncamento de 400 nessa escala.
- Cobertura: a triagem de 01:07Z cobriu até 01:06Z; a janela de 2h re-cobre 02:00–04:00Z e fecha o intervalo entre o relatório de 03:00Z e este ciclo. A cadeia sem buraco vai de 19:01Z (26/12) até 04:00Z (27/12).
- Cada thread lida por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` e ordenada por `internalDate`/header `Date` em UTC; a listagem não foi usada para decidir "última mensagem".
- Dump completo das 36 threads (`.gmail_dump_20261227T0400Z.json` em scratch) para validar o 0; nenhuma thread ficou fora da classificação.

| Categoria | Threads | Observação |
|---|---|---|
| Carlos Alcatrão — prospecção (última é dele; Kleber não participa) | 12 | ROMAC, PRIME, BlueTech, Cavema, Lara & M, Computere, 2D Tecnologia, Scopum, WTi, CPD, NETSYS, Casa do Computador |
| Kleber — envios de descoberta (última é dele; fio fechado, sem resposta pendente) | 14 | Costão Têxtil, Fina Estampa, Batistella, STI Máquinas, Gateweb, Maffe, Viva Engenharia, Engentix, Nuvem Datacom, SULTS, Itamil, Brandão, Fasitec, Hauss |
| GitHub notifications (`kilo-code-bot[bot]`, Kleber em Cc) | 9 | incl. 2 `Run failed` (1Password Sync com 37 msgs; Autonomous Custom ESLint Rules) e 1 release |
| Wincher marketing (`no-reply@wincher.com`) | 1 | ranking diário |
| **Total** | **36** | 0 último-externo de cliente não automatizado endereçado ao Kleber em To/Cc |

- **0 threads candidatas**: nenhuma última mensagem externa não automatizada endereçada ao Kleber em To/Cc. Nenhum bounce novo, consulta de proposta/estoque ou pedido de reserva/despacho.
- A janela de 1h é subconjunto da de 2h (25 = 7 Carlos + 14 Kleber + 4 GitHub; sem Wincher, que caiu às 02:46Z).

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- SHAs/linhas dos ledgers **antes e depois idênticos** (sem append manual):
  - `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
  - `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches). Envio manual seria `status: sent`, não `followup_sent`.
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`).

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 01:06Z–04:00Z.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/Instagram/LinkedIn/Wincher → automação/ignorado.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do ciclo anterior (23/1/11); sem diff.
- Gmail: 25 mensagens/25 threads (1h) e 36/36 (2h), 1 página, token vazio, 0 erros; 36 threads classificadas; 0 candidatos; dump completo conferido.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, probes, `__pycache__` e scripts de scan não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 986c8a2b4f313bb44030edd85f83c1ebcf1676bd` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 986c8a2b4f313bb44030edd85f83c1ebcf1676bd` (concorrente de homepage sanity em 04:00Z; remoto é ancestral de HEAD). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, janelas de 1h e 2h completas com token vazio, classificação por remetente real e propriedade da thread (Kleber em To/Cc), `internalDate`/UTC em vez de offset de remetente, e dump das 36 threads para validar o 0.
- Melhor: separar 12 envios do Carlos (não são fio do Kleber) de 14 envios novos do Kleber (descoberta, não reply) — sem isso os 26 fios "self" poderiam ser lidos como threads abertas.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; a janela incremental herda a cobertura da triagem anterior.
- `[GAP: a janela incremental herda a cobertura da triagem anterior; incluir assert de que a janela anterior termina antes do início da nova, senão um 0 é falso]` (observado 20261227T0400Z: janela de 2h começando em 02:00Z só é segura porque a triagem de 01:07Z cobriu 19:01Z–01:06Z e o scan de 03:00Z cobriu até 03:00Z).
- `[GAP: o header Date do gog carrega o offset do remetente e não pode ser ordenado/combinado com UTC; usar internalDate em qualquer reconciliação por janela]` (observado 20261227T0400Z: listagens mostram horas deslocadas em relação a UTC).
- `[GAP: o filtro de automáticos deve usar remetente/assunto, não domínio]` (observado 20261227T0400Z: notificações `kilo-code-bot` com Kleber em Cc são automação, não inbound).
- `[GAP: 0 candidatos só é confiável com dump não vazio; validar a classificação de todas as threads da janela, não só o contador]` (observado 20261227T0400Z: 36 threads, 0 candidatos, todas classificadas).

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.
