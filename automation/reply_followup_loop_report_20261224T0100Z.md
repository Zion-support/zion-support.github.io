# Reply-followup loop — 2026-12-24T0100Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T01:00:54.930534+00:00", "run_id": "20261224-010054", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Os registros manuais de reply têm `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como “não reply” (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução:

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis`.
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envios manuais usam `status: "sent"`, não `followup_sent`).

SHA256 dos três (sem alteração nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list --all -j --max 500 "newer_than:24h"` → **1146 mensagens**, `nextPageToken` vazio (sem truncamento em 400).
- Filtro por remetente: 237 threads externas não-Zion e não-SENT.
- Cada thread lida com `gog gmail threads get -a kleber@ziontechgroup.com -j <id>`; parse do header `Date` para UTC e ordenação pelo timestamp próprio (não pela ordem da lista, que não é cronológica e pode carregar o offset do remetente).
- **18 threads** com última mensagem externa e não-automática foram revisadas individualmente (lista abaixo).
- **0 envios manuais.** Nenhuma das 18 exige resposta de Kleber sem decisão comercial/telefônica pendente; as demais são notificação, marketing, bounce, autoreply, ack ou thread encerrada por Kleber/Carlos.

Detalhe das 18 (ordem decrescente por UTC):

| # | Thread / remetente | Última (UTC) | Leitura | Ação / owner |
|---|---|---|---|---|
| 1 | BTX Systems — `1a264691f3666abc` | 22:22:46 “Ok, fico no aguardo!” | Kleber já enviou o parecer em 22:08:53Z (`1a2a4f2ecefe0884`, no ledger) e o cliente só confirma que aguarda. | Sem envio; parecer já enviado. Kleber (concluído). |
| 2 | BTG Pactual — `1a2a4d1deb8331d6` | 21:32:26 “Funcionamento nos feriados de fim de ano” | Aviso de operações/feriados, 1 mensagem. | Sem ação. |
| 3 | AmbarTec — `1a21f0e4e2feb3a9` | 19:40:18 “Perfeito, muito obrigado…” | Kleber respondeu 19:30Z; cliente encerra disponibilidade para a etapa seguinte. | Sem envio; validação documental/técnica segue. Kleber. |
| 4 | Baccarelli / Ingram Micro — `1a2a45b84fc3af40` | 19:22 “Estoque HP Poly 23.12.2026 + Promoções!” | Promoção/estoque, 1 mensagem. | Sem ação (marketing). |
| 5 | ALOC — `1a2a4472b65e6c86` | 19:00 “Boas Festas: conte com a ALOC no próximo ano!” | Saudação/promoção, 1 mensagem. | Sem ação (marketing). |
| 6 | Thomas Groves / v2jets — `1a25c4b97cee0252` | 18:05:26 follow-up de viagem | Prospecção de viagem, não lead de serviços/FE; follow-up de 09/12. | Sem reply. |
| 7 | Nicodemos / CLS — `1a2239c0dc35e8d9` | 17:56:06 `image.png` (99 KB) após o Carlos fechar em 13:31Z | Thread do Carlos (Kleber em Cc); imagem provavelmente proposta atualizada. | Carlos revisar e responder ou registrar encerrado. |
| 8 | Nadya / Sensitive Transportes — `1a267699c4065787` | 15:45:24 pede dados mínimos para a proposta de frete | Thread do Carlos (Kleber em Cc); Carlos pediu medidas/peso/valores/endereços e disse que não há autorização de coleta. | Carlos fornecer os dados; sem envio de Kleber. |
| 9 | Pamella Lopes / ScanSource — `1a2a3248d995b771` | 14:44:59 reply só com 8 imagens (tabela/quotes) | Thread do Carlos (Kleber em Cc); Karen enviou o SKU em 14:35Z. | Carlos revisar imagens e responder. |
| 10 | Compras Waiken — `1a2a35ca8768175a` | 14:44 “Comunicado WAIKEN - Reforma Tributária” | Comunicado de reforma tributária, 1 mensagem. | Sem ação. |
| 11 | Alexandre Tili / OutMarketing — `1a2a342719f23028` | 14:16 “📊 7 leituras de 2026 para quem vende B2B” | Artigo/newsletter, 2 mensagens. | Sem ação (marketing). |
| 12 | Alex do Homer — `1a2a323f4bf7c85e` | 13:42:50 “perdeu a live da Sophia Martins?” | Newsletter/convite, 1 mensagem. | Sem ação. |
| 13 | Elvis Martins / 2M Digital — `1a2a235b62d8e91f` | 13:07:00 “Boas festas” após o Carlos encerrar a consulta em 13:04Z | Thread do Carlos (Kleber em Cc); apenas saudação de fim de ano. | Sem envio; ack opcional do Carlos. |
| 14 | AmbarTec — `1a2a302a90906302` | 13:06 “✨ Boas Festas e um 2027 de grandes conquistas” | Marketing de fim de ano, 1 mensagem. | Sem ação. |
| 15 | Primex Distribuidora — `1a255a1ccef449d8` | 12:32:20 “Force Line 636 sem disponibilidade e NHS 120V não atende 115V” | Thread do Carlos (Kleber em Cc); Carlos respondeu 12:26Z antes da mensagem final; falta fechamento/aceite do cliente. | Carlos/Commercial; sem envio de Kleber. |
| 16 | Shriparna / HCLTech — `1a2652de1144f688` | 11:48:04 atualização interna: aguardando feedback do cliente, resposta prevista 1ª/2ª semana de jan/2027 | Kleber já pediu desculpas em 21/12 e disse que o deck está em revisão; a mensagem é status do fornecedor. | Sem envio; monitorar feedback do cliente. Kleber/Carlos. |
| 17 | Hemmersbach Partner Management — `1a2a2b498e353de8` | 11:41 “reminder to sign Zion Comercio E Servicos De Informatica Ltda BC 09.12.2026” | Lembrete de assinatura digital (DocuSign), 1 mensagem. | Ação administrativa: Kleber abrir e assinar; não é reply por e-mail. |
| 18 | C&F Plásticos — `1a2a2808cbe28903` | 10:44 “FERIAS COLETIVAS… recesso 16/12 a 05/01/2027” | Auto-reply de recesso/férias, 1 mensagem. | Sem ação. |

Demais mensagens do período: notificações GitHub (workflow/CI), Airbnb (reservas pessoais), Lanworks (procedimento de cotação), Portal de Compras Públicas (alerta/lead), Marbella (autoreply “recebido”), C&F (recesso/férias), Sigma/CBTEI/Aépio/SKID (autoreply), Info BR (notificação CRM), LinkedIn/TikTok/Google Play/Wikiloc/Veloe/Wincher (notificações), além de newsletters/promos e bounces. Nenhuma pede resposta de Kleber. Há também um `Delivery Status Notification (Delay)` de 00:10Z para `contato@astralcloud.com.br` (entrega em retry, sem ação de reply).

## Backlog (sem envio automático)

| # | Thread / remetente | Última mensagem | Por que não respondeu | Owner |
|---|---|---|---|---|
| 1 | BTX Systems — `1a264691f3666abc` | 22:22:46Z “Ok, fico no aguardo!” | Kleber já respondeu em 22:08Z com o parecer; cliente confirma aguardando. Sem terceiro envio. | Kleber (concluído) |
| 2 | BTG Pactual — `1a2a4d1deb8331d6` | 21:32:26Z aviso de feriados | Comunicado de operações/feriados, 1 mensagem; não é reply comercial. | — |
| 3 | AmbarTec — `1a21f0e4e2feb3a9` | 19:40:18Z “Perfeito, muito obrigado…” | Kleber respondeu 19:30Z; cliente encerra. Sem envio; validação documental/técnica continua. | Kleber |
| 4 | Baccarelli / Ingram Micro — `1a2a45b84fc3af40` | 19:22Z promoção/estoque | Marketing, 1 mensagem. | — |
| 5 | ALOC — `1a2a4472b65e6c86` | 19:00Z saudação/promoção | Marketing, 1 mensagem. | — |
| 6 | Thomas Groves / v2jets — `1a25c4b97cee0252` | 18:05:26Z follow-up de viagem | Prospecção de viagem, não lead de serviços/FE; sem reply. | — |
| 7 | Nicodemos / CLS — `1a2239c0dc35e8d9` | 17:56:06Z `image.png` (99 KB) após o Carlos fechar em 13:31Z | Thread do Carlos (Kleber em Cc). Imagem provavelmente proposta atualizada; Carlos revisar/responder ou registrar encerrado. | Carlos |
| 8 | Nadya Toledo / Sensitive Transportes — `1a267699c4065787` | 15:45:24Z pede dados mínimos para a proposta de frete | Thread do Carlos (Kleber em Cc). Carlos pediu medidas/peso/valor/endereços; falta o retorno com os dados. | Carlos |
| 9 | Pamella Lopes / ScanSource — `1a2a3248d995b771` | 14:44:59Z reply só com 8 imagens (tabela/quotes) | Thread do Carlos (Kleber em Cc). Karen enviou o SKU em 14:35Z; Carlos precisa revisar as imagens. | Carlos |
| 10 | Compras Waiken — `1a2a35ca8768175a` | 14:44Z comunicado de reforma tributária | Comunicado institucional, 1 mensagem. | — |
| 11 | Alexandre Tili / OutMarketing — `1a2a342719f23028` | 14:16Z artigo/newsletter | Marketing, 2 mensagens. | — |
| 12 | Alex do Homer — `1a2a323f4bf7c85e` | 13:42:50Z convite/newsletter | Não é assunto comercial. | — |
| 13 | Elvis Martins / 2M Digital — `1a2a235b62d8e91f` | 13:07:00Z “Boas festas” após o Carlos encerrar a consulta em 13:04Z | Thread do Carlos (Kleber em Cc); apenas saudação. Sem envio; ack opcional do Carlos. | Carlos |
| 14 | AmbarTec — `1a2a302a90906302` | 13:06Z marketing de fim de ano | Marketing, 1 mensagem. | — |
| 15 | Primex Distribuidora — `1a255a1ccef449d8` | 12:32:20Z: Force Line 636 sem disponibilidade e NHS 120V não atende 115V | Thread do Carlos (Kleber em Cc). Carlos respondeu 12:26Z antes da mensagem final; falta fechamento/aceite do cliente. | Carlos/Commercial |
| 16 | Shriparna / HCLTech — `1a2652de1144f688` | 23/12 11:48Z (status interno: feedback do cliente previsto 1ª/2ª semana de jan/2027) | Atualização do fornecedor, não reply; Kleber já respondeu em 21/12. | Kleber/Carlos (monitorar) |
| 17 | Hemmersbach Partner Management — `1a2a2b498e353de8` | 11:41Z lembrete de assinatura digital | Ação administrativa pendente (assinatura do contrato BC 09.12.2026), não reply por e-mail. | Kleber |
| 18 | C&F Plásticos — `1a2a2808cbe28903` | 10:44Z recesso/férias | Auto-reply de recesso, 1 mensagem. | — |

As demais 219 threads externas não estão nesse conjunto: última mensagem de Kleber/Carlos (thread encerrada por nós), notificação automática/bounce, marketing, ou thread interna. Nenhuma pede resposta de Kleber.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens de thread: BTX 13; AmbarTec 16; HCL 34; Nadya 4; Pamella 3; Nicodemos 10; Primex 12; Elvis 3; BTG 1; Thomas 2; Baccarelli 1; ALOC 1; Waiken 1; Alexandre 2; Homer 1; AmbarTec (holiday) 1; Hemmersbach 1; C&F 1.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff -- <os três>` vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- `git status --porcelain -- lead-crm/ceo_outreach_ledger.jsonl` vazio.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `69405ee837` == origin `69405ee837` == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `69405ee837`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `Date` convertido para UTC evitou decidir por ordem de lista; as threads do Carlos foram identificadas como não-de-Kleber, e BTX/AmbarTec/Nicodemos/Primex/Elvis foram reconhecidos como já encerrados por outbound de Kleber/Carlos. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como “0 sinais de ledger”, nunca como “0 respostas”. Os acks/threads do Carlos continuam sem registro no ledger de Kleber — registrar como gap, sem duplicar envio. O lembrete de assinatura Hemmersbach é ação administrativa, não reply; ficou no backlog para ação manual.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0100Z.md`; commit `chore(reply-followup): report 20261224T0100Z — exit 0, 0 ledger signals, 0 manual sends, backlog 18 external-last threads`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync ...`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.