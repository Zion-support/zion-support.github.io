# reply_followup_loop.py — 2026-12-20T2201Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (gitignored), `ts 2026-12-20T22:01:03.414854+00:00`, `run_id 20261220-220103`.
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

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas (3 `sent`, 2× HTTP 404), sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Ledgers byte-idênticos ao run de 2101Z; nenhum novo registro.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- Nenhum arquivo `body-*.txt`. Nenhum e-mail enviado por este loop.
- Nenhum arquivo rastreado alterado pelo loop → **sem commit de código**; apenas o relatório é entregue por commit explícito em `automation/reports/` (gitignored; `git add -f` do arquivo, nunca do diretório). `M outreach-send-log.jsonl` é pré-existente e fora do escopo.

## Gmail — verificação independente (o loop não lê Gmail)

Janela: depois de `2026-12-19T22:02Z` até a execução (`2026-12-20T22:01Z`). Scan read-only com Himalaya (IMAP Gmail), 1.500 envelopes por caixa; **355 inbound** e **164 enviados** na janela.

Classificação dos fora de notificação:

| assunto / remetente | direção | data (-03) | situação |
|---|---|---|---|
| CoelhoLog × Zion (bruno@coelholog.com.br, 4 msgs: 20:10, 20:27, 21:23, 21:24) | inbound ×4 | 12/20 | Kleber respondeu 4×; última msg **do Kleber 21:31:30Z** (id 208323), após a última inbound. Thread em andamento (opções 22/12 ou 23/12 13:00 BRT); aguardando confirmação do Bruno. |
| Cheyanne Boyce — "should I drop this" | inbound | 12/18 22:42 | **Única thread externa genuinamente pendente**, unread, sem reply. Handoff humano/CRM; não enviar follow-up genérico do loop. |
| newtonteste.com.br — "CALIBRAÇÃO DE MANOMETROS" | inbound 12/19 21:10Z | 12/19 | Kleber respondeu 12/20 17:37:03Z (id 208281). Respondida. |
| sanctisdosadores.com.br — "Férias coletivas: Re: Sanctis…" | inbound 12/19 19:55:49Z | 12/19 | Kleber respondeu 12/19 19:55:47Z (id 208144, 2 s antes — ordenação de thread/auto-ack). Respondida. |
| deivid@atomo.net.br — "Re: Átomo e Zion…" | inbound 12/20 14:26:02Z | 12/20 | Kleber respondeu 15:21:20Z (id 208265). Respondida. |
| Equitec — "INFORMATIVO" (férias 17/12–03/01/2027) | auto-notificação | 12/20 18:01:18 | 3 s após o envio do Kleber (18:01:15Z); não é resposta. |
| Datech — "Fwd: DaTech – IT Field Services…" (6 destinatários) | forward em massa | 12/19 19:24:59 | Kleber last reply 20:49:04Z, **antes** do forward; sem reply direto ao forward. Thread "Datech × Zion" em andamento. |
| Google Workspace — "Alert: Suspicious login" (comercial@praia.digital, IP 2a09:bac5:e78:1c8c:0:0:2d8:8a, 17:44:39Z) | alerta de segurança | 12/20 18:14:42 | Kleber é destinatário admin; recomendado revisar no Admin Console. Nenhuma ação automática. |

Bounces/DSNs na janela (7 mensagens, 6 eventos distintos — bfequipamentos duplicado):

| ID | destinatário / assunto | motivo | hora (-03) |
|---|---|---|---|
| 2524421 | comercial@tanquesaminox.com.br | NXDOMAIN — domínio inexistente | 12/20 11:01:01-08 → 19:01:01Z |
| 2524415 | comercial@valcap.com.br | 550 5.1.1 user unknown | 12/20 10:33:01-08 → 18:33:01Z |
| 2524392 | controlplast@controlplast.ind.br | 552 5.2.2 mailbox full | 12/20 08:53:51-08 → 16:53:51Z |
| 2524453 | comercial@labfour.net.br | timeout; retry 32 h (delay) | 12/20 13:24:58-08 → 21:24:58Z |
| 2524407 / 2524406 | diretoria@bfequipamentos.com.br | delivery failed after 0 attempts (duplicado) | 12/20 15:12:37-03 → 18:12:37Z |
| 2524398 | gaustec@gaustec.com | 550 5.7.520 external forwarding denied | 12/20 17:16:16Z |

Nenhum DSN novo sem mapeamento para um envio manual conhecido, exceto os três Gmail failures acima, que correspondem a envios de 12/20 (tanquesaminox, valcap, controlplast) e ao delay de labfour. Não houve novo DSN de hard bounce sem destinatário identificado.

## Defeitos do script (pré-existentes, não alterados)

- Trata `already_sent_ceo_reply` (linha de saída) como resposta inbound; não há whitelist de status inbound.
- Dedupe auto-referente: carrega seu próprio ledger de hot follow-up no mapa de enviados.
- Não mascara `to_addr` (linha 9) nem `to` em lista (linha 11); latente.
- Regex `\b(replied|reply|re)\b` não casa `replied` entre underscores (linhas 2/4 de john@tsit.com).
- Sem gate canônico de envio, sem `CC commercial@`, sem filtro self/alias; **não lê Gmail** — por isso 3/0.
- Correção em mudança revisada com dry-run (não neste unattended): whitelist inbound; excluir `no_reply`, `avoid_duplicate_send`, `bounce*`, `already_*`; normalizar `to`/`to_addr`/lista; contar só `sent`/`followup_sent`; `CC commercial@`; filtro self/alias; scan read-only de Gmail (report-only).

## Entrega

- Relatório local: este arquivo (`automation/reports/reply_followup_loop_report_20261220T2201Z.md`, gitignored).
- Job `deliver: "origin"` → Telegram 8435383377 (Kleber); este resumo é a entrega configurada.
- Git origin: commit do relatório `1cb58b3404b300f65938bdedd58794e1563774c9` → commit de hash de verificação → push em `deliver-homepage-sanity-20261114`.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON re-lido (3/0/0, `selected []`, `errors []`); hashes/linhas dos três ledgers re-lidos e idênticos ao run de 2101Z; `followup_sent=0`; script intacto; 0 `body-*.txt`; scan de Gmail com classificação por categoria e checagem das threads externas relevantes; Cheyanne confirmada como única pendente real.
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
- [GAP: bounces de 12/20 (tanquesaminox, valcap, controlplast, labfour, bfequipamentos, gaustec) sem registro de supressão/limpeza]