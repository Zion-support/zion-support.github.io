# reply_followup_loop.py — 2026-12-21T0201Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-21T02:01:51.617347+00:00`, `run_id 20261221-020151`, sha256 `b4a08edba248ef290caceb2bd8a6054e9318636f85b8144c2d44b792a3aa283f`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas; mtime 2026-09-20T09:50:13Z). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0**.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — o status contém `reply`, mas a linha é mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:24h" --all -j --max=200` → exit 0, **347 threads**, janela **02:01Z–06:00Z** (23:01–03:00 local -03), `nextPageToken` vazio.

Classificação:
- SENT/own/bot/internal/draft/alerta/marketing = 347 menos 240 de remetentes externos; dos 240 externos, a maioria é GitHub/kilo-code/bolt-new/Atlassian/Instagram/TikTok/TinyFish/falhas de CI/sem náusea — **0 respostas humanas de lead rastreado nas últimas 24h**.
- Novo: `contato@newtonteste.com.br` — "CALIBRAÇÃO DE MANOMETROS" (19/12 18:10 -03), pergunta de lead. Kleber **já respondeu** no mesmo fio em 20/12 17:37Z. Não é sinal de follow-up.
- **1 resposta humana real pendente, fora dos ledgers e fora da janela de 24h**: `Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>` / "should I drop this" — 18/12 22:42 local, 1 mensagem, **UNREAD**, thread `1a28bf744e9de9b9`. Handoff humano/CRM, **não enviado automaticamente** (o loop não lê Gmail).
- 7d não executado neste ciclo; cobertura limitada a 24h (quota 403 do scan longo já registrada antes).

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T02:01:51.617347+00:00`, conteúdo 3/0/0/0, sha256 `b4a08edba248ef290caceb2bd8a6054e9318636f85b8144c2d44b792a3aa283f`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo (`automation/reports/reply_followup_loop_report_20261221T0201Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base do commit: `075404c739` (`tracker sync: report 2026-12-21T0201Z`, commit concorrente do job de homepage-sanity, já em `origin`). Não reescrito/force-pushado.
- Commit de relatório: 50d805314e9031343fe89d86f47bc681629d2ff6 (`chore(reply-followup): run report 20261221T0201Z — 3 sinais, 0 envios (no-op)`).
- Push: 50d805314e9031343fe89d86f47bc681629d2ff6 → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push: local == origin == ls-remote == GitHub API = 50d805314e9031343fe89d86f47bc681629d2ff6, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito; Gmail 24h com 347 threads classificadas (240 externos, 0 respostas reais de lead; Newtonteste já respondida; Cheyanne confirmada como única pendente real, fora da janela).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e a substring `reply` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail 24h; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_sent_ceo_reply`] → [A substring `reply` casa dentro de `..._reply`; tratar estado explícito/parse de thread, não substring. O `sent_map` auto-referente mascara o envio, mas infla o contador.]
- [Gmail 24h com 347 threads] → [Contar por categoria real (SENT/GITHUB/DRAFT/INTERNAL/ALERTA/externo), não por volume bruto; 240 externos não equivalem a 240 leads; pergunta de lead já respondida não é reply pendente; thread com resposta própria não é inbound.]
- [Cheyanne Boyce fora dos ledgers] → [Resposta humana real sem ledger é gap conhecido: handoff humano/CRM, não auto-envio; manter como item aberto e não citar como envio do loop.]
- [Gmail 403 rateLimitExceeded] → [Não retryar por regra 429/404; registrar como limitação de scan e manter o scan de janela menor como evidência.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce awaiting Kleber, not logged; thread still UNREAD since 18/12]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~218 dirty/untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]
- [GAP: scan 7d não executado — cobertura limitada a 24h]