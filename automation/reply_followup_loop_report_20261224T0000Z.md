# Reply-followup loop — 2026-12-24T0000Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T00:00:49.464351+00:00", "run_id": "20261224-000049", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Os registros manuais de reply têm `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como “não reply” (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas (todas `sent_found`/`already_replied_in_thread`/`bounce_thread_already_present`/`already_sent_ceo_reply`/sem status), `outreach_sent_history.jsonl` 1 linha (`send_blocked_analysis`), `ceo_outreach_ledger.jsonl` 19 linhas (17 `sent`, 2 sem status). Nenhum status de reply pendente; os três `already_sent_ceo_reply` são de 2026-07-12 e são duplicates evitados.

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -j --all --max 400 "newer_than:24h"` → **1173 mensagens**, `nextPageToken` vazio (sem truncamento em 400).
- Filtro por remetente: 675 internas (`ziontechgroup.com`), 163 com rótulo SENT, **498 externas não-SENT em 226 threads**.
- Triagem por thread com `gog gmail threads get <id> -p`, parse do header `Date` para UTC e ordenação por timestamp próprio (não pela ordem da lista, que não é cronológica e pode estar em offset do remetente).
- **64 threads** com ao menos uma mensagem externa não-self não-automática.
- **16 threads** cuja última mensagem é externa e não-automática.

## Ação manual

**0 envios.** Nenhuma das 16 threads externa-final exige resposta de Kleber sem decisão comercial/telefônica pendente; as demais são notificação, marketing, bounce, autoreply ou thread encerrada por Kleber/Carlos. O loop também enviou 0 (sem sinal de ledger).

Detalhe das 16:

| # | Thread / remetente | Última (UTC) | Leitura | Ação |
|---|---|---|---|---|
| 1 | BTX Systems — `1a264691f3666abc` | 22:22:46 “Ok, fico no aguardo!” | Kleber já enviou o parecer em 22:08:53Z (`1a2a4f2ecefe0884`, no ledger) e o cliente só confirma que aguarda. | Sem envio; parecer já enviado. |
| 2 | BTG Pactual — `1a2a3d41da710f39` | 21:32:26 “Funcionamento nos feriados de fim de ano” | Aviso de operações/feriados, 1 mensagem. | Sem ação. |
| 3 | AmbarTec — `1a21f0e4e2feb3a9` | 19:40:18 “Perfeito, muito obrigado…” | Kleber respondeu 19:30Z; cliente encerra disponibilidade para a etapa seguinte. | Sem envio; validação documental/tecnica segue. |
| 4 | Thomas Groves / v2jets — `1a25c4b97cee0252` | 18:05:26 follow-up de viagem | Prospecção de viagem, não lead de serviços/FE; follow-up de 09/12. | Sem reply. |
| 5 | Nicodemos / CLS — `1a2239c0dc35e8d9` | 17:56:06 `image.png` (99 KB) após o Carlos fechar em 13:31Z | Thread do Carlos (Kleber em Cc); imagem provavelmente proposta atualizada. | Carlos revisar e responder ou registrar encerrado. |
| 6 | Nadya / Sensitive Transportes — `1a267699c4065787` | 15:45:24 pede dados mínimos para a proposta de frete | Thread do Carlos (Kleber em Cc); Carlos pediu medidas/peso/valores/endereços e disse que não há autorização de coleta. | Carlos fornecer os dados; sem envio de Kleber. |
| 7 | Pamella Lopes / ScanSource — `1a2a3248d995b771` | 14:44:59 reply só com 8 imagens (tabela/quotes) | Thread do Carlos (Kleber em Cc); Karen enviou o SKU em 14:35Z. | Carlos revisar imagens e responder. |
| 8 | Alex do Homer — `1a2a323f4bf7c85e` | 13:42:50 “perdeu a live da Sophia Martins?” | Newsletter/convite, não assunto comercial. | Sem ação. |
| 9 | Elvis Martins / 2M Digital — `1a2a235b62d8e91f` | 13:07:00 “Boas festas” após o Carlos encerrar a consulta em 13:04Z | Thread do Carlos (Kleber em Cc); apenas saudação de fim de ano. | Sem envio; ack opcional do Carlos. |
| 10 | Primex Distribuidora — `1a255a1ccef449d8` | 12:32:20 “Force Line 636 sem disponibilidade e NHS 120V não atende 115V” | Thread do Carlos (Kleber em Cc); Carlos respondeu 12:26Z antes da mensagem final; falta fechamento/aceite do cliente. | Carlos/Commercial; sem envio de Kleber. |
| 11 | Restaurante Jangada — `1a2a2c2b02841c26` | 12:04:44 “Tem alguém especial na sua lista de Natal?” | Marketing de lista de Natal. | Sem ação. |
| 12 | Shriparna / HCLTech — `1a2652de1144f688` | 11:48:04 atualização interna: aguardando feedback do cliente, resposta prevista 1ª/2ª semana de jan/2027 | Kleber já pediu desculpas em 21/12 e disse que o deck está em revisão; a mensagem é status do fornecedor. | Sem envio; monitorar feedback do cliente. |
| 13 | Revista Empreende — `1a2a28f4c09ed157` | 11:00:29 newsletter | Newsletter. | Sem ação. |
| 14 | EngCabling — `1a2a28f2063071b5` | 11:00:17 “Obrigado por fazer parte do nosso 2026” | Marketing/agradecimento. | Sem ação. |
| 15 | duolingo — `1a2a1b45fe087dc8` | 07:01:21 promoção | Marketing. | Sem ação. |
| 16 | CLARO EMPRESAS — `1a2a17ece786dd03` | 06:02:47 “Sua empresa com mais autonomia…” | Marketing. | Sem ação. |

Demais mensagens do período: notificações GitHub (workflow/CI), Airbnb (reservas pessoais), Lanworks (procedimento de cotação), Portal de Compras Públicas (alerta/lead), Marbella (autoreply “recebido”), C&F (recesso/férias), Sigma/CBTEI/Aépio/SKID (autoreply), Info BR (notificação CRM), LinkedIn/TikTok/Google Play/Wikiloc/Veloe/Wincher (notificações), além de newsletters/promos. Nenhuma pede resposta de Kleber.

## Backlog (sem envio automático)

| # | Thread / remetente | Última mensagem | Por que não respondeu | Owner |
|---|---|---|---|---|
| 1 | BTX Systems — `1a264691f3666abc` | 22:22:46Z “Ok, fico no aguardo!” | Kleber já respondeu em 22:08Z com o parecer; cliente confirma aguardando. Sem terceiro envio. | Kleber (concluído) |
| 2 | AmbarTec — `1a21f0e4e2feb3a9` | 19:40:18Z “Perfeito, muito obrigado…” | Kleber respondeu 19:30Z; cliente encerra. Sem envio; validação documental/tecnica continua. | Kleber |
| 3 | HCLTech — `1a2652de1144f688` | 23/12 11:48Z (status interno: feedback do cliente previsto 1ª/2ª semana de jan/2027) | Atualização do fornecedor, não reply; Kleber já respondeu em 21/12. | Kleber/Carlos (monitorar) |
| 4 | Nadya Toledo / Sensitive Transportes — `1a267699c4065787` | 15:45:24Z pede dados mínimos para a proposta de frete | Thread do Carlos (Kleber em Cc). Carlos pediu medidas/peso/valor/endereços; falta o retorno com os dados. | Carlos |
| 5 | Pamella Lopes / ScanSource — `1a2a3248d995b771` | 14:44:59Z reply só com 8 imagens (tabela/quotes) | Thread do Carlos (Kleber em Cc). Karen enviou o SKU em 14:35Z; Carlos precisa revisar as imagens. | Carlos |
| 6 | Nicodemos / CLS — `1a2239c0dc35e8d9` | 17:56:06Z `image.png` (99 KB) após o Carlos fechar em 13:31Z | Thread do Carlos (Kleber em Cc). Imagem provavelmente proposta atualizada; Carlos revisar/responder ou registrar encerrado. | Carlos |
| 7 | Primex Distribuidora — `1a255a1ccef449d8` | 12:32:20Z: Force Line 636 sem disponibilidade e NHS 120V não atende 115V | Thread do Carlos (Kleber em Cc). Carlos respondeu 12:26Z antes da mensagem final; falta fechamento/aceite do cliente. | Carlos/Commercial |
| 8 | Elvis Martins / 2M Digital — `1a2a235b62d8e91f` | 13:07:00Z “Boas festas” após o Carlos encerrar a consulta em 13:04Z | Thread do Carlos (Kleber em Cc); apenas saudação. Sem envio; ack opcional do Carlos. | Carlos |
| 9 | BTG Pactual — `1a2a3d41da710f39` | 21:32:26Z aviso de feriados | Comunicado de operações/feriados, 1 mensagem; não é reply comercial. | — |
| 10 | Thomas Groves / v2jets — `1a25c4b97cee0252` | 18:05:26Z follow-up de viagem | Prospecção de viagem, não lead de serviços/FE; sem reply. | — |
| 11 | Alex do Homer — `1a2a323f4bf7c85e` | 13:42:50Z convite/newsletter | Não é assunto comercial. | — |
| 12 | Restaurante Jangada — `1a2a2c2b02841c26` | 12:04:44Z lista de Natal | Marketing. | — |
| 13 | Revista Empreende — `1a2a28f4c09ed157` | 11:00:29Z newsletter | Newsletter. | — |
| 14 | EngCabling — `1a2a28f2063071b5` | 11:00:17Z agradecimento de 2026 | Marketing. | — |
| 15 | duolingo — `1a2a1b45fe087dc8` | 07:01:21Z promoção | Marketing. | — |
| 16 | CLARO EMPRESAS — `1a2a17ece786dd03` | 06:02:47Z promoção | Marketing. | — |
| 17 | Notificações/marketing/autoreply (GitHub, Airbnb, Lanworks, Portal, Marbella, C&F, Sigma, CBTEI, Aépio, SKID, Info BR, LinkedIn, TikTok, Google Play, Wikiloc, Veloe, Wincher, LATAM, Riviera, Vodanet, Ingram, EMSD, ALOC, Itaú, Kenlo, Meta, Semrush, HeyGen, Geekflare, etc.) | variado | Automático/notificação/promoção/bounce; não são replies. Revisar só se houver pedido explícito. | — |

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens de thread: BTX 13 mensagens; AmbarTec 16; HCL 34; Nadya 4; Pamella 3; Nicodemos 10; Primex 12; Elvis 3; Calriz 4; Maqprint 3; Nielson 7; Agis 5; Casa do Nobreak 9; Edna 12; DEYSE 4; Rodrigo 3; FUNTEC 4; Abrahão 6; Deivid 7.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c` (sem alteração nesta execução); `git diff -- lead-crm/ceo_outreach_ledger.jsonl` vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- `git status --porcelain -- lead-crm/ceo_outreach_ledger.jsonl` vazio.
- Quatro-way antes do commit: local `d8286ac424` == origin `d8286ac424` == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `d8286ac424`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `Date` convertido para UTC evitou decidir por ordem de lista; as threads do Carlos foram identificadas como não-de-Kleber, e o BTX foi reconhecido como já respondido pelo parecer de 22:08Z.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como “0 sinais de ledger”, nunca como “0 respostas”. O ack/threads do Carlos continuam sem registro no ledger de Kleber — registrar como gap, sem duplicar envio.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0000Z.md`; commit `chore(reply-followup): report 20261224T0000Z — exit 0, 0 ledger signals, 0 manual sends, backlog 16 external-last threads`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync ...`; `git ls-remote` + push FF; checagem local == origin == ls-remote == API.