# reply_followup_loop.py — 2026-12-20T2001Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (gitignored), `ts 2026-12-20T20:01:48.946341+00:00`, `run_id 20261220-200148`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três (total 0). Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas) — o status contém `replied`, mas `'reply' in 'already_replied_in_thread'` é False (`replied` tem `i` antes de `d`) e o regex `\b(replied|reply|re)\b` falha porque `_` é word char; ficaria mascarado no `sent_map` de qualquer forma (as próprias linhas têm `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — a linha não tem `status`, e o body está vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.

Os 3 sinais são os mesmos dos runs 20261220T1601Z/1701Z/1801Z/1901Z; o hot ledger não foi alterado desde 2026-07-16.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:2d" -j --all --max=500` → **exit 0**, **780 threads**, `nextPageToken` vazio, janela **2026-12-18 19:00Z → 2026-12-20 20:05Z**.

Classificação dos 780:

- **SENT = 323** — envios próprios do Kleber no período (inclui Vesa/Plena/Wheelabras/Precision em 16:38–16:50 local e a resposta a Newtonteste em 14:37 local).
- **INTERNAL = 96** — `carlos@ziontechgroup.com` (RFQ internos, CREA-BA, Salvador, etc.).
- **NOISE = 342** — GitHub Actions/PRs (`kilo-code-bot`, `github-actions`, bolt-new), LinkedIn, TikTok, Duolingo, Amazon, Google Calendar, promos e automações.
- **EXTERNAL = 16** — lista abaixo.
- **DRAFT = 3** — rascunhos próprios do Kleber, não enviados.

Dos 16 externos, 14 estão não lidos, mas nenhum é resposta a uma abordagem Zion rastreada: 2 dicas de Homer (`ajuda@homer.com.br`), aviso de férias do Liderbalanceamento, 2 notificações do Google Calendar, DSN do mailer-daemon, alerta de Codespaces 100%, resposta automática do biasetec (recesso), aviso de créditos do TinyFish, lembrete do Hemmersbach, oportunidade Ingram/Tiago Oliveira (2 msgs), aviso de férias do ShelleyWen (Aten) e alerta de Codespaces do GitHub.

**Única resposta externa genuína e acionável, ainda pendente: Cheyanne Boyce** — thread `1a28bf744e9de9b9`, 1 mensagem, `cheyanne.boyce@energyandpoweradvisors.com`, assunto `should I drop this`, 2026-12-18 22:42:37Z (19:42:37 -03), `UNREAD`. Texto: “Reached out the other day about Zion Tech Group's SBA 7(a) approval. Still relevant or should I drop it? No hard feelings either way.” Thread aguardando Kleber; **handoff humano/CRM — não enviar follow-up genérico do loop**. Não há nova mensagem nessa thread desde 18/12 22:42Z.

**0 respostas inbound humanas acionáveis de lead rastreado na janela.** O loop **não lê Gmail**; a conclusão de 0 envios vem dos ledgers, e este scan é evidência independente e read-only. Não houve reply acionável de lead rastreado na janela.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1901Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-20T20:01:48.946341+00:00`, conteúdo 3/0/0/0, 233 bytes, sha256 `32b15e8d7e2aaf80466f7891489021d42fef6ecd1c568f1a94ae934d8f6333d7`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base do commit: `9eeb642c04` (`chore(homepage-sanity): tracker sync 20261220T2001Z — report e411e90394`), que inclui commits concorrentes. Não reescrito/force-pushado.
- Commit de relatório: `3c31fede317227ea1994b26481d11ea0140d0156` (`chore(reply-followup): run report 20261220T2001Z — 3 signals, 0 sends (no-op)`).
- Push: `3c31fede317227ea1994b26481d11ea0140d0156` → `origin/deliver-homepage-sanity-20261114`.
- Commit de verificação: `27d24a8cc192d4aaaaf1edd48d5226337a5a91e6` (`chore(reply-followup): delivery verification 20261220T2004Z — four-way 3c31fede31`).
- Verificação four-way do commit de relatório: local == origin == ls-remote == GitHub API = `3c31fede317227ea1994b26481d11ea0140d0156`, 0/0.
- HEAD final de entrega: `27d24a8cc192d4aaaaf1edd48d5226337a5a91e6` (0/0 com `origin`/ls-remote/API).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao run anterior; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito; Gmail scan read-only com 780 threads classificadas (323 SENT, 96 interno, 342 ruído, 16 externo, 3 rascunho) e Cheyanne confirmada como única resposta externa pendente.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o regex `replied` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_replied_in_thread`] → [Não confiar em `reply` como substring: `replied` não contém `reply`; o regex `\b` também falha em `_` — tratar estado explícito/parse de thread, não substring.]
- [Gmail 403 rateLimitExceeded] → [Não retentar em loop; esperar a janela de quota e tentar uma vez, ou registrar scan indisponível; apoiar a conclusão no ledger e manter o último scan válido explícito.]
- [Scan com 323 SENT e 342 ruído] → [Contar por categoria real (SENT/INTERNAL/NOISE/EXTERNAL/DRAFT), não por volume bruto; 0 rastreados = 0 envios; thread com resposta própria recente não é lead pendente.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce (thread `1a28bf744e9de9b9`) aguardando resposta de Kleber sobre SBA 7(a); não logada em ledger/CRM]
- [GAP: relatórios por disparo acumulam sem poda/rotação; working tree com ~205 untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]