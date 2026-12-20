# reply_followup_loop.py — 2026-12-20T1801Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-20T18:01:47.735424+00:00`, `run_id 20261220-180147`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três (total 0). Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas) — o status contém `replied`, mas `'reply' in 'already_replied_in_thread'` é False (`replied` tem `i` antes de `d`) e o regex `\b(replied|reply|re)\b` falha porque `_` é word char; ficaria mascarado no `sent_map` de qualquer forma (as próprias linhas têm `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — a linha não tem `status`, e o body está vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.

Os 3 sinais são os mesmos dos runs 20261220T1601Z/1701Z e do run de 2026-11-26; o hot ledger não foi alterado desde 2026-07-16.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:2h" -j --max=200` → **exit 0**, **28 threads**, janela **13:23–15:01 local -03** (16:23–18:01Z), `nextPageToken` vazio.

Classificação dos 28:
- **SENT = 14** — envios próprios do Kleber em 13:36–15:01 local. 12 são e-mails avulsos; 2 são threads com 2 mensagens (Gaustec, Controlplast).
- **GitHub/bot = 9** — notificações de Actions/PRs, `kilo-code-bot` = ruído.
- **ChatGPT = 1** — `[Task Update] Zion` = atualização de tarefa, não resposta de lead.
- **Interno = 2** — `carlos@ziontechgroup.com` (CREA-BA e Interno) = interno.
- **Externos não rastreados = 2** — `contato@equitecind.com.br` ("INFORMATIVO", 1 msg, sem thread) e `contato@newtonteste.com.br` ("CALIBRAÇÃO DE MANOMETROS", 2 msgs, `CATEGORY_FORUMS`, DMARC fail, origem mailing list). Nenhum dos dois está em `discovered_leads.json` (0/266 e-mails/domínios) e nenhum é resposta de thread rastreada.

**0 respostas inbound humanas de lead rastreado** na janela. O loop **não lê Gmail**; a conclusão de 0 envios vem dos ledgers, e este scan é evidência independente e read-only. Não houve reply acionável de lead rastreado na janela.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1701Z):
  - `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-20T18:01:47.735424+00:00`, conteúdo 3/0/0/0, sha256 `8f0b66da182bb46094f6f9224143fe13d6226ac0aaf4f381113e0c5286d276f2`, 233 bytes.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base do commit: `799779c952e6e219bb6a783e41011c842c7934ee` (`chore(homepage-sanity): tracker sync 20261220T1800Z`), que inclui commits concorrentes. Não reescrito/force-pushado.
- Commit de relatório: `fda1d5c1035a66d4e727f913040df220a9ab4778` (`chore(reply-followup): run report 20261220T1801Z — 3 signals, 0 sends (no-op)`).
- Push: `fda1d5c1035a66d4e727f913040df220a9ab4778` → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push: local == origin == ls-remote == GitHub API = `fda1d5c1035a66d4e727f913040df220a9ab4778`, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao run anterior; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito; Gmail scan read-only com 28 threads classificadas (14 SENT, 9 bot, 1 ChatGPT, 2 interno, 2 externo não rastreado).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o regex `replied` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_replied_in_thread`] → [Não confiar em `reply` como substring: `replied` não contém `reply`; o regex `\b` também falha em `_` — tratar estado explícito/parse de thread, não substring.]
- [Gmail 403 rateLimitExceeded] → [Não retentar; registrar scan indisponível com timestamp e apoiar a conclusão no ledger; manter o último scan válido explícito.]
- [Scan com 14 SENT e 9 bot] → [Contar por categoria real (SENT/GITHUB/CHATGPT/INTERNAL/externo), não por volume bruto; 0 rastreados = 0 envios.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~205 untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]