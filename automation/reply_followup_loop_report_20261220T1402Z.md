# reply_followup_loop.py — 2026-12-20T1402Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-20T14:02:29.467167+00:00`, `run_id 20261220-140229`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de enviados):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três (total 0). Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas) — o status contém `replied`, não a substring literal `reply`, e o regex `\b(replied|reply|re)\b` não casa com `_` nos extremos; ficaria mascarado no `sent_map` de qualquer forma (as próprias linhas têm `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — a linha não tem `status`, e o body está vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1301Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-20T14:02:29.467167+00:00`, conteúdo 3/0/0/0, sha256 `9957c24f73baed0b9d6706fc4eb8b46c8b36315e6d95984962674e25f976c189`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Gmail — scan read-only OK (quota resetada)

`gog gmail ls "newer_than:2h" -j --max=200` → **exit 0**, 37 threads, janela **12:06Z–14:01Z** (09:06–11:01 local -03), `nextPageToken=false`. Último scan válido anterior: 12:01Z (925 threads, sem reply humana após 09:02Z). Esta execução cobre a janela que o run de 1301Z não conseguiu verificar.

Classificação dos 37:

- GitHub notifications/bots (github, kilo-code-bot, bolt-new, github-actions) = ruído.
- SENT = envios do Kleber (inclui vários leads com fichas/cotações).
- Humanos não-bot: **1** — `vendas@mepesoldas.com.br` / "Vendas Mepe Engenharia, Soldas e Montagem", `CONTATO SETOR COMERCIAL Re: MEPE | Da inspeção inicial ao relatório de entrega`, thread `1a2938872ec7fa5e`, internalDate `2026-12-20T12:58:42Z`, `UNREAD`.
  - O body da mensagem é vazio (`<div dir="ltr"><p><br></p></div>`); não há conteúdo de resposta. Fica como contato/pendência para leitura humana, não como reply acionável pelo loop.
- Demais INBOX não-bot: `no-reply@appmykids.com.br` (newsletter), LinkedIn Job Alerts, Amazon Prime (promo), ChatGPT task update = ruído/assinatura.

O loop **não lê Gmail**; a conclusão de 0 envios vem dos ledgers. O scan é independente e read-only. Não houve novo reply acionável de lead rastreado na janela; o único humano não-bot tem body vazio.

## Entrega

- Relatório local: este arquivo.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit de relatório: `fbaa23c0a4ed1611840a7945e6702832a4c8fcab` (run 20261220T1402Z).
- Push: `7416cce785` → `fbaa23c0a4ed1611840a7945e6702832a4c8fcab` (fast-forward; inclui commits concorrentes, se houver).
- Verificação four-way após push do run: local == origin == ls-remote == GitHub API = `fbaa23c0a4ed1611840a7945e6702832a4c8fcab`, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; shas/linhas dos três ledgers idênticos ao run anterior; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; corrigir gate/dedupe como mudança revisada com dry-run; Gmail desta vez leu a janela cheia, mas a recomendação de fix permanece.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_replied_in_thread`] → [Não confiar em `reply` como substring: `replied` não contém `reply`; o regex `\b` também falha em `_` — tratar estado explícito/parse de thread, não substring.]
- [Gmail 403 rateLimitExceeded] → [Não retentar; registrar scan indisponível com timestamp e apoiar a conclusão no ledger; manter o último scan válido explícito. Neste run a quota liberou e o scan read-only rodou.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~205 untracked]
- [GAP: thread MEPE com body vazio e `UNREAD` — pendência de leitura humana, sem resposta enviada]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]