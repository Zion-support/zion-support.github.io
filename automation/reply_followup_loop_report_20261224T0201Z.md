# Reply-followup loop — 2026-12-24T0201Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T02:01:07.795994+00:00", "run_id": "20261224-020107", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Os registros manuais de reply têm `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução (nenhuma alteração):

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis`.
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envios manuais usam `status: "sent"`, não `followup_sent`).

SHA256 dos três (sem alteração nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -a kleber@ziontechgroup.com -j --all "newer_than:24h"` → **1132 mensagens**, 725 threads, `nextPageToken` vazio (sem truncamento em 400).
- Filtro por remetente: **90 threads** com ao menos 1 mensagem externa não-Zion e não-SENT.
- **12** dessas são notificações de entrega/bounce: 10 com assunto automático (`Delivery Status Notification`, `Undelivered Mail...`, `Mail delivery failed`) que ficam fora do conjunto de revisão, e 2 com assunto não casado (`Falha ao enviar este e-mail`, `Undelivered Mail Returned to Sender`), revisadas como auto no backlog.
- Do restante, 80 threads aparecem com última mensagem externa pela `date` da lista. A leitura por `threads get` + `internalDate` (UTC) mostra **61 com última mensagem externa** e **19 com última mensagem interna** (nossos envios de Kleber/Carlos). As 19 foram descartadas como "encerradas por nós" — a `date` da lista carrega o offset do remetente e não é cronológica (pitfall conhecido).
- As 61 threads externas últimas foram lidas individualmente (`threads get -j`, headers `From/To/Cc/Subject` e body). **0 envios manuais.** Nenhuma exige resposta de Kleber sem decisão comercial/telefônica pendente; as demais são marketing, notificação, autoreply, bounce, thread encerrada por Kleber/Carlos ou thread do Carlos.
- Nenhuma mensagem manual foi enviada nesta execução, portanto não há linha nova em `ceo_outreach_ledger.jsonl` e nenhum `message_id` para registrar.

Detalhe das 61 threads externas últimas (ordem crescente por UTC; categorias: marketing, auto, notice, carlos, personal, kleber_closed, admin, monitor, lead, carlos_closed, cold):

| # | Thread / remetente | Última (UTC) | Categoria | Leitura / ação / owner |
|---|---|---|---|---|
| 1 | `1a2a2fcde2e3c66f` — MonetizeMore Insider | 2026-12-22 17:01 | marketing | Newsletter; sem ação. |
| 2 | `1a2a0cbc8a596d83` — Wincher | 2026-12-23 02:47 | auto | Relatório diário de ranking; notificação. |
| 3 | `1a2a11e77b3a274c` — HuskyVoiceAI | 2026-12-23 04:17 | marketing | Newsletter; sem ação. |
| 4 | `1a2a14dc39a6bb70` — BR Compressores | 2026-12-23 05:09 | notice | Recesso de fim de ano; sem ação. |
| 5 | `1a2a17ece786dd03` — Claro Empresas | 2026-12-23 06:02 | marketing | Promoção; sem ação. |
| 6 | `1a2a17e6e6a7c268` — pH Científica | 2026-12-23 06:02 | notice | Férias coletivas; sem ação. |
| 7 | `1a2a1b45fe087dc8` — Duolingo | 2026-12-23 07:01 | marketing | Marketing; sem ação. |
| 8 | `1a2a1d59116bf54d` — TikTok Shop | 2026-12-23 07:37 | marketing | Promoção; sem ação. |
| 9 | `1a2a1d66013b5284` — CBTEI | 2026-12-23 07:38 | auto | Resposta automática de férias (21/12/2026–03/01/2027). |
| 10 | `1a2a1d65b7caa483` — Aépio | 2026-12-23 07:38 | auto | Resposta automática; sem ação. |
| 11 | `1a2a1ec79e800a9a` — Skymail | 2026-12-23 08:02 | auto | Bounce de grupo; sem ação. |
| 12 | `1a2a1fb33666fbb8` — TikTok Shop | 2026-12-23 08:18 | marketing | Promoção; sem ação. |
| 13 | `1a2a1faf757bd88a` — Marbella | 2026-12-23 08:18 | auto | Autoreply de recebimento; sem ação. |
| 14 | `1a2a24a4ae28807a` — Channel Insider | 2026-12-23 09:45 | marketing | Newsletter; sem ação. |
| 15 | `1a2a2808cbe28903` — C&F Plásticos | 2026-12-23 10:44 | notice | Recesso/férias (16/12–05/01/2027); sem ação. |
| 16 | `1a2a28f4c09ed157` — Revista Empreende | 2026-12-23 11:00 | marketing | Newsletter; sem ação. |
| 17 | `1a2a28f2063071b5` — EngCabling | 2026-12-23 11:00 | marketing | Agradecimento/anúncio de fim de ano; sem assunto comercial. |
| 18 | `1a2a2b498e353de8` — Hemmersbach | 2026-12-23 11:41 | admin | Lembrete de assinatura digital (DocuSign) do contrato BC 09.12.2026; **ação administrativa do Kleber**, não reply. |
| 19 | `1a2652de1144f688` — Shriparna / HCLTech | 2026-12-23 11:48 | monitor | Atualização do fornecedor: aguardando feedback do cliente; resposta prevista 1ª/2ª semana de jan/2027. Kleber já deu status em 21/12; monitorar. |
| 20 | `1a2a2c2b02841c26` — Portal de Compras Públicas | 2026-12-23 11:56 | lead | Alerta de licitações (lead, não reply); sem ação de resposta. |
| 21 | `1a2a2ca1e0fca795` — Restaurante Jangada | 2026-12-23 12:04 | marketing | Promoção de Natal; sem ação. |
| 22 | `1a2a2db2c9af084c` — Lanworks | 2026-12-23 12:23 | notice | Procedimento de cotação (consumidor PJ; não revende); orientação institucional. |
| 23 | `1a255a1ccef449d8` — Primex | 2026-12-23 12:32 | carlos | Thread do Carlos: Force Line 636 indisponível e NHS 120V não atende 115V; falta fechamento/aceite. **Carlos/Commercial.** |
| 24 | `1a2a2e739a101c56` — Sigma | 2026-12-23 12:36 | auto | Resposta automática de recesso coletivo (22/12–03/01/2027). |
| 25 | `1a2a2e87029622e5` — Montes Claros/MG | 2026-12-23 12:37 | auto | Undeliverable mail; sem ação. |
| 26 | `1a2a2f1f25c2aca1` — Wikiloc | 2026-12-23 12:48 | auto | Renovação de assinatura; notificação. |
| 27 | `1a2a302a90906302` — AmbarTec | 2026-12-23 13:06 | marketing | Marketing de fim de ano; sem ação. |
| 28 | `1a2a235b62d8e91f` — Elvis / 2M Digital | 2026-12-23 13:07 | carlos_closed | Carlos encerrou a consulta em 13:04Z; Elvis só desejou boas festas. Sem envio; ack opcional do Carlos. |
| 29 | `1a2a3042392ad8a6` — Geekflare | 2026-12-23 13:08 | marketing | Newsletter; sem ação. |
| 30 | `1a2a31d7813914c8` — Semrush | 2026-12-23 13:35 | marketing | Position Tracking update; sem ação. |
| 31 | `1a2a323f4bf7c85e` — Alex do Homer | 2026-12-23 13:42 | marketing | Newsletter/convite; sem ação. |
| 32 | `1a2a32750ba47497` — HeyGen | 2026-12-23 13:46 | marketing | Lançamento/produto; sem ação. |
| 33 | `1a2a339e8d36a5cf` — Veloe | 2026-12-23 14:06 | auto | Alerta de mensagens falsas; notificação. |
| 34 | `1a2a3429920a0cd4` — TikTok Shop | 2026-12-23 14:16 | marketing | Promoção; sem ação. |
| 35 | `1a2a342719f23028` — Alexandre Tili / OutMarketing | 2026-12-23 14:16 | marketing | Artigo/newsletter; sem ação. |
| 36 | `1a2a3248d995b771` — Pamella / ScanSource | 2026-12-23 14:44 | carlos | Thread do Carlos: cotação SQL Server em 8 imagens; Carlos precisa revisar e responder. **Carlos.** |
| 37 | `1a2a35ca8768175a` — Compras Waiken | 2026-12-23 14:44 | notice | Comunicado de Reforma Tributária; sem ação. |
| 38 | `1a2a36c5302cfc3a` — Lineup | 2026-12-23 15:01 | auto | Newsletter/automático; sem ação. |
| 39 | `1a2a384ca545ea7f` — Samsung | 2026-12-23 15:28 | marketing | Renovação/promoção; sem ação. |
| 40 | `1a267699c4065787` — Nadya / Sensitive | 2026-12-23 15:45 | carlos | Thread do Carlos: Nadya pede dados mínimos para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| 41 | `1a2a3afc7be70688` — Airbnb (Bertioga) | 2026-12-23 16:15 | personal | Reserva pessoal; sem ação comercial. |
| 42 | `1a2a36132160f138` — Airbnb (Riviera) | 2026-12-23 17:16 | personal | Reserva pessoal; sem ação comercial. |
| 43 | `1a2a3e951ccb59f5` — Bradesco Principal | 2026-12-23 17:18 | marketing | Promoção patrimonial; sem ação. |
| 44 | `1a2239c0dc35e8d9` — Nicodemos / CLS | 2026-12-23 17:56 | carlos | Thread do Carlos: Nicodemos envia `image.png` após o Carlos fechar em 13:31Z; Carlos revisar/responder ou registrar encerrado. **Carlos.** |
| 45 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets | 2026-12-23 18:05 | cold | Prospecção de viagem (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. |
| 46 | `1a2a42099921e78e` — Meta | 2026-12-23 18:18 | marketing | Promoção; sem ação. |
| 47 | `1a2a4472b65e6c86` — ALOC | 2026-12-23 19:00 | marketing | Saudação/promoção; sem ação. |
| 48 | `1a2a4473aa51529d` — Itaú Comunicaciones | 2026-12-23 19:01 | notice | Horários do Itaú Link Empresa em 24/31/12; sem ação. |
| 49 | `1a2a44a90e240111` — EMSD | 2026-12-23 19:04 | notice | Saudação de fim de ano; sem ação. |
| 50 | `1a2a45736399d84a` — Kenlo | 2026-12-23 19:18 | marketing | Promoção; sem ação. |
| 51 | `1a2a45b84fc3af40` — Baccarelli / Ingram Micro | 2026-12-23 19:22 | marketing | Estoque/promoção; sem ação. |
| 52 | `1a2a45b1e985b499` — TikTok | 2026-12-23 19:22 | auto | Notificação de curtida; sem ação. |
| 53 | `1a2a45b70e8c4427` — Airbnb (review) | 2026-12-23 19:23 | auto | Pedido de avaliação; notificação. |
| 54 | `1a2a461b82bc4874` — Vodanet | 2026-12-23 19:29 | marketing | Happy Holidays; sem ação. |
| 55 | `1a21f0e4e2feb3a9` — AmbarTec | 2026-12-23 19:40 | kleber_closed | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada pela disponibilidade para a etapa seguinte. Sem envio. |
| 56 | `1a2a46f0a6b64a03` — Associação dos Amigos da Riviera | 2026-12-23 19:44 | marketing | Informativo semanal; sem ação. |
| 57 | `1a2a4d1deb8331d6` — BTG Pactual | 2026-12-23 21:32 | notice | Funcionamento em feriados; sem ação. |
| 58 | `1a2a4dc3d688aed9` — Mt. Hood Meadows | 2026-12-23 21:42 | notice | Horas/música/NYE; sem ação. |
| 59 | `1a264691f3666abc` — BTX Systems | 2026-12-23 22:22 | kleber_closed | Cliente aguarda após o parecer de Kleber 22:08Z; sem terceiro envio. Parecer já enviado. |
| 60 | `1a2a519ad551abbd` — LATAM Pass | 2026-12-23 22:50 | marketing | Promoção; sem ação. |
| 61 | `1a2a571df75d4819` — ChatGPT | 2026-12-24 00:27 | auto | Notificação/produto; sem ação. |

Resumo por categoria: marketing 26, auto 13, notice 9, carlos 4, personal 2, kleber_closed 2, admin 1, monitor 1, lead 1, carlos_closed 1, cold 1 — total 61.

### Threads com última mensagem interna (19) — encerradas por Kleber/Carlos

| # | Thread | Última (UTC) | Quem fechou | Assunto |
|---|---|---|---|---|
| 1 | `1a2580a9e82a1f10` | 2026-12-23 10:46 | Carlos | RES: Delbras UPS |
| 2 | `1a2a21a56782baa4` | 2026-12-23 11:18 | Carlos | Re: FUNTEC |
| 3 | `1a2a23b3f45d30ab` | 2026-12-23 11:31 | Carlos | RES: Zion — RFQ 60 conectores |
| 4 | `1a292e164c698427` | 2026-12-23 12:53 | Kleber | RES: Cotação de revenda — Synology DS223j |
| 5 | `1a281404f5120205` | 2026-12-23 12:53 | Carlos | RES: Zion — 220 APs Wi-Fi 7 |
| 6 | `1a1888364fd1470a` | 2026-12-23 12:58 | Carlos | Re: J&T Express Brasil |
| 7 | `1a27f355894ad543` | 2026-12-23 13:11 | Carlos | RE: Zion — 10 Epson PowerLite |
| 8 | `1a23face67d58066` | 2026-12-23 13:30 | Carlos | RES: A Casa do Nobreak |
| 9 | `1a29d527382378db` | 2026-12-23 13:43 | Carlos | RES: Agis — SQL Server 2025 |
| 10 | `1a2a2e1608c951bb` | 2026-12-23 14:16 | Kleber | RE: Zion — 5 switches TP-Link |
| 11 | `1a261965784d33fe` | 2026-12-23 15:01 | Carlos | Re: Maqprint e Zion |
| 12 | `1a2a36850d5e3e4d` | 2026-12-23 15:21 | Carlos | RES: Zion — 3 notebooks Acer |
| 13 | `1a2875b345c21321` | 2026-12-23 17:11 | Carlos | Re: Zion — 70 caixas de cabo Cat5e |
| 14 | `1a22b2c2ec87e007` | 2026-12-23 19:15 | Carlos | Re: HLTI — visitas no DF |
| 15 | `1a2a04fe93613f4e` | 2026-12-23 20:04 | Kleber | Re: Cotação de revenda — 2 ribbons HID |
| 16 | `1a23c063b4511908` | 2026-12-23 20:19 | Kleber | RES: SYSTEM e Zion — Caruaru |
| 17 | `1a2a3d4abd42b6af` | 2026-12-23 21:04 | Kleber | Re: RFQ Zion — 7 servidores xFusion |
| 18 | `1a2a3d41da710f39` | 2026-12-23 21:33 | Carlos | Re: Cotação instalação servidores xFusion BSB |
| 19 | `1a2a29838a5872fb` | 2026-12-23 23:10 | Kleber | Re: Antwort — 4 x Brocade G610 |

Nessas 19 não há resposta pendente: a última mensagem é nosso outbound (Kleber ou Carlos). As 12 notificações de entrega/bounce estão listadas na seção de varredura e não entram no backlog de reply.

## Backlog (sem envio automático)

As 61 threads externas últimas acima são o backlog. Nenhuma foi respondida automaticamente. As ações que exigem humano são:

1. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no DocuSign (ação administrativa do Kleber).
2. **Primex (`1a255a1ccef449d8`)**, **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Nicodemos/CLS (`1a2239c0dc35e8d9`)** — threads do Carlos (Kleber em Cc); Carlos/Commercial revisar e responder. Não são do Kleber.
3. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos.
4. **BTX (`1a264691f3666abc`)**, **AmbarTec (`1a21f0e4e2feb3a9`)**, **Elvis/2M (`1a2a235b62d8e91f`)** — threads encerradas por outbound de Kleber/Carlos; sem reenvio (ack opcional do Carlos no caso do Elvis).

As demais 52 são marketing/notificação/notice/pessoal/lead/cold e não pedem resposta.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1132 mensagens / 725 threads; 90 threads com mensagem externa não-Zion; 12 de entrega/bounce; 80 candidatas por `date` da lista; 61 externas últimas por `internalDate`; 19 internas últimas (encerradas por nós); 0 envios manuais.
- Contagem de threads por caso: BTX 13, AmbarTec 16, HCL 34, Nadya 4, Pamella 3, Nicodemos 10, Primex 12, Elvis 3, BTG 1, Thomas 2, Baccarelli 1, ALOC 1, Waiken 1, Alexandre 2, Homer 1, AmbarTec (holiday) 1, Hemmersbach 1, C&F 1, Lanworks 1, EngCabling 1, BR Compressores 1, pH Científica 1, CBTEI 1, Aépio 1, Marbella 1, Sigma 1, Wikiloc 1, Veloe 1, Lineup 1, Samsung 1, Itaú 1, EMSD 1, Associação Riviera 1, Mt. Hood 1, LATAM 1, ChatGPT 1, Airbnb (2), MonetoMore 1, Wincher 1, HuskyVoiceAI 1, Duolingo 1, TikTok Shop (3), Geekflare 1, Semrush 1, HeyGen 1, Meta 1, Bradesco 1, Vodanet 1, Portal de Compras 1, Restaurante Jangada 1, Skymail/Montes Claros (2 bounces).
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff -- <os três>` vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- `git status --porcelain -- lead-crm/ceo_outreach_ledger.jsonl` vazio.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `90e0f1f5c7` == origin `90e0f1f5c7` == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `90e0f1f5c7`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; o filtro de remetente separou threads do Carlos (não do Kleber) e reconheceu BTX/AmbarTec/Elvis como já encerradas por outbound. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". As 19 threads internas últimas foram inicialmente contadas como externas pela `date` da lista — o uso de `internalDate` corrigiu isso; a checklist da skill já previa esse pitfall. O lembrete de assinatura Hemmersbach é ação administrativa, não reply; ficou no backlog para ação manual. O ack do Elvis é saudação após o Carlos encerrar; sem reenvio.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0201Z.md`; commit `chore(reply-followup): report 20261224T0201Z — exit 0, 0 ledger signals, 0 manual sends, backlog 61 external-last threads`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync ...`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.