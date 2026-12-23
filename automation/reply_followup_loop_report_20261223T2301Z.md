# Reply-followup loop — 2026-12-23T2301Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-23T23:01:14.624216+00:00", "run_id": "20261223-230114", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Os registros manuais de reply têm `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como “não reply” (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -j --all --max 400 "newer_than:24h"` → **1191 mensagens**, `nextPageToken` vazio (sem truncamento em 400).
- Triagem completa: **219 threads** com ao menos uma mensagem não-SENT e não-self (inclui notificações internas de helpdesk e bots).
- Varredura candidata (excluindo remetentes automáticos): **104 threads** com mensagem não-self, **79 threads** com última mensagem externa.
- Das 79, a maioria é newsletter, promoção, bounce, notificação GitHub/Google/calendar ou thread interna de helpdesk. O triaje abriu as threads relevantes e checou o último mensagem por `internalDate`/Date header, não pela ordem da lista.

## Ação manual

1 envio manual (fora do loop, que enviou 0):

- Para: `a_malige@mans-network.de`
- Cc: `commercial@ziontechgroup.com`
- Assunto: `Re: Antwort: Anfrage | 4 x Brocade G610, 24 aktive FC-Ports`
- Thread: `1a2a29838a5872fb`
- Message ID: `1a2a52b6d5434d5a`
- Corpo: agradecimento pela resposta “leider nicht verfügbar”; registro de que os 4 Brocade G610 não estão disponíveis; aviso de checagem com outros fornecedores; sem condições comerciais, reserva ou compra.

Verificação em thread (`gog gmail threads get -j`): 3 mensagens, última `1a2a52b6d5434d5a`, To `a_malige@mans-network.de`, Cc `commercial@ziontechgroup.com`, `In-Reply-To` e `References` presentes.

Linha adicionada ao ledger `lead-crm/ceo_outreach_ledger.jsonl` com `status: "sent"`, `trigger: "inbound_reply"`, `source: "gog_gmail"`, `purpose: "reply_mans_unavailable_ack"`. Apendizagem binária com `\r\n`; `git diff --stat` = 1 insertion(+); CRLF preservado.

## Backlog (sem envio automático)

| # | Thread / remetente | Última mensagem | Por que não respondeu | Owner |
|---|---|---|---|---|
| 1 | BTX Systems — `1a264691f3666abc` | 22:22:46Z “Ok, fico no aguardo!” | Kleber já respondeu em 21:54Z (`1a2a4e61d4ffe09b`, ausente do ledger) e 22:08Z (`1a2a4f2ecefe0884`, no ledger); o cliente só confirma que aguarda. Sem terceiro envio. Kleber a revisar a minuta revisada quando estiver pronto. | Kleber |
| 2 | AmbarTec — `1a21f0e4e2feb3a9` | 19:40:18Z “Perfeito, muito obrigado…” | Kleber já respondeu em 19:30Z; o cliente apenas confirma disponibilidade para a etapa seguinte. Sem envio; validação documental/tecnica continua. | Kleber |
| 3 | HCLTech — `1a2652de1144f688` | 23/12 11:48Z (mensagem interna: aguardando feedback do cliente, resposta prevista 1ª/2ª semana de jan/2027) | Atualização interna do fornecedor, não reply para Kleber; sem envio. Monitorar feedback do cliente. | Kleber/Carlos |
| 4 | Nadya Toledo / Sensitive Transportes — `1a267699c4065787` | 15:45:24Z pede dados mínimos (CNPJ, medidas, peso, valor, endereços) para a proposta de frete | Thread do Carlos (Kleber em Cc). Carlos já enviou 15:30Z com 2 servidores HPE DL380 e disse que está validando; falta o retorno com os dados para a Nadya. | Carlos |
| 5 | Pamella Lopes / ScanSource — `1a2a3248d995b771` | 14:44:59Z reply só com 8 imagens (tabela/quotes) | Thread do Carlos (Kleber em Cc). Karen enviou o SKU em 14:35Z; a Pamella enviou imagens sem texto. Carlos precisa revisar as imagens e responder. | Carlos |
| 6 | Nicodemos / CLS — `1a2239c0dc35e8d9` | 17:56:06Z `image.png` (99.560 bytes) após o Carlos fechar em 16:31Z | Thread do Carlos (Kleber em Cc). A imagem provavelmente é a proposta atualizada; Carlos precisa revisar e responder ou registrar encerrado. | Carlos |
| 7 | Primex Distribuidora — `1a255a1ccef449d8` | 12:32:20Z: Force Line 636 sem disponibilidade e NHS 120V não atende 115V | Thread do Carlos (Kleber em Cc). O Carlos respondeu 12:26Z antes da mensagem final; falta um fechamento/aceite do cliente. | Carlos |
| 8 | Elvis Martins / 2M Digital — `1a2a235b62d8e91f` | 13:07:00Z “Boas festas” após o Carlos encerrar a consulta em 13:04Z | Thread do Carlos (Kleber em Cc); apenas saudação de fim de ano. Sem envio; opcional ack de Carlos. | Carlos |
| 9 | Eduardo Augusto Ferraz / Commercial Department @ Zion — `1a2a2dcf3935b1ca`, `1a2a2ce19c72ee2d`, `1a2a25a8d9aa0269`, `1a2a179a0cb8b5ea` | 18:10–18:18Z atualizações de orçamento/simulação/estoque para o Carlos | Threads internas do helpdesk @ Zion (destinatário `carlos@ziontechgroup.com`), não replies externos. Sem ação de Kleber. | Carlos/Commercial |
| 10 | BRA Customer Support / Schneider — `1a2a414b636033fd` | 18:05:49Z Case #128365864: autonomia 12m39s, garantia de baterias 12 meses, sem INMETRO | Thread interna para o Carlos; resposta técnica da Schneider. Sem ação de Kleber. | Carlos |
| 11 | Portal de Compras Públicas — `1a2a2ed849329692` | 12:43:21Z “Esclarecimentos/Impugnação” PE 17/2026 (10 SSDs SATA, subanexo I-B item 15 / Anexo IV item 26) | Pedido automático do portal para `commercial@`; diz “não responda”. Responder no processo/portal, não por e-mail. | Commercial/Compras Públicas |
| 12 | Portal de Compras Públicas — `1a2a2c2b02841c26` | 11:56:37Z alerta “20 oportunidades” | Alerta automatizado/lead generation; não é reply. Revisar lista de lead no portal/CRM. | Comercial |
| 13 | Hemmersbach — `1a2a2b498e353de8` | 11:41:11Z lembrete para assinar “Zion Comercio E Servicos De Informatica Ltda BC 09.12.2026” | Lembrete automatizado de partner management; sem reply. Verificar status do acordo/assinatura. | Parcerias/Commercial |
| 14 | Thomas Groves / v2jets — `1a25c4b97cee0252` | 18:05:26Z follow-up de viagem | Prospecção de viagem, não lead de serviços/FE da Zion; sem reply. | — |
| 15 | Lanworks — `1a2a2db2c9af084c` | 12:23:21Z procedimento de cotação | Auto-resposta/processo comercial, não reply. Sem ação. | — |
| 16 | Sigma — 12:36:29Z | Resposta automática sobre recesso coletivo 22/12–03/01/2027 | Autoreply; sem ação. | — |
| 17 | C&F Plásticos — 10:44:22Z | Comunicado de férias coletivas | Comunicado automatizado; sem ação. | — |
| 18 | Airbnb (2 fios) | 16:15/17:16Z reservas pessoais | Mensagens de reserva pessoal, não negócio da Zion; sem ação. | — |
| 19 | Newsletters/promos/bounces (LATAM, BTG Pactual, Riviera, Vodanet, Ingram, EMSD, ALOC, Itaú, Kenlo, Meta, Semrush, HeyGen, Geekflare, TikTok, Airbnb review, etc.) | variado | Automático/marketing/bounce; sem ação. | — |

## Verificação

- Thread Mans: 3 mensagens; última `1a2a52b6d5434d5a`; To/Cc e `In-Reply-To`/`References` confirmados.
- Contagens de thread: BTX 13 mensagens; AmbarTec 16; HCL 34; Nadya 4; Pamella 3; Nicodemos 10; Primex 12; Elvis 3.
- Ledger: 19 linhas; SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`; `grep -c followup_sent` = 0 por desenho (envio manual é `status: "sent"`, não `followup_sent`).
- `git diff -- lead-crm/ceo_outreach_ledger.jsonl` = 1 insertion(+), CRLF preservado.
- Loop: exit 0, `reply_signals_found: 0`, `send_attempted: 0`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente pegou o fio Mans-network que o loop não via; a checagem por `internalDate`/Date header evitou decidir por ordem de lista.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como “0 sinais de ledger”, nunca como “0 respostas”. O ack BTX de 21:54Z ficou fora do ledger — registrar como gap, sem duplicar envio.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório + ledger no commit `chore(reply-followup): report 20261223T2301Z`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync ...`; `git ls-remote` + push FF; checagem local == origin == ls-remote == API.