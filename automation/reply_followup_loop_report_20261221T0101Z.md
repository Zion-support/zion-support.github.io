# reply_followup_loop.py — 2026-12-21T0101Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-21T01:01:58.611540+00:00`, `run_id 20261221-010158`.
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

`gog gmail ls "newer_than:24h" --all -j --max=200` → exit 0, **340 threads**, janela **01:01Z–01:05Z** (22:01–22:05 local -03), `nextPageToken` vazio.

Classificação:
- SENT/own/bot/internal/draft/alerta = 322; **externos na caixa de entrada = 18** (todos não-bot, não SENT).
- Dos 18, **0 são respostas humanas de lead rastreado**:
  - `vendas@mepesoldas.com.br` — "CONTATO SETOR COMERCIAL Re: MEPE | ...": corpo **vazio**, sem `In-Reply-To`/`References`; é formulário de contato, não resposta ao e-mail enviado.
  - `contato@newtonteste.com.br` — a thread (n=2) contém a **resposta própria do Kleber** enviada em 17:37Z; não é inbound pendente.
  - Metainox (ausência), Lider Balanceamentos (férias), Homer (promoção), Equitec (informativo), Amazon Prime, TinyFish, Instagram, GitHub/CI, delivery failure, etc. = tudo ruído/marketing/operacional.
- **1 resposta humana real pendente, fora dos ledgers e fora da janela de 24h**: `Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>` / "should I drop this" — 18/12 22:42 local, 1 mensagem, **UNREAD**, thread `1a28bf744e9de9b9`. Handoff humano/CRM, **não enviado automaticamente** (o loop não lê Gmail).

Nota: o scan de 7d (`in:inbox newer_than:7d`) falhou com **403 rateLimitExceeded** (quota do Gmail API); sem retry por regra 429/404. O scan de 24h, que é o que interessa para este ciclo, foi bem-sucedido.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 idêntico ao pré-run.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, idêntico ao pré-run.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, idêntico ao pré-run.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T01:01:58.611540+00:00`, conteúdo 3/0/0/0, sha256 `b08f872d302e5ebd0ba1078509d9e2a8088b29ed42c55e90539b9578111015c1`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base do commit: `124d82adee` (`chore(homepage-sanity): tracker sync 20261221T0100Z`), commit concorrente do job de homepage-sanity, já em `origin`. Não reescrito/force-pushado.
- Commit de relatório: `f1dc453b2839d41cc2ef7b81172909eb16608324` (`chore(reply-followup): run report 20261221T0101Z — 3 sinais, 0 envios (no-op)`).
- Push: `f1dc453b2839d41cc2ef7b81172909eb16608324` → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push: local == origin == ls-remote == GitHub API = `f1dc453b2839d41cc2ef7b81172909eb16608324`, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito; Gmail 24h com 340 threads classificadas (18 externos, 0 respostas reais); Cheyanne confirmada como única pendente real.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e a substring `reply` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_sent_ceo_reply`] → [A substring `reply` casa dentro de `..._reply`; tratar estado explícito/parse de thread, não substring. O `sent_map` auto-referente mascara o envio, mas infla o contador.]
- [Gmail 24h com 340 threads] → [Contar por categoria real (SENT/GITHUB/DRAFT/INTERNAL/ALERTA/externo), não por volume bruto; 18 externos não equivalem a 18 leads; formulário com corpo vazio não é resposta.]
- [Cheyanne Boyce fora dos ledgers] → [Resposta humana real sem ledger é gap conhecido: handoff humano/CRM, não auto-envio; manter como item aberto e não citar como envio do loop.]
- [Gmail 403 rateLimitExceeded] → [Não retryar por regra 429/404; registrar como limitação de scan e manter o scan de janela menor como evidência.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce awaiting Kleber, not logged; thread still UNREAD since 18/12]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~218 dirty/untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]
- [GAP: scan 7d bloqueado por quota 403 — cobertura limitada a 24h]