# reply_followup_loop.py — 2026-12-21T1202Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-21T12:02:02.733223+00:00`, `run_id 20261221-120202`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply` / `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas desde 2026-07-16; mtime 2026-09-20T09:50:13Z). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três.

Mecanismo: `_extract_reply_state_from_ledger` casa `'reply' in status` (substring), então `already_sent_ceo_reply` conta como sinal; depois `if to in sent_map: continue` descarta o envio porque a própria linha já está no mapa. O contador `reply_signals_found` infla com artefatos outbound; a decisão de 0 envios vem do dedupe, não da detecção de inbound.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é word char; a linha também estaria mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:3h" -j --max=100` → **exit 0**, **27 threads**, `nextPageToken` vazio (janela ~09:02–12:02Z / 06:02–09:02 local -03).

Classificação dos 27:

- **GitHub/bot = 15** — 11 notificações `kilo-code-bot[bot]` (PRs #858, #3, #9, #4 contract, #4 warranty, #5 rto, #5 green-cloud, #3 llm-cost, #72003 com 49 msgs, #857 e quote-builder #3) + 2 `bolt-new-by-stackblitz[bot]` (`zion-support.github.io` #73218 e #73217, 8 msgs cada) + 2 notificações GitHub de Kleber (falhas de PR no `zion-support.github.io`) = ruído de PR/CI.
- **SENT = 2** — Kleber: cotação Intelbras IL5CMPR (08:46Z) e Dispensa 015/2026 (08:19Z) = envios próprios, não inbound.
- **Interno = 2** — `carlos@ziontechgroup.com` (conector Santana 062-0045, 2 msgs) e atualização de tarefas da ChatGPT (61 msgs) = ruído interno/automação.
- **Contabilidade = 3** — `CONTÁBIL VIEIRA <obrigacoes@nibo.com.br>` (agenda 21/12; docs não visualizados até 20/12 para ZION COMERCIO e para ZIONTECH) = cobrança/lembrete financeiro, não lead rastreado.
- **Externo não-resposta = 5** — Portal de Compras Públicas (alerta de 13 editais), Hemmersbach (lembrete de assinatura), Sieg (NFS-e), SEJUSP/Commercial Department (orçamento Data Center — externo real, mas não resposta a outreach rastreado), Dennis Gorelik (alerta de vaga HirexLabs).

**0 respostas inbound humanas de lead rastreado** na janela. O loop **não lê Gmail**; a conclusão de 0 envios vem dos ledgers, e este scan é evidência independente e read-only.

Thread fora da janela (confirmada por leitura direta): `Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>` / "should I drop this" — 1 mensagem, **UNREAD**, thread `1a28bf744e9de9b9`, `internalDate 1797644557000` = **2026-12-19T01:42:37Z** (18/12 22:42 local -03). Ainda é a única resposta humana real pendente, fora dos ledgers e fora do escopo do loop → handoff humano/CRM, **não enviado** automaticamente.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1202Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo (`automation/reports/reply_followup_loop_report_20261221T1202Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit de relatório: `35c06298da` (`chore(reply-followup): run report 20261221T1202Z — 3 sinais, 0 envios (no-op)`).
- Push: `03d0823cf0..35c06298da` (fast-forward) → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push: local == origin == ls-remote == GitHub API = `35c06298da995135ef7b1aaf3ba0423d9a217fa6`, 0/0.
- Base: `03d0823cf0` (tracker sync 1201Z, que inclui o commit concorrente de sanidade `d6ca0ecf8a`); não houve reescrita nem rebase.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao run de 1202Z; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commit por caminho explícito; Gmail 3h com 27 threads classificadas (15 GitHub/bot, 2 SENT, 2 interno, 3 contabilidade, 5 externo não-resposta) e Cheyanne confirmada como única pendente real.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Status `already_sent_ceo_reply`] → [A substring `reply` casa dentro de `..._reply` no fim da string, mas `_` não é limite de palavra em `..._reply_in_thread`; tratar estado explícito/parse de thread, não substring. O `sent_map` auto-referente mascara o envio, mas infla o contador.]
- [Gmail 3h com 27 threads] → [Contar por categoria real (SENT/GITHUB/CI/INTERNAL/externo), não por volume bruto; notificações de PR/CI, lembretes contábeis e alertas de edital não são leads; 0 threads SENT próprias não é inbound.]
- [Cheyanne Boyce fora dos ledgers] → [Resposta humana real sem ledger é gap conhecido: handoff humano/CRM, não auto-envio; manter como item aberto e não citar como envio do loop.]
- [Commit concorrente no mesmo minuto] → [Registrar base atual, não reescrever; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce awaiting Kleber, not logged; thread still UNREAD since 18/12]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~222 dirty/untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]