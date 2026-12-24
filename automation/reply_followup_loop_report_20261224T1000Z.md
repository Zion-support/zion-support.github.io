# Reply-followup loop — 2026-12-24T1000Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T10:00:58.535688+00:00", "run_id": "20261224-100058", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Registros manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução (nenhum alterado; hashes idênticos aos do relatório 0900Z):

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envio manual usa `status: "sent"`). Última linha 2026-12-23T23:10:30Z (reply Mans/Brocade).

SHA256 dos três (sem alteração nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

`git diff` nos três vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -j --all --max 400 "newer_than:6h"` → **179 mensagens**, `nextPageToken` vazio (sem truncamento em 400; janela 2026-12-24 04:01Z–10:01Z).
- 23 mensagens com remetente externo (12 `tm.openai.com`, 4 `googlemail.com`/mailer-daemon, 1 cada: renewtech.com, omc.cloud, makeitfuture.com, duolingo.com, metalsulitajuba.ind.br, equilabsolucoes.com.br, ripcurl.com).
- Leitura por `threads get -j` nas **12 threads externas distintas**, ordenadas por `internalDate`/Date header em UTC — não pela `date` da lista (que carrega o offset do remetente e não é cronológica).
- **0 threads com última mensagem externa inbound de Kleber-primária que exija reply.** Todas as inbound externas são marketing/holiday greeting, autoresponse de recesso, bounce ou digest automatizado.

### Kleber-primária (inbound ou thread que Kleber abriu)

| Thread / remetente | Última (UTC) | Leitura / ação |
|---|---|---|
| `1a2a765df69446a1` — Renewtech / Karine Fischer (2) | 2026-12-24 09:40:44 | Inbound 09:33:16Z ("não encontram sua empresa no ERP, já trabalharam com vocês?") → **Carlos já respondeu 09:40:44Z** citando Kimbrer Computer ApS / Pedido 24/04/2019. Kleber em Cc. **Thread fechada; Carlos/Commercial.** |
| `1a2a763532f29f36` — OMC Cloud / Lavie Michaeli (1) | 2026-12-24 09:30:32 | Saudação de Natal de marketing, 1 mensagem, sem pedido. Sem ação. |
| `1a2a74977a71e3aa` — Makeitfuture (1) | 2026-12-24 09:02:19 | Newsletter/webinar, sem pedido. Sem ação. |
| `1a2a6dac18662b87` — Duolingo (1) | 2026-12-24 07:01:23 | Marketing de reativação, sem pedido. Sem ação. |
| `1a2a6b5784ca79c0` — Metalsul (1) | 2026-12-24 06:20:39 | Autoresponse de recesso (24/12–03/01/2027). Sem ação. |
| `1a2a690c449e0a56` — Equilab (1) | 2026-12-24 05:40:31 | Autoresponse de recesso (21/12–04/01/2027). Sem ação. |
| `1a2a650dfc9bcc75` — Rip Curl (1) | 2026-12-24 04:30:47 | Marketing/produto, sem pedido. Sem ação. |
| `1a2a4798bf3a6eb5` — OpenAI "[Task Update] Zion" (38) | 2026-12-24 07:35:53 | Digest automatizado de tarefas (SC Brasil, PR #73271, CI/PR #966). Não é reply de lead; sem ação de reply. Nota operacional abaixo. |

### Bounces de outbound do Kleber nesta janela (limpeza de lista, não replies)

| Thread | Mensagem | UTC | Leitura |
|---|---|---|---|
| `1a2a6d797106f449` | Kleber → gelic@sea.sc.gov.br (PE 0835/2026 e 0832/2026) | 06:57:56 | Bounce 550 5.1.1 — endereço não encontrado |
| `1a2a6bc7091d4737` | Kleber → contato@stamplavras.ind.br | 06:28:19 | Bounce 550 — endereço não encontrado |
| `1a2a6b549b78bca6` | Kleber → gimavendas@uol.com | 06:20:31 | Bounce 550 — endereço não encontrado |
| `1a295fbe71d16379` | Kleber → comercial@credencialrapida.com.br (21/12) | 2026-12-24 05:19:11 | Falha permanente após retry (67+32h) — não entregue |

### Kleber-primária, 1 mensagem, sem ação

Newsletters/alertas de ferramentas (Google Search Console, Semrush, LinkedIn, TikTok Shop, Wikiloc, Geekflare, HeyGen, Veloe, Samsung, BTG, LATAM Pass, Wincher, Rip Curl, Duolingo, Kenlo, Lineup, Bradesco, Itaú, Vodanet, Meta, Airbnb, Google Play etc.), bounces e promotões — sem reply pendente.

### Threads do Kleber de execuções anteriores (verificadas, sem nova mensagem)

| Thread | Mensagens | Última (UTC) | Leitura |
|---|---|---|---|
| `1a264691f3666abc` — BTX Systems / Botucatu (13) | 13 | 2026-12-23 22:22:46 | Cliente "Ok, fico no aguardo!" após parecer de Kleber 22:08:33Z. Thread fechada; análise da minuta revisada pendente do Kleber (não é reply). Sem terceiro envio. |
| `1a2a2b498e353de8` — Hemmersbach / Zoko Sign (1) | 1 | 2026-12-23 11:41:11 | Lembrete de assinatura do contrato BC 09.12.2026. **Ação administrativa do Kleber**, não reply. |
| `1a2652de1144f688` — HCLTech / Multi Vendor (34) | 34 | 2026-12-23 11:48:04 | Notificação do fornecedor aguardando feedback do cliente (previsão 1ª/2ª semana de jan/2027). Kleber já deu status em 21–22/12. Monitorar. |
| `1a25c4b97cee0252` — Thomas Groves / V2 Jets (2) | 2 | 2026-12-23 18:05:26 | Prospecção fria de aviação executiva; não é lead de serviços/FE e não pede resposta comercial. Backlog (sem resposta). |

### Carlos / Cc-only (não é do Kleber)

Nenhuma thread nova de Carlos nesta janela. As do relatório 0900Z (Pamella/ScanSource, Nicodemos/CLS, Nadya/Sensitive, Elvis/2M, Primex, HLTI, Agis portal, BRA Support) permanecem do Carlos/Commercial — Kleber só em Cc ou participante, não é dele responder.

## Backlog (sem envio automático)

Nenhuma das inbound externas foi respondida automaticamente; nenhuma nova entra em ação nesta execução. Ações que exigem humano:

1. **BTX (`1a264691f3666abc`)** — Kleber deve enviar o parecer interno sobre a minuta revisada (não é reply); não reenviar mensagem ao cliente. Thread fechada pelo cliente em 22:22:46Z.
2. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no Zoko Sign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
3. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
4. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria de aviação; não entra no funil de serviços/FE; sem resposta.
5. **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Elvis/2M (`1a2a235b62d8e91f`)**, **Primex (`1a255a1ccef449d8`)**, **HLTI (`1a22b2c2ec87e007`)**, **Agis (`1a2a25a8d9aa0269`)**, **BRA Support (`1a2a414b636033fd`)** — threads do Carlos (Kleber em Cc ou participante); Carlos/Commercial revisar e responder. Não são do Kleber.
6. **Bounces** — limpar gelic@sea.sc.gov.br, contato@stamplavras.ind.br, gimavendas@uol.com e comercial@credencialrapida.com.br das listas ativas; não são replies e não geram follow-up.
7. **Elton Dias (`1a2a44a90e240111`)** — saudação de Natal; sem ação. **C&F/Sigma/Equilab/Metalsul** — autoresponses de recesso; sem ação.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 179 mensagens / 12 threads externas distintas / 23 mensagens de remetente externo / 0 Kleber-primary inbound a responder / 0 envios manuais.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff` nos três vazio; `grep -c followup_sent` = 0.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `0aa5204a84893ef8b90af430606eeee2db629511` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `0aa5204a84893ef8b90af430606eeee2db629511`.
- Janela de 1h re-rastreada ao final da execução (10:12Z, `newer_than:1h`, 23 mensagens, `nextPageToken` vazio): rotação de 3 — saíram Makeitfuture (09:02Z), notificação GitHub (06:05Z) e outbound do Carlos para Mais Mendes (06:07Z); entraram 1 marketing (Restaurante Jangada, 07:04 local / 10:04Z) e 2 outbound do Carlos (Montinorte 07:05, Itafer 07:08). Nenhuma inbound Kleber-primária nova.

## Addendum — janela final 2026-12-24T1012Z

A re-rastreia de 10:12Z confirma que nenhuma mensagem nova exige ação do Kleber: as três entradas são 1 marketing (Restaurante Jangada — ceia de Natal) e 2 outbound do Carlos (Montinorte, Itafer). Os 3 que saem do janela também não eram ações (marketing, notificação GitHub, outbound do Carlos). Ledgers e SHA inalterados; nenhum envio manual.

## Nota operacional (do digest OpenAI, sem ação de reply)

O digest `[Task Update] Zion` (38 mensagens) registra: nova cotação da SC Brasil com risco de prazo (4–6 semanas de importação frente ao limite de 20 dias; fornecedor exigiu pagamento integral antecipado, sem data firme) e CI — PR #73271 com oito erros de ESLint eliminados (restam 2.055 erros / 5.498 avisos) e PR #966 "Start Here browser QA" com 11 falhas em 249 testes. São status internos; nada a responder a clientes.

## Pós-mortem

- O que funcionou: a varredura com `--all` e confirmação de `nextPageToken` vazio evitou truncamento em 400; a leitura por thread e ordenação por `internalDate` corrigiu a decisão do Renewtech (o inbound de 09:33Z parecia ser a última mensagem na lista, mas Carlos respondeu 09:40:44Z — thread fechada, Kleber em Cc). A separação por papel manteve as threads do Carlos fora do escopo do Kleber e classificou os bounces como limpeza de lista, não replies.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". O digest OpenAI é automatizado, mas contém status operacional útil (SC Brasil, CI) — vale considerar uma leitura resumida dele no próximo triaje em vez de descartá-lo por ser automação. Os bounces de outbound do Kleber (3 novos + 1 permanente) aparecem como threads com Kleber no remetente; um filtro explícito por `mailer-daemon` reduziria ruído.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T1000Z.md`; commit `chore(reply-followup): report 20261224T1000Z — exit 0, 0 ledger signals, 0 manual sends, 179 Gmail messages / 12 external threads read (0 Kleber replies)`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync for reply-followup 20261224T1000Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API. Addendum da janela final em commit separado `chore(reply-followup): addendum final window 20261224T1012Z`, com seu próprio SHA append + `chore(sync): tracker sync for reply-followup 20261224T1012Z` e novo push FF / four-way (sem amend).