# Reply-followup loop — 20261227T0300Z

## Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`reports/reply-followup-loop-latest.json`):
  `{"ts":"2026-12-27T03:00:53.034856+00:00","run_id":"20261227-030053","mode":"reply_followup","reply_signals_found":0,"send_attempted":0,"send_succeeded":0,"send_failed":0,"selected":[],"errors":[]}`
- Branch: `deliver-homepage-sanity-20261114`
- Horário de referência: 2026-12-27T03:01Z (27/12 00:01 -03)

## Por que `reply_signals_found=0`

O loop lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`), todos de **saída/processado**, e é cego ao Gmail. `0` não é prova de ausência de respostas; a varredura independente abaixo é obrigatória antes de fechar o ciclo.

Linhas e por que não viram sinal (11 + 1 + 23 = 35 linhas, todas classificadas): `hot_followup_reply_ledger` (11) só com `sent_found`/`already_replied_in_thread`/`bounce_thread_already_present`/`already_sent_ceo_reply`/`no_reply`/`draft_ceo_reply` sem status/body; `outreach_sent_history` (1) `send_blocked_analysis`; `ceo_outreach_ledger` (23) 21 `status: sent` + 2 sem `status`/`body`. Nenhuma linha inbound, nenhuma com corpo de reply.

- SHAs/linhas **antes** (idênticos aos do ciclo de 02:01Z): `ceo_outreach_ledger` 23 linhas / `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_sent_history` 1 / `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `hot_followup_reply_ledger` 11 / `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.

## Varredura Gmail independente (somente leitura)

- Janela `newer_than:2h` executada 2026-12-27T03:01Z (início ≈ 01:01Z): **21 mensagens / 21 threads**, **1 página**, `nextPageToken` vazio, 0 erros. Sem truncamento de 400 nessa escala.
- Cobertura: a triagem de 01:07Z cobriu até 01:06Z; esta janela de 2h re-cobre 01:00–03:00Z (overlap de 5 min) e fecha o intervalo entre o relatório de 02:01Z e este ciclo.
- Cada thread lida por `gog gmail threads get -j -a kleber@ziontechgroup.com <threadId>` e ordenada por `internalDate` (epoch ms → UTC), não pela listagem nem pelo header `Date` (este carrega o offset do remetente).
- As 9 mensagens novas após a triagem de 01:07Z estão presentes e classificadas igualmente: 01:17 notificação social, 01:18 Carlos/Script, 01:22 GitHub, 01:27 Carlos/BM, 01:31 GitHub, 01:33 ChatGPT, 01:42 Carlos/ARSoft, 01:48 GitHub, 01:58 Carlos/ALSTE.
- **11 mensagens novas entre 02:00Z e 03:00Z**: 5 do Carlos (ROMAC 02:05, PRIME 02:14, BlueTech 02:30, Cavema 02:38, Lara & M 02:46) e 6 de automação (02:21 GitHub, 02:26 GitHub, 02:49 GitHub, 02:58 run failed, 02:58 GitHub, 02:46 Wincher).
- 10 fios do Carlos são envios dele para contatos externos, sem Kleber em To/Cc — não são fio do Kleber.

| Categoria | Threads | Observação |
|---|---|---|
| Carlos Alcatrão — prospecção (última é dele; Kleber não participa) | 10 | ex.: ASL, Script, BM, ARSoft, ALSTE, ROMAC, PRIME, BlueTech, Cavema, Lara & M |
| GitHub notification (`kilo-code-bot[bot]`, Kleber em Cc) | 6 | fios `zion-app-network`, `rto-rpo-planner`, `zion-ai-vendor-risk`, `zion-ai-threat-modeler` |
| GitHub Actions `Run failed` | 2 | incl. 1Password Sync (37 msgs no fio) e Start Here browser QA |
| Wincher marketing (`no-reply@wincher.com`) | 1 | ranking diário |
| Digest `[Task Update]` ChatGPT (`noreply@tm.openai.com`) | 1 | 42 mensagens no fio, última 01:33:21Z |
| Notificação social (`vinicius_zuniga`) | 1 | 01:17:46Z, apenas notificação |
| **Total** | **21** | 0 último-externo de cliente não automatizado |

- **0 threads candidatas**: nenhuma última mensagem externa não automatizada endereçada ao Kleber em To/Cc. Nenhum bounce novo, consulta de proposta/estoque ou pedido de reserva/despacho.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); sem append nos ledgers de CEO.
- SHAs/linhas dos ledgers **antes e depois idênticos** (sem append manual):
  - `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`
  - `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `grep -c followup_sent` nos três → `0` (por design; `grep` retorna 1 quando não há matches).
- **Gap de ledger (pré-existente, não duplicado):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`).

## Backlog

- **Novo backlog de e-mail: nenhum.** Nenhum cliente respondeu no intervalo 01:06Z–03:00Z.
- Itens conhecidos inalterados, com roteamento mantido:
  - **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV V7000, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
  - **App/booking (não é e-mail, este loop não fecha):** Ana Laura (27 fev–1 mar 2027) com resposta devida até ~23:30Z 26/12 — prazo já vencido e pendente no app/booking; Melina (comentário 18–20 dez); reserva 16–20 jan 2027 com entrada após 16h no 15/01.
  - **Roteamento para terceiros:** CajamarTec/AMM/FoxTI → Carlos/Commercial; Airbnb → app/booking; GitHub/ChatGPT/Instagram/LinkedIn/Wincher → automação/ignorado.

## Verificação

- Loop JSON conforme acima, exit 0, `errors=[]`.
- Ledgers: linhas/SHAs idênticos aos do ciclo anterior (23/1/11); sem diff.
- Gmail: 21 mensagens / 21 threads / 1 página / token vazio / 0 erros; 0 candidatos; 9 da triagem de 01:07Z + 11 novas entre 02:00Z–03:00Z reconciliam com as 21.
- `git status`: `lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `.gmail_*`, probes, `__pycache__` e scripts de scan não rastreados pré-existentes, não adicionados; este relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 4ce70409b63376aeeaca371f66363ac837fa28e7` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == acbb03f0707447a37b74adf3bbcaf90b2cf3703d` (concorrente de homepage sanity em 03:00Z; remoto é ancestral de HEAD). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, janela de 2h completa com token vazio, classificação por remetente real e propriedade da thread (Kleber em To/Cc), `internalDate` em vez do header `Date`.
- Melhor: conferir as 6 notificações `kilo-code-bot` em que Kleber está só em Cc — sem isso poderiam ser confundidas com inbound de Kleber.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; a janela de 2h só fecha a triagem porque a triagem de 01:07Z cobriu até 01:06Z — sem essa pré-cobertura, seria necessário um scan de 24h.
- `[GAP: a janela incremental herda a cobertura da triagem anterior; incluir assert de que a janela anterior termina antes do início da nova, senão um 0 é falso]` (observado 20261227T0300Z: janela 2h começando em 01:01Z só é segura porque a triagem de 01:07Z cobriu 19:01Z–01:06Z).
- `[GAP: o header Date do gog carrega o offset do remetente e não pode ser ordenado/combinado com UTC; usar internalDate em qualquer reconciliação por janela]` (observado 20261227T0300Z: listagens mostram horas deslocadas em relação a UTC).
- `[GAP: o filtro de automáticos deve usar remetente/assunto, não domínio]` (observado 20261227T0300Z: 6 notificações `kilo-code-bot` com Kleber em Cc são automação, não inbound; incluir domínio real faria falsos negativos).

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.