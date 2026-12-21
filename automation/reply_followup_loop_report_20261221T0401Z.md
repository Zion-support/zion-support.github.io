# reply_followup_loop.py — 2026-12-21T0401Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (gitignored), `ts 2026-12-21T04:01:23.348202+00:00`, `run_id 20261221-040123`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, mtime 2026-09-20T09:50:13Z). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0**.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — o status contém `reply`, mas a linha é mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.

## Gmail — scan read-only OK (independe do loop)

Janela 24h: `gog gmail ls "newer_than:24h" --all -j --max=200` → exit 0, **365 threads**, `nextPageToken` vazio (janela 2026-12-20T04:01Z → 2026-12-21T04:01Z).

Classificação:
- SENT/own = 197; bot/misc (GitHub, kilo-code, Atlassian, Instagram, TikTok, Amazon, LinkedIn, Duolingo, ChatGPT task update, Wincher, TinyFish, interno Zion) = 147; **externos na caixa de entrada = 21**.
- Dos 21, **0 são respostas humanas de lead rastreado**: `vendas@mepesoldas.com.br` (formulário de contato, corpo vazio, sem `In-Reply-To`), `contato@newtonteste.com.br` (thread n=2 contém a resposta própria do Kleber), `carlos@ziontechgroup.com` (interno), `contato@equitecind.com.br` (informativo), `comercial@liderbalanceamentos.com.br` (férias), `ajuda@homer.com.br` (promoção), `vendas@metainox.com.br` (ausência), etc. = ruído/marketing/operacional.

**1 resposta humana real pendente, fora dos ledgers e fora da janela de 24h:** `Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>` / "should I drop this" — 18/12 22:42 local (-03), 1 mensagem, **UNREAD**, thread `1a28bf744e9de9b9`. Corpo: *"Kleber, Reached out the other day about Zion Tech Group's SBA 7(a) approval. Still relevant or should I drop it? No hard feelings either way."*

Conferida com busca dirigida `gog gmail ls "from:cheyanne.boyce@energyandpoweradvisors.com" -j` → exit 0, 1 thread, idêntica. **Handoff humano/CRM, não enviado automaticamente** (o loop não lê Gmail; resposta pessoal sobre SBA 7(a) é decisão de Kleber).

Nota: o scan de 7d (`in:inbox newer_than:7d`) falharia com 403 rateLimitExceeded (quota do Gmail API); por regra 429/404 sem retry. A busca dirigida por remetente funcionou.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: conteúdo 3/0/0/0, ts 2026-12-21T04:01:23.348202+00:00, run_id `20261221-040123`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.

## Entrega

- Relatório local: este arquivo (`automation/reply_followup_loop_report_20261221T0401Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base do commit: `93b973c74d` (`tracker sync: report 20261221T0330Z`), já em `origin`. Não reescrito/force-pushado.
- Commit de relatório: `1a1f12a0c6319e431f748f961854f5d413b17fdf` (`chore(reply-followup): run report 20261221T0401Z — 3 sinais, 0 envios (no-op)`).
- Push: `1a1f12a0c6319e431f748f961854f5d413b17fdf` → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push: local == origin == ls-remote == GitHub API = `1a1f12a0c6319e431f748f961854f5d413b17fdf`, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito; Gmail 24h com 365 threads classificadas (21 externos, 0 respostas reais) + Cheyanne confirmada com busca dirigida.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e a substring `reply` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_sent_ceo_reply`] → [A substring `reply` casa dentro de `..._reply`; tratar estado explícito/parse de thread, não substring. O `sent_map` auto-referente mascara o envio, mas infla o contador.]
- [Gmail 24h com 365 threads] → [Contar por categoria real (SENT/GITHUB/DRAFT/INTERNAL/ALERTA/externo), não por volume bruto; 21 externos não equivalem a 21 leads; formulário com corpo vazio não é resposta.]
- [Cheyanne Boyce fora dos ledgers] → [Resposta humana real sem ledger é gap conhecido: handoff humano/CRM, não auto-envio; manter como item aberto e não citar como envio do loop.]
- [Gmail 403 rateLimitExceeded] → [Não retryar por regra 429/404; registrar como limitação de scan e manter o scan de janela menor como evidência; busca dirigida por remetente contorna quota.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce awaiting Kleber, not logged; thread still UNREAD since 18/12]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~220 dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]