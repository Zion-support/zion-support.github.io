# Reply-followup loop — 20261227T0201Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T02:00:32.095196+00:00","run_id":"20261227-020032","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T02:01Z (26/12 23:01 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas):

- `hot_followup_reply_ledger` (11): `sent_found` (1), `already_replied_in_thread` (2), `bounce_thread_already_present` (2), `already_sent_ceo_reply` (3), `no_reply` (1, chave `decision`), `draft_ceo_reply` sem `status`/`body_snip` (1), `last_status: sent` sem `status` (1). Nenhuma linha tem status de resposta nem corpo de reply.
- `outreach_sent_history` (1): `send_blocked_analysis`.
- `ceo_outreach_ledger` (23): 2 linhas de erro (sem `status`/`body`), 21 com `status: sent`. Nenhuma linha inbound.

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:2h` executada 2026-12-27T02:00Z (início ≈ 00:00Z): **18 mensagens / 18 threads**, **1 página**, `nextPageToken` vazio, 0 erros. Sem truncamento de 400 nessa escala.
- Cada thread lida por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` e ordenada por `internalDate` (epoch ms → UTC), não pela ordem da listagem nem pelo header `Date` (este carrega o offset do remetente: as listagens mostram 21:04–22:58 para mensagens de 00:04–01:58Z).
- **9 mensagens novas depois da triagem de 01:07Z** (que cobria até 01:06Z): 01:17 Instagram, 01:18 Carlos (Script Tecnologia), 01:22 GitHub, 01:27 Carlos (BM Plásticos), 01:31 GitHub (run failed), 01:33 ChatGPT digest, 01:42 Carlos (ARSoft), 01:48 GitHub, 01:58 Carlos (ALSTE). Oito caem em fios já vistos; **1 é fio novo** (recap do Instagram, `1a2b5133e7ba1107`).
- União por `threadId` com a triagem de 01:07Z (48 fios / 53 mensagens até 01:06Z) = **49 fios**; nenhum fio de cliente com última mensagem externa não automatizado.

| Categoria | Threads | Observação |
|---|---|---|
| Carlos Alcatrão — prospecção (última é dele; Kleber não participa) | 9 | ex.: Koch Tech, ALSTE, BM Plásticos, ARSoft, ASL, Script Tecnologia |
| Notificações GitHub (`kilo-code-bot[bot]` / `github-actions[bot]` / `notifications@github.com`) | 7 | incl. 1 run failed |
| Digest `[Task Update]` ChatGPT (`noreply@tm.openai.com`) | 1 | 42 mensagens no fio, última 01:33:21Z |
| Recap Instagram (`posts-recaps@mail.instagram.com`) | 1 | fio novo, apenas notificação |
| **Total** | **18** | 0 externo de cliente |

- As 18 mensagens da listagem são 1 por fio; o total histórico dos fios é 59 (o digest concentra 42).
- **0 threads com última mensagem externa de cliente não automatizado.** Nenhum bounce novo, nenhuma consulta de proposta/estoque, nenhum pedido de reserva/despacho.
- Reconciliação com a triagem de 01:07Z: sem fio de backlog que mude de estado; AMM, FoxTI, Winfra, CajamarTec e Airbnb não aparecem com mensagem nova.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- SHAs/linhas dos ledgers **antes e depois idênticos** (sem append manual):
  - `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
  - `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches).
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`).
- **Roteamento para terceiros:** todos os 9 fios do Carlos são envios dele para contatos externos (CC commercial/sdm), sem Kleber — não são fio do Kleber. Instagram/ChatGPT/GitHub → automação/ignorado.

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 01:06Z–02:01Z.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/DSN → automação/ignorado.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do ciclo anterior (23/1/11); sem diff.
- Gmail: 18 mensagens / 18 threads / 1 página / token vazio / 0 erros; 18 fios classificados por remetente real e propriedade da thread (9 Carlos, 7 GitHub, 1 ChatGPT, 1 Instagram); 0 último-externo de cliente.
- `git status`: `lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 53555814ea4bd519a4b669c95e7cbbdfa07179d0` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == faf09aa802d14c538ffa3b5c5b833f761d8b1eec` (concorrente de homepage sanity em 02:00Z). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, janela de 2h completa com token vazio, classificação por remetente real e propriedade da thread (Kleber vs Carlos vs app/automação), `internalDate` em vez do header `Date` (que trazia o offset do remetente e deslocava todas as horas em -03).
- Melhor: conferir os dois fios do Carlos por `To`/`Cc` para provar que Kleber não participa — sem isso, 9 fios de prospecção poderiam ser confundidos com inbound de Kleber.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; a janela de 2h só fecha a triagem porque a triagem de 01:07Z cobriu até 01:06Z — sem essa pré-cobertura, seria necessário um scan de 24h.
- `[GAP: a janela incremental herda a cobertura da triagem anterior; incluir assert de que a janela anterior termina antes do início da nova, senão um 0 é falso]` (observado 20261227T0201Z: janela 2h começando em 00:00Z só é segura porque a triagem de 01:07Z cobriu 19:01Z–01:06Z).
- `[GAP: o header Date do gog carrega o offset do remetente e não pode ser ordenado/combinado com UTC; usar internalDate em qualquer reconciliação por janela]` (observado 20261227T0201Z: listagem mostra 21:04–22:58 para mensagens de 00:04–01:58Z).

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.