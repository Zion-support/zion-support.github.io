# Reply-followup loop — 20261227T0000Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T00:00:36.716424+00:00","run_id":"20261227-000036","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída**/processado, e é cego ao Gmail. `0` não é prova de ausência de respostas. Por isso a varredura Gmail independente abaixo é obrigatória antes de fechar o ciclo.

## Varredura Gmail independente (somente leitura)

- Janela 3h (`newer_than:3h`) com paginação por `--page`: **30 mensagens / 28 threads**, 1 página, `nextPageToken` vazio, 0 erros.
- Janela 1h: 8 ids, todas subconjunto do 3h, token vazio. Janela 2h: 18 ids, subconjunto, token vazio.
- Cada thread lida por `threads get` usando o **threadId** (não o message id; 7 ids de mensagem retornavam 404 por isso) e ordenada pelo header `Date` em UTC (a listagem não é cronológica e o campo `date` carrega o offset do remetente).
- Última mensagem da janela: **2026-12-26T23:49:56Z** (Carlos, Linuxell).
- Classificação das 28 threads pela última mensagem externa:

| Categoria | Threads |
|---|---|
| Carlos outbound (prospecção; 1 msg em cada, exceto Sistel 3 msgs) | 16 |
| Automação GitHub (`kilo-code-bot[bot]` / `notifications@github.com`) | 10 |
| Atualização de tarefa ChatGPT (`[Task Update]`, 41 msgs) | 1 |
| Bounce/DSN (`Mail Delivery Subsystem`, 4 msgs) | 1 |
| **Inbound de cliente como última mensagem** | **0** |

- Nenhuma thread conhecida de backlog com mensagem nova: CajamarTec, AMM, FoxTI, Winfra e Airbnb não aparecem na janela (0 ocorrências de texto). O fio Sistel tem 3 msgs e a última é do Carlos; não é fio do Kleber a responder.
- Fio Winfra (último externo `commercial@ziontechgroup.com` 18:36:59Z, última mensagem do Carlos 18:41:31Z) segue fechado do lado do Kleber; não há mensagem nova.
- Note de borda: uma mensagem de 21:02:28Z saiu da janela de 3h na re-contagem (janela desliza); era thread de 1 msg do Carlos, sem inbound — não altera a classificação.

## Ação manual

- **0 envios.** Loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- SHAs/linhas dos ledgers **antes e depois idênticos** (sem append manual):
  - `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
  - `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches).

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 19:41Z–00:00Z.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/DSN → automação/ignorado.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticas aos do ciclo anterior (23/1/11); sem diff.
- `git status`: `lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Antes da entrega: `HEAD` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` ambos `5d2ff3573d0cf58961594607c559d04d73f36eea` (job concorrente de homepage sanity em 00:00Z). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: saída do loop correta e conservadora; varredura 3h completa com token vazio; correção do erro de usar message id como threadId (7×404) antes de concluir; classificação por remetente real e propriedade da thread (Kleber vs Carlos vs automação); bounce tratado como higiene, não reply; Carlos outbound fora da lista de ações.
- Gaps: loop sem caminho de Gmail (`0` não prova ausência); ledgers param em 2026-12-26T11:14:40Z (CEO), sem linha de reply nova; janela deslizante remove mensagens de borda na re-contagem; concorrência de commits no mesmo branch (homepage sanity e reply-followup).
- `[GAP: janela deslizante de 3h remove mensagens de borda na re-contagem — usar início de janela fixo ou reconciliar com marca d'água de 24h antes de citar contagens]`

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito (`automation/reply_followup_loop_report_20261227T0000Z.md`).
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote`, push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.