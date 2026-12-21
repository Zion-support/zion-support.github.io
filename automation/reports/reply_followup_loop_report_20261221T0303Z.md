# reply_followup_loop.py — 2026-12-21T0303Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-21T03:03:33.189076+00:00`, `run_id 20261221-030333`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas desde 2026-07-16; mtime 2026-09-20T09:50:13Z). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas) — o status contém `replied`, mas `'reply' in 'already_replied_in_thread'` é False (`replied` tem `i` antes de `d`) e o regex `\b(replied|reply|re)\b` falha porque `_` é word char; ficaria mascarado no `sent_map` de qualquer forma (as próprias linhas têm `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — a linha não tem `status`, e o body está vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:2h" -j --max=200` → **exit 0**, **30 threads**, janela **20:47–00:03 local -03** (23:47–03:03Z), `nextPageToken` vazio.

Classificação dos 30:
- **SENT = 14** — envios próprios do Kleber (outreach ativo, 1 mensagem cada).
- **GitHub/bot = 13** — notificações de Actions/PRs (`kilo-code-bot`, `[Zion-support/partners] Run failed`) = ruído.
- **Externos humanos = 3, nenhum é resposta de lead rastreado**:
  - `ChatGPT <noreply@tm.openai.com>` — `[Task Update] Zion | Novas respostas e pedidos de atendimento` (55 msgs) = bot de tarefa, não resposta.
  - `Atlassian <noreply@po.atlassian.net>` — `[Ação necessária] Volte para Confluence para manter sua assinatura` (22:07 local).
  - `Atlassian <noreply@po.atlassian.net>` — `[Ação necessária] Volte para Jira para manter sua assinatura` (22:09 local).

**0 respostas inbound humanas de lead rastreado** na janela. O loop **não lê Gmail**; a conclusão de 0 envios vem dos ledgers, e este scan é evidência independente e read-only.

Thread fora da janela (confirmada por query direta):

- `Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>` / "should I drop this" — 18/12 22:42 local, 1 msg, **UNREAD**, thread `1a28bf744e9de9b9`. Ainda é a única resposta humana real pendente, fora dos ledgers e fora do escopo do loop → handoff humano/CRM, não enviado automaticamente.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 0201Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T03:03:33.189076+00:00`, conteúdo 3/0/0/0, sha256 `22dd62bc63ae878fd1d447efedbff226bb9a3f99657f68f9676c404f5ef78545`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo (`automation/reports/reply_followup_loop_report_20261221T0303Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Base do commit: `ecf52df2a7` (`tracker sync: report 20261221T0302Z`, commit concorrente do job de homepage-sanity, já em `origin`). Não reescrito/force-pushado.
- Commit de relatório: PENDING_REPORT_SHA (`chore(reply-followup): run report 20261221T0303Z — 3 sinais, 0 envios (no-op)`).
- Push: PENDING_REPORT_SHA → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push: local == origin == ls-remote == GitHub API = PENDING_REPORT_SHA, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao run anterior; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito; Gmail scan read-only com 30 threads classificadas (0 respostas humanas de lead rastreado).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o regex `replied` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_replied_in_thread`] → [Não confiar em `reply` como substring: `replied` não contém `reply`; o regex `\b` também falha em `_` — tratar estado explícito/parse de thread, não substring.]
- [Gmail 6h/2h com muitos SENT] → [Contar por categoria real (SENT/GITHUB/DRAFT/INTERNAL/ALERTA/externo), não por volume bruto; 0 rastreados = 0 envios; notificação de SaaS (Atlassian/OpenAI) não é lead pendente.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce awaiting Kleber, not logged; thread still UNREAD]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~205 untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]