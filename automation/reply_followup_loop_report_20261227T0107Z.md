# Reply-followup loop — 20261227T0107Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T01:01:05.535062+00:00","run_id":"20261227-010105","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T01:07Z (26/12 22:07 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas):

- `hot_followup_reply_ledger` (11): `sent_found` (1), `already_replied_in_thread` (2), `bounce_thread_already_present` (2), `already_sent_ceo_reply` (3), `no_reply` (1, chave `decision`), `draft_ceo_reply` sem `status`/`body_snip` (1), `last_status: sent` sem `status` (1). Nenhuma linha tem status de resposta nem corpo de reply.
- `outreach_sent_history` (1): `send_blocked_analysis`.
- `ceo_outreach_ledger` (23): 2 linhas de erro (sem `status`/`body`), 21 com `status: sent`. Nenhuma linha inbound.

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:6h` executada 2026-12-27T01:01Z (início ≈ 19:01Z): **53 mensagens / 48 threads**, **1 página**, `nextPageToken` vazio, 0 erros. Sem truncamento de 400 nessa escala.
- Cada thread lida por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` (threadId, não message id) e ordenada por `internalDate` (epoch ms → UTC), não pela ordem da listagem.
- **Bug corrigido nesta rodada:** a primeira triagem ordenava pelo header `Date` e descartava mensagens sem esse header. Isso deixou o fio do Astral Cloud (`1a2a4487c397d192`) com última mensagem errada (23/12 19:02:23Z em vez de 26/12 21:06:41Z) e 47 em vez de 48 threads. Corrigido com `internalDate` e re-ran: 53 mensagens / 48 threads, sem mensagem descartada.
- Última mensagem do conjunto: **2026-12-27T00:59:23Z** (notificação GitHub).

| Categoria | Threads | Mensagens (total do fio) |
|---|---|---|
| Carlos Alcatrão — prospecção (última mensagem é dele) | 27 | 29 |
| Notificações GitHub (`kilo-code-bot[bot]` / `github-actions[bot]` / `notifications@github.com`) | 18 | 69 |
| Bounce DSN — Astral Cloud (`1a2a4487c397d192`) | 1 | 4 |
| Digest `[Task Update]` ChatGPT (`noreply@tm.openai.com`) | 1 | 41 |
| Promoção Samsung (`samsunglatam@br.email.samsung.com`) | 1 | 1 |
| **Total** | **48** | **144** |

- As 144 mensagens são o total histórico dos fios; a listagem da janela tem 53. As 41 do digest e as 69 das notificações GitHub são concentração em 2 fios (36 e 14 mensagens).
- **0 threads com última mensagem externa de cliente não automatizado.** As 3 únicas com última externa não-Carlos são: promoção Samsung (marketing, 1 msg), bounce DSN do Astral Cloud (higiene de lista) e digest automatizado do ChatGPT.
- **Reconciliação com a triagem de 20:04Z** (4 fios): união por threadId = 50. `1a2ada40a97642be` (Task Update) e `1a2b3df5d3755021` (Samsung) estão na janela; `1a2b34dbb481e888` (Winfra, última 18:41:31Z) e `1a2b27876ef2bfe7` (CajamarTec, última 19:01:26Z) ficam antes do início desta janela — não são novas e já estão no backlog, atribuídos ao Carlos/Commercial.
- CajamarTec re-verificado na triagem de 20:04Z: endereçado ao Carlos apenas, CC commercial/sdm, Kleber não participa — fio do Carlos, não do Kleber. Segue sem resposta nova.
- AMM, FoxTI, Winfra e Airbnb: 0 ocorrências de texto na janela; nenhum fio de backlog mudou de estado.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- SHAs/linhas dos ledgers **antes e depois idênticos** (sem append manual):
  - `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
  - `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches).
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`).
- **Roteamento para terceiros:** CajamarTec, AMM e FoxTI → Carlos/Commercial; Airbnb (Riviera, Ana Laura, Melina) → app/booking; GitHub/ChatGPT/DSN → automação/ignorado.

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 19:01Z–01:06Z.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/DSN → automação/ignorado.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do ciclo anterior (23/1/11); sem diff.
- Gmail: 53 mensagens / 48 threads / 1 página / token vazio / 0 erros; 48 fios classificados por remetente real e propriedade da thread; 0 último-externo de cliente não automatizado.
- `git status`: `lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 0777a7b70b4197d85f6bf40d96a3656d38047d73` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 0777a7b70b...` (concorrente de homepage sanity em 01:00Z). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, janela de 6h completa com token vazio, classificação por remetente real e propriedade da thread (Kleber vs Carlos vs app/automação), bounce classificado como DSN e não reply, CajamarTec verificado como fio do Carlos.
- Melhor: ordenar por `internalDate` em vez do header `Date` — isso pegou o DSN do Astral Cloud que a ordenação por header escondia e manteve a contagem em 48 threads.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; a janela de 6h só fecha a triagem porque a triagem de 20:04Z cobriu até 19:41Z e a de 00:00Z cobreu até 00:00Z — sem essa pré-cobertura, seria necessário um scan de 24h.
- `[GAP: a triagem precisa re-ran quando a ordenação anterior usava header Date; incluir assert de que o número de mensagens da thread é preservado, senão mensagens sem Date são silenciosamente descartadas]` (observado 2026-12-27T0103Z: Astral Cloud apareceu com 19:02:23Z em vez de 21:06:41Z e 47 em vez de 48 threads).

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.