# Reply-followup loop — 2026-12-27T1807Z

Execução: `20261227-180120` · host Miami2-5.local · UTC 18:01 (-03 15:01)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T18:01:20.242173+00:00", "run_id": "20261227-180120", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório escrito em `automation/reports/reply-followup-loop-latest.json` (mesmo conteúdo, exit 0, gitignored).

## 2. Por que 0 sinais no ledger

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; statuses: `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, malformado/`None` 3; última atualização `2026-07-16T00:48:23Z`. Sem `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15T14:48:34Z).
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último 2026-12-26T11:14:40Z), 2 malformados/`None`. Sem resposta inbound.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada.

## 3. Varredura Gmail independente (somente leitura, conta kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 "newer_than:2h"  → 93 mensagens / 88 fios, nextPageToken vazio (completa)
gog gmail messages list -j --max 400 "newer_than:1h"  → 50 mensagens / 48 fios, nextPageToken vazio (completa)
```

- Janela 2h ≈ 16:01–18:01Z; janela 1h ≈ 17:01–18:01Z. 1h é subconjunto estrito da 2h por ids e fios (symmetric difference 43 = 93 − 50; 0 ids de 1h fora da 2h; 0 fios de 1h fora da 2h). A sobreposição 16:01–17:01Z não deixa fresta.
- Fio de referência: scan 24h de 10:00Z (`.gmail_scan_20261227T1000Z_24h.json`) — 348 mensagens / 295 fios / 9 candidatos; todos os 9 foram lidos. A busca dirigida `from:airbnb.com "enviou uma consulta" newer_than:60d` recuperou 6 notificações de consulta (24/25/12), que a janela de 24h de 10:00Z não cobre (são 24/25/12) e que o filtro de domínio havia omitido antes.
- Todos os fios candidatos (≥1 mensagem não-SENT) foram lidos com `threads get -j`, ordenados por `internalDate` → UTC. 0 erros, 0 warnings; fios sem header `Date` (Airbnb/bounce/Samsung) foram ordenados por `internalDate`; nenhum thread ficou sem data.
- 2h — 88 fios: 51 `outbound_only`, 23 `reply_candidate` (18 GitHub, 1 Google Maps, 2 Airbnb, 1 OpenAI, 1 Samsung), 9 `no_external` (todos fios do Carlos), 3 `auto_notification` (2 bounce + Dosiflow), 2 `closed_outbound` (rascunhos do Kleber).
- 1h — 48 fios: 33 `outbound_only`, 12 `reply_candidate` (todos automação: GitHub/Google Maps/OpenAI/Samsung), 2 `auto_notification`, 1 `no_external`.
- Nenhum `reply_candidate` é resposta de um dono externo ao Kleber com pergunta pendente e sem decisão comercial/telefônica. Os 23/12 são notificações/automação: PRs e falhas de CI do GitHub, atualização de tarefa da OpenAI, promoções Samsung, avisos de plataforma Airbnb e mapa do Google. Os fios do Airbnb que trazem mensagem de hóspede são notificações `automated@airbnb.com` com a mensagem do hóspede citada; a conversa real fica no app do Airbnb.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 23 linhas, SHA inalterado). Nenhum body file criado.

Backlog acionável (não-e-mail / humano / plataforma):

1. **Airbnb — consultas de 24/25/12 (notificações com mensagem do hóspede), responder no app do Airbnb, não por e-mail:**
   - **Mariana** (`1a2acfc92fcf7970`, 2026-12-25T11:36:03Z, thread 2771416515): "quanto ficaria para 20 pessoas" — preço/cotação; decisão comercial pendente.
   - **Sthefany** (`1a2ae2d05e87a098`, 2026-12-25T17:08:34Z, thread 2771658188): distância da praia / se a casa é na areia — resposta factual; janela de 24h já passou.
   - **Denise** (`1a2aeebb3e82030f`, 2026-12-25T20:36:50Z, thread 2771836971): consulta 16–20 jan/2027; a conversa segue no fio `1a2a87ddd9b9d865` e termina em "Ok" (26/12 15:33Z) — ack/fechado, verificar reserva no app.
   - **Fernanda** (`1a2af30c91d75b17`, 2026-12-25T21:52:18Z, thread 2771897931): condomínio/praia/serviço/piscina aquecida — resposta factual.
   - **Ana Laura** (`1a2af8ad934159e8`, 2026-12-25T23:30:40Z, thread 2771970826): acréscimo de valor para 20 pessoas — preço/cotação; decisão comercial pendente.
   - **Juliana** (`1a2a78ab8da8e940`, 2026-12-24T10:13:35Z, thread 2770557092): a conversa segue no fio `1a2a87ddd9b9d865` e termina em "Okkkk/Obrigada" + Denise "Ok" — ack/fechado.
2. **Airbnb — BIANCO, mansão 29 dez–5 jan** (`1a2a90b77a475113`, última 2026-12-27T17:12:11Z): hóspede pediu antecipar a entrada às 16:00; concordou; última mensagem "Tranquilo. Obrigado". Sem pergunta pendente; verificar reserva/entrada no app. Sem e-mail.
3. **Airbnb — Rafael, 30 abr–2 mai** (`1a2b7d76292cd379`, última 2026-12-27T15:46:08Z): agradecimento; reserva pendente de aceite/recusa no app (HMBNTHHAX2), janela de 24h. Ação de plataforma, sem e-mail.
4. **AMM Solutions — Armando** (`1a2ae004865ad391`, última 2026-12-26T19:13:13Z): fio do Carlos (destinatário Carlos, Kleber em Cc), mensagem de reconhecimento após o parecer do Kleber/Carlos; não é reply de Kleber. Backlog interno/comercial.
5. **CajamarTec — Marcos** (`1a2b27876ef2bfe7`, última 2026-12-26T19:01:26Z): fio do Carlos (Kleber não é destinatário), cliente confirma faturamento individual e condições; aceite de qualificação, não de contratação. Backlog interno/comercial do Carlos.
6. **Conceito Tecnologia** (`1a2b5d076639c953`, 2026-12-27T04:44:26Z): auto-ack de helpdesk citando o envio do Kleber 04:43Z, protocolo 40816; ack/backlog, sem reply.
7. **Dosiflow** (`1a2b8a8de3415ef4`, 2026-12-27T15:00:02Z): aviso de férias 18/12–03/01/2027; auto-ack, backlog.
8. **Bounces** (`1a2b849a6d69d4ea`, `1a2b878a412954c5`, 26/12): 2 DSNs de falha; higiene de lista, sem retry/reply.
9. **CI/GitHub** (18 fios `reply_candidate` no 2h, incluindo PRs #71964, #72783, #1095 e #1096, ESLint e Composio sync): backlog operacional, sem reply. O scan de 10:00Z tinha 9 candidatos no total (2 Samsung, 2 Calendar, 1 AMM, 1 Airbnb, 1 CajamarTec, 1 Instagram, 1 Conceito), todos classificados acima.
10. **Descobertas do Carlos** (9 fios `no_external` no 2h + 1 no 1h, além das descobertas do scan de 10:00Z): prospectos enviados pelo Carlos com cc `commercial@`/`sdm@`; fio owned by Carlos e Kleber não é destinatário — pipeline interno, não reply de Kleber.
11. **Rascunhos do Kleber** (`1a2b870148535e64`, `1a2b87014a6f6b08`, 27/12 16:58:02Z): `DRAFT` não enviados, internos; não são replies nem leads.

## 5. Verificação

- Loop: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `grep -c followup_sent` = 0 (exit 1).
- 2h/1h com `nextPageToken` vazio; 1h subconjunto da 2h por ids/fios; 88/48 fios candidatos lidos, 0 erros/warnings; 0 envios; nenhum body file criado.
- Branch `deliver-homepage-sanity-20261114`; HEAD antes do commit `9a0b808e85` (inclui commit concorrente de sanity `25d6ad0a6d`/`9a0b808e85`); crons concorrentes commitam a mesma branch.

## 6. Post-mortem

- Funcionou: paginação completa em 2h/1h, leitura dos 88/48 fios, ordenação por `internalDate` em UTC, fallback para `Date` ausente, classificação por remetente/assunto/corpo, busca dirigida de Airbnb, 0 envio sem resposta clara.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids, não por contagem; 0 só conta com janela coberta e paginação completa` (2026-12-27T1807Z: 93/88 e 50/48, nextPageToken vazio; 1h subconjunto da 2h).
  - `[notificação "enviou uma consulta" de Airbnb] → mensagem do hóspede citada em fio de `automated@airbnb.com`; responder no app do Airbnb, não por reply no Gmail; classificar por assunto/corpo, não só por domínio` (Mariana/Sthefany/Denise/Fernanda/Ana Laura/Juliana, 24–25/12).
  - `[pergunta de preço/cotação] → backlog com decisão comercial pendente; não auto-enviar preço` (Mariana e Ana Laura, 20 pessoas).
  - `[fio do Carlos com Kleber apenas em Cc/Bcc e destinatário externo] → não é reply de Kleber; backlog interno` (AMM e CajamarTec).
  - `[auto-ack, OOO ou bounce] → backlog/higiene, nunca reply` (Conceito 40816, Dosiflow, 2 DSNs).
  - `[última mensagem de agradecimento e sem pergunta] → fechar sem reply; ação de plataforma se houver aceite/recusa pendente` (BIANCO, Rafael, Denise/Juliana).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T1807Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do relatório em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T1807Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).