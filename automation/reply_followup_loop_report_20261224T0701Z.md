# Reply-followup loop — 2026-12-24T0701Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T07:00:54.584321+00:00", "run_id": "20261224-070054", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Registros manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução (nenhum alterado; hashes idênticos aos do relatório 0601Z):

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envio manual usa `status: "sent"`). Última linha 2026-12-23T23:10:30Z (reply Mans/Brocade).

SHA256 dos três (sem alteração nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

`git diff` nos três vazio; `git status --porcelain` nesses caminhos vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -a kleber@ziontechgroup.com -j --all "newer_than:24h"` → **1042 mensagens** (157 SENT, 885 inbound, 1 DRAFT), `nextPageToken` vazio (sem truncamento em 400).
- Leitura por `threads get -j` nas **675 threads** da janela, ordenadas por `internalDate` (UTC), não pela `date` da lista (que carrega o offset do remetente).
- Classificação da última mensagem de cada thread (675): 482 internas (`ziontechgroup.com`); 114 notificações GitHub; 40 Kleber-To não-auto; 14 bounces/mailer; 14 newsletters/assuntos automáticos; 5 para Carlos/commercial não-auto; 3 notificações OpenAI; 3 externas não-auto outras. Soma 675.
- As 40 Kleber-To não-auto se dividem em: 6 humanos/comerciais/admin (BTX, AmbarTec, Thomas Groves, HCLTech, Hemmersbach, Elton Dias) + 1 autoresponse (C&F) + 2 reservas pessoais (Airbnb) + 31 marketing/newsletters/alertas de ferramentas.
- Delta vs 0601Z: nenhum inbound Kleber-direto novo entre 05:50Z e 07:01Z. A única mensagem nova é o `[Task Update]` do ChatGPT em 07:01Z (automática, não reply). Os 6 itens Kleber-direto humanos/comerciais permanecem os mesmos.

### Kleber direto (To) — itens humanos/comerciais

| # | Thread / remetente | Última (UTC) | Leitura / ação / owner |
|---|---|---|---|
| 1 | `1a2652de1144f688` — Shriparna / HCLTech (34 msgs) | 2026-12-23 11:48 | Notificação interna do fornecedor: aguardando feedback do cliente (previsão 1ª/2ª semana de jan/2027). Kleber já deu status em 21–22/12. Monitorar; sem envio. Backlog. |
| 2 | `1a2a2b498e353de8` — Hemmersbach Partner Management | 2026-12-23 11:41 | Lembrete de assinatura digital (Zoko Sign) para "Zion Comércio e Serviços de Informática Ltda BC 09.12.2026"; **ação administrativa do Kleber**, não reply. Backlog/ação. |
| 3 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets (2 msgs) | 2026-12-23 18:05 | Prospecção fria de aviação executiva (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. Backlog (sem resposta). |
| 4 | `1a21f0e4e2feb3a9` — AmbarTec (16 msgs) | 2026-12-23 19:40 | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada pela disponibilidade para a etapa seguinte. Sem envio. |
| 5 | `1a264691f3666abc` — BTX Systems (13 msgs) | 2026-12-23 22:22 | Cliente "Ok, fico no aguardo!" após o parecer de Kleber 22:08Z; análise da minuta revisada pendente do Kleber. Sem terceiro envio; parecer interno (não reply). Backlog. |
| 6 | `1a2a44a90e240111` — Elton Dias / EMSD | 2026-12-23 19:04 | "Feliz Natal" para Carlos, Fernanda e Kleber; saudação, sem ação. |
| 7 | `1a2a2808cbe28903` — C&F Plásticos | 2026-12-23 10:44 | Autoresponse de recesso (16/12–05/01/2027); sem reply. |

As demais ~33 Kleber-To são marketing/newsletter/promo/notificação/recibo/pessoal/alerta de ferramenta (Google Search Console, Google Calendar, LinkedIn, Google Play, Wikiloc, TikTok Shop, Semrush etc.) — sem ação de reply.

### Carlos/Cc-only (não é do Kleber)

| Thread / remetente | Última (UTC) | Leitura / owner |
|---|---|---|
| `1a2239c0dc35e8d9` — Nicodemos / CLS (10 msgs) | 2026-12-23 17:56 | Thread do Carlos: Carlos fechou em 16:31Z ("sem demanda ativa"); Nicodemos responde "Certo Carlos, seguimos à disposição". Encerrado; Kleber em Cc. **Carlos.** |
| `1a267699c4065787` — Nadya / Sensitive (4 msgs) | 2026-12-23 15:45 | Thread do Carlos: Nadya pede dados para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| `1a2a3248d995b771` — Pamella / ScanSource (3 msgs) | 2026-12-23 14:44 | Thread do Carlos: cotação SQL Server 2025 em imagem (R$ 128.542,72, válida até 31/12); Carlos precisa revisar e responder. **Carlos/Commercial.** |
| `1a2a235b62d8e91f` — Elvis / 2M Digital (3 msgs) | 2026-12-23 13:07 | Thread do Carlos: Carlos encerrou em 13:04Z; Elvis só desejou boas festas. **Carlos/Commercial**; sem envio. |
| `1a255a1ccef449d8` — Primex (12 msgs) | 2026-12-23 12:32 | Thread do Carlos: proposta de nobreak NHS vs. Force Line; Carlos avaliando. **Carlos/Commercial.** |

### Anomalias de entrega (bounces) — incluídas nas contagens

14 threads de `Mail Delivery System`/`MAILER-DAEMON` (Skymail, Montes Claros, Google etc.) são bounces/delays de envios anteriores — não são replies e não geram ação; limpeza de lista.

## Backlog (sem envio automático)

Nenhuma das 40 Kleber-To não-auto foi respondida automaticamente. Ações que exigem humano:

1. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no Zoko Sign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
2. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
3. **BTX (`1a264691f3666abc`)** — Kleber deve enviar o parecer interno sobre a minuta revisada (não é reply); não reenviar mensagem ao cliente.
4. **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Elvis/2M (`1a2a235b62d8e91f`)** e **Primex (`1a255a1ccef449d8`)** — threads do Carlos (Kleber em Cc ou ausente); Carlos/Commercial revisar e responder. Não são do Kleber.
5. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria de aviação; não entra no funil de serviços/FE; sem resposta.
6. **Elton Dias (`1a2a44a90e240111`)** — saudação de Natal; sem ação.
7. **C&F (`1a2a2808cbe28903`)** — autoresponse de recesso; sem ação.
8. **Google Search Console (`1a2a5d9cb6bf7e3d`)** — alerta de indexação (duplicate without user-selected canonical); follow-up técnico/SEO, não reply; tratar na tarefa de SEO.
9. As demais ~31 Kleber-To são marketing/newsletters/alertas de ferramentas e não pedem resposta.

As 14 bounces e as 14 newsletters/assuntos automáticos são limpeza de lista, não replies.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1042 mensagens / 675 threads / 885 inbound / 40 Kleber-To não-auto / 0 envios manuais.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff` nos três vazio; `grep -c followup_sent` = 0.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `5fa4151ac7fc9d7bd2110dda05d3a57ecb3350b5` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `5fa4151ac7fc9d7bd2110dda05d3a57ecb3350b5`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; a classificação por papel separou Kleber-To de threads do Carlos (Pamella, Nicodemos, Nadya, Elvis, Primex) e reconheceu AmbarTec/BTX como encerradas por outbound, HCLTech como nota interna do fornecedor, Hemmersbach como ação administrativa e C&F/Elton como autoresponse/saudação. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". A filtragem de automação por domínio/assunto/categoria é necessária — sem ela, ~482 mensagens internas e ~117 notificações GitHub/OpenAI dominariam a lista. O `date` da lista carrega o offset do remetente e não é cronológico; o uso de `internalDate` corrigiu a ordenação. Os bounces são limpeza de lista, não replies. Thomas Groves é prospecção fria, não lead.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0701Z.md`; commit `chore(reply-followup): report 20261224T0701Z — exit 0, 0 ledger signals, 0 manual sends, 40 Kleber-To non-auto threads (0 Kleber replies)`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync for reply-followup 20261224T0701Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.