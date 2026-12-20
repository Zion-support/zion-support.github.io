# reply_followup_loop.py — 2026-12-20T2301Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (gitignored), `ts 2026-12-20T23:01:37.451422+00:00`, `run_id 20261220-230137`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.
- Job `67775a7271b1` "Reply-triggered followup loop" (hourly, deliver `origin` → Telegram 8435383377 / Kleber). Branch de entrega: `deliver-homepage-sanity-20261114`.

## Por que 3 / 0 é correto (não é falha silenciosa)

Os 3 sinais contados são **artefatos de saída de 2026-07-12**, não respostas inbound, e todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de enviados):

| linha | `to` | status | ação |
|---|---|---|---|
| 5 | `tsit-quotes/rimpy` | `already_sent_ceo_reply` | `avoid_duplicate_send` |
| 6 | `homer-contact` | `already_sent_ceo_reply` | `avoid_duplicate_send` |
| 8 | `kleber@ziontechgroup.com` (INMET/NORMA) | `already_sent_ceo_reply` | `avoid_duplicate_send` |

Há mais registros no ledger que **não** entram na saída, e por motivo correto ou latente:

- `john@tsit.com` linhas 1/2/4: `sent_found` / `already_replied_in_thread`. A linha 2/4 tem `replied` entre underscores; o `\b(replied|reply|re)\b` não casa porque `_` é word character — bug de regex latente, mas o registro também seria mascarado (linha 1 `to: john@tsit.com`, `status: sent_found`).
- `rsingh@solyssey.com` linha 9: `to_addr`, `decision: no_reply` — não mapeado.
- `api@heygen.com` linha 10: `draft_ceo_reply` — não é envio.
- linha 11: lista `to` com `last_status: sent` — não mapeado.

Não há resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** em todos.

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (idêntico ao run de 2201Z).
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (idêntico).
- `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas (3 `sent`, 2× HTTP 404), sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141` (idêntico).
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- Nenhum arquivo `body-*.txt`. Nenhum e-mail enviado por este loop.
- Nenhum arquivo rastreado alterado pelo loop → **sem commit de código**; apenas o relatório é entregue por commit explícito em `automation/reports/` (gitignored; `git add -f` do arquivo, nunca do diretório). `M outreach-send-log.jsonl` é pré-existente e fora do escopo.

## Gmail — verificação independente (o loop não lê Gmail)

Janela: depois de `2026-12-20T22:02Z` até a execução (`2026-12-20T23:01Z`). Scan read-only com Himalaya (IMAP Gmail), caixa INBOX, página de 200 envelopes.

Resultado da janela: **apenas notificações automáticas** — 8 e-mails de bots de GitHub/CI (`kilo-code-bot[bot]`, `github-actions[bot]`, `bolt-new-by-stackblitz[bot]`, `cloudflare-workers-and-pages[bot]`) sobre PRs/apps do repo `Zion-support`, e o `[Task Update] Zion` do ChatGPT. **Zero respostas de cliente externo** na janela.

- Thread CoelhoLog × Zion (`bruno@coelholog.com.br`): últimas mensagens 21:23Z e 21:24Z do Bruno, mas Kleber já respondeu 21:31:30Z (id 208323) — thread respondida, não pendente. Não há nova mensagem depois do reply do Kleber.
- Cheyanne Boyce — "should I drop this" (`1a28bf744e9de9b9`): continua sendo a única thread externa genuinamente pendente (unread, sem reply), handoff humano/CRM — **fora do escopo do loop**, que não lê Gmail e não deve enviar follow-up genérico.
- Sem DSN novo na janela; os bounces de 12/20 já mapeados no relatório anterior (tanquesaminox, valcap, controlplast, labfour, bfequipamentos, gaustec).

## Defeitos do script (pré-existentes, não alterados)

- Trata `already_sent_ceo_reply` (linha de saída) como resposta inbound; não há whitelist de status inbound.
- Dedupe auto-referente: carrega seu próprio ledger de hot follow-up no mapa de enviados.
- Não mascara `to_addr` (linha 9) nem `to` em lista (linha 11); latente.
- Regex `\b(replied|reply|re)\b` não casa `replied` entre underscores (linhas 2/4 de john@tsit.com).
- Sem gate canônico de envio, sem `CC commercial@`, sem filtro self/alias; **não lê Gmail** — por isso 3/0.
- Correção em mudança revisada com dry-run (não neste unattended): whitelist inbound; excluir `no_reply`, `avoid_duplicate_send`, `bounce*`, `already_*`; normalizar `to`/`to_addr`/lista; contar só `sent`/`followup_sent`; `CC commercial@`; filtro self/alias; scan read-only de Gmail (report-only).

## Entrega

- Relatório local: este arquivo (`automation/reports/reply_followup_loop_report_20261220T2301Z.md`, gitignored).
- Job `deliver: "origin"` → Telegram 8435383377 (Kleber); este resumo é a entrega configurada.
- Git origin: commit do relatório `980cba0162d7dead8115d7007a299cba75739236` → commit de hash de verificação → push em `deliver-homepage-sanity-20261114`.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON re-lido (3/0/0, `selected []`, `errors []`); hashes/linhas dos três ledgers re-lidos e idênticos ao run de 2201Z; `followup_sent=0`; script intacto; 0 `body-*.txt`; scan de Gmail na janela nova sem inbound externo; CoelhoLog confirmada respondida pelo Kleber; Cheyanne confirmada como pendente real.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; corrigir gate/dedupe como mudança revisada com dry-run; podar/rotacionar relatórios por disparo; os 200+ arquivos untracked continuam poluindo `git status`.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + 0 `body-*.txt` + script intacto + Gmail após a última execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Inbound externo real em Gmail, fora de todo ledger] → [Scan read-only após a janela da execução e além dela; reportar thread id + última mensagem (direção/data); não enviar do loop; handoff humano/CRM se houver pergunta direta.]
- [Thread com última mensagem do remetente externo e reply do Kleber depois] → [Tratar como respondida, não pendente; verificar direção da última mensagem, não a existência do thread.]
- [DSN com domínio NXDOMAIN / user unknown / mailbox full / forwarding denied] → [Registrar motivo e destinatário; não retry automático; se for lead ativo, rotear para contato alternativo ou limpar da lista.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: Cheyanne Boyce (thread `1a28bf744e9de9b9`) aguardando resposta de Kleber sobre SBA 7(a); não logada em ledger/CRM]
- [GAP: relatórios por disparo acumulam sem poda/rotacao; ~200 untracked probe files]
- [GAP: bounces de 12/20 sem registro de supressão/limpeza]
