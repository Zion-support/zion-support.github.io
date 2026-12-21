# reply_followup_loop.py — 2026-12-21T1305Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-21T13:05:02.270355+00:00`, `run_id 20261221-130502`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply` / `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas desde 2026-07-16; mtime 2026-09-20T09:50:13Z). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é word char; a linha também estaria mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:1h" -j --max=100` → **exit 0**, **25 threads**, `nextPageToken` vazio (janela ~12:05–13:05Z / 09:05–10:05 local -03).

Classificação dos 25:

- **SENT = 12** — envios próprios de Kleber (CWBPACK, Comeplast, Conferência de pedidos, CAF Máquinas, Middleby, Makalves, Intelbras, Fullpack, INTERNO, Radar comercial, JW Mecânica e cotação SQL Server) = saída, não inbound.
- **Interno = 2** — `carlos@ziontechgroup.com` (Inbratec e apoio presencial em Caruaru) = ruído interno.
- **GitHub/bot = 3** — 2 notificações `kilo-code-bot` (PR #72003 e zion-app-network) + 1 `bolt-new-by-stackblitz` (PR #73219) = ruído de PR/CI.
- **GitHub/Kleber = 1** — `notifications@github.com` / "PR run failed: Autonomous Custom ESLint Rules" = ruído de CI.
- **Marketing/promo/newsletter = 5** — GC GESCON, Alex do Homer, LinkedIn Job Alerts, Kenlo e TikTok = conteúdo promocional, não resposta a outreach rastreado.
- **ChatGPT = 1** — atualização de tarefas "Novas respostas e pedidos de atendimento" = automação interna.
- **EXTERNAL-HUMAN rastreado = 1** — `Murilo Domingues | NB Tech <vendas1@nbtechservice.com.br>` / "RES: NB Tech × Zion | Cotação de 1 nobreak SMS Lite 1200 VA." — ver abaixo.

**1 resposta inbound humana fora dos ledgers** na janela: NB Tech. O loop **não lê Gmail**; a conclusão de 0 envios vem dos ledgers, e este scan é evidência independente e read-only.

### NB Tech — reply real fora do escopo do loop

- Thread `1a29880b54327da9`, 1 mensagem, **UNREAD / IMPORTANT / CATEGORY_PERSONAL / INBOX**, `internalDate 1797854896000` = **2026-12-21T12:08:16Z** (21/12 09:08 local -03).
- De `Murilo Domingues | NB Tech <vendas1@nbtechservice.com.br>` para `Carlos Alcatrão <carlos@ziontechgroup.com>` + `Kleber Garcia Alcatrão <kleber@ziontechgroup.com>`.
- Responde a e-mail de Kleber de **2026-12-20 06:24** para `Felipe Noronha <felipe.noronha@nbtechservice.com.br>`, Cc `carlos@ziontechgroup.com` e `commercial@ziontechgroup.com`, sobre cotação de 1 nobreak SMS Lite 1200Bi/115 (0029205), nova e lacrada, para Volta Grande/MG.
- Conteúdo: encaminhou via WhatsApp as informações do UPS, com valores e características técnicas; recomenda conduzir a oportunidade de revenda com um distribuidor local na região do cliente, por proximidade e melhores condições de margem; permanece à disposição.
- Não está em nenhum dos três ledgers nem em `app/data/discovered_leads.json` (`grep -i nbtech` só encontra `snbtechs`, sem relação). Portanto **handoff humano/CRM, não enviado pelo loop**.

### Fora da janela (confirmado por leitura direta)

- `Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>` / "should I drop this" — 1 mensagem, **UNREAD**, thread `1a28bf744e9de9b9`, `internalDate 1797644557000` = **2026-12-19T01:42:37Z** (18/12 22:42 local -03). Continua como única outra resposta humana real pendente, fora dos ledgers e fora do escopo do loop → handoff humano/CRM, **não enviado** automaticamente.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1202Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo (`automation/reports/reply_followup_loop_report_20261221T1305Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit de relatório: `d024e31159` (`chore(reply-followup): run report 20261221T1305Z — 3 sinais, 0 envios (no-op)`).
- Push do run: `20763fa410..d024e31159` (fast-forward) → `origin/deliver-homepage-sanity-20261114`.
- Verificação four-way após push do run: local == origin == ls-remote == GitHub API = `d024e31159`, 0/0.
- Commit de verificação: este commit (`chore(reply-followup): verify delivery of report 20261221T1305Z`) substitui os placeholders acima; o SHA final é o do push seguinte.
- Base: `20763fa410` (HEAD antes da execução); não houve reescrita nem rebase.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao run de 1202Z; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commit por caminho explícito; Gmail 1h com 25 threads classificadas (12 SENT, 2 interno, 3 GitHub/bot, 1 GitHub/Kleber, 5 marketing, 1 ChatGPT, 1 external human NB Tech) e Cheyanne confirmada como pendente fora da janela.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron. O NB Tech é uma resposta humana real que o loop não vê e que precisa de handoff humano/CRM.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de nova execução.]
- [Status `already_sent_ceo_reply`] → [A substring `reply` casa dentro de `..._reply` no fim da string, mas `_` não é limite de palavra em `..._reply_in_thread`; tratar estado explícito/parse de thread, não substring. O `sent_map` auto-referente mascara o envio, mas infla o contador.]
- [Gmail 1h com 25 threads] → [Contar por categoria real (SENT/GITHUB/CI/INTERNAL/marketing/ChatGPT/external human), não por volume bruto; notificações de PR/CI, lembretes contábeis e marketing não são leads; 1 reply real fora dos ledgers não deve ser confundido com envio do loop.]
- [Reply real fora dos ledgers (NB Tech)] → [Handoff humano/CRM, não auto-envio; registrar remetente, data, assunto, thread e que não está em ledger/discovered_leads; não citar como envio do loop.]
- [Commit concorrente no mesmo minuto] → [Registrar base atual, não reescrever; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: NB Tech reply real (21/12 12:08Z) awaiting Kleber/Carlos/commercial, not logged; UNREAD]
- [GAP: Cheyanne Boyce awaiting Kleber, not logged; thread still UNREAD since 19/12]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~222 dirty/untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]