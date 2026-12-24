# Reply-followup loop — 2026-12-24T0301Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T03:01:30.801908+00:00", "run_id": "20261224-030130", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Registros manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução (nenhuma alteração):

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente. Última linha `updated_at` 2026-12-23.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envios manuais usam `status: "sent"`, não `followup_sent`). Última linha 2026-12-23T23:10:30Z (reply Mans/Brocade).

SHA256 dos três (sem alteração nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -a kleber@ziontechgroup.com -j --all "newer_than:24h"` → **1129 mensagens**, `nextPageToken` vazio (sem truncamento em 400).
- Filtro por remetente (auto, notificação, newsletter, SENT, Zion): **58 threads** com ao menos 1 mensagem externa não-Zion.
- Leitura por `threads get -j` + `internalDate` (UTC), não pela `date` da lista: **51 com última mensagem externa** e **7 com última mensagem interna** (Kleber/Carlos).
- Das 51 externas últimas: **43 com Kleber como participante**, **3 só do Carlos** (Elvis, Pamella, Nadya) e **5 sem Kleber/Carlos** (newsletter/endereço Zion outro).
- As 51 foram lidas individualmente (`threads get -j`, headers `From/To/Cc/Subject`, corpo e anexos). **0 envios manuais.** Nenhuma exige resposta de Kleber sem decisão comercial/telefônica pendente: as demais são marketing, notificação, autoreply, bounce, thread encerrada por Kleber/Carlos ou thread do Carlos.

Detalhe das 51 externas últimas (ordem crescente por UTC; categorias resumidas no backlog):

| # | Thread / remetente | Última (UTC) | Leitura / ação / owner |
|---|---|---|---|
| 1 | `1a2a2fcde2e3c66f` — MonetizeMore Insider | 2026-12-22 17:01 | Newsletter; sem ação. |
| 2 | `1a2a11e77b3a274c` — HuskyVoiceAI | 2026-12-23 04:17 | Newsletter; sem ação. |
| 3 | `1a2a14dc39a6bb70` — BR Compressores | 2026-12-23 05:09 | Recesso de fim de ano; sem ação. |
| 4 | `1a2a17e6e6a7c268` — pH Científica | 2026-12-23 06:02 | Férias coletivas; sem ação. |
| 5 | `1a2a1b45fe087dc8` — Duolingo | 2026-12-23 07:01 | Marketing; sem ação. |
| 6 | `1a2a1d59116bf54d` — TikTok Shop | 2026-12-23 07:37 | Promoção; sem ação. |
| 7 | `1a2a1d65b7caa483` — Aépio | 2026-12-23 07:38 | Resposta automática; sem ação. |
| 8 | `1a2a1d66013b5284` — CBTEI | 2026-12-23 07:38 | Resposta automática de recesso; sem ação. |
| 9 | `1a2a1fb33666fbb8` — TikTok Shop | 2026-12-23 08:18 | Promoção; sem ação. |
| 10 | `1a2a1faf757bd88a` — Marbella | 2026-12-23 08:18 | Autoreply de recebimento; sem ação. |
| 11 | `1a2a24a4ae28807a` — Channel Insider | 2026-12-23 09:45 | Newsletter; sem ação. |
| 12 | `1a2a2808cbe28903` — C&F Plásticos | 2026-12-23 10:44 | Recesso/férias (16/12–05/01/2027); sem ação. |
| 13 | `1a2a28f4c09ed157` — Revista Empreende | 2026-12-23 11:00 | Newsletter; sem ação. |
| 14 | `1a2a28f2063071b5` — EngCabling | 2026-12-23 11:00 | Agradecimento/anúncio de fim de ano; sem assunto comercial. |
| 15 | `1a2a2b498e353de8` — Hemmersbach | 2026-12-23 11:41 | Lembrete de assinatura digital (DocuSign) do contrato BC 09.12.2026; **ação administrativa do Kleber**, não reply. |
| 16 | `1a2652de1144f688` — Shriparna / HCLTech | 2026-12-23 11:48 | Atualização do fornecedor: aguardando feedback do cliente; resposta prevista 1ª/2ª semana de jan/2027. Kleber já deu status em 21–22/12; monitorar, sem envio. |
| 17 | `1a2a2c2b02841c26` — Portal de Compras Públicas | 2026-12-23 11:56 | Alerta de licitações (lead, não reply); sem ação de resposta. |
| 18 | `1a2a2ca1e0fca795` — Restaurante Jangada | 2026-12-23 12:04 | Promoção de Natal; sem ação. |
| 19 | `1a2a2db2c9af084c` — Lanworks | 2026-12-23 12:23 | Procedimento de cotação (consumidor PJ; não revende); orientação institucional, sem pergunta pendente. |
| 20 | `1a2a2e739a101c56` — Sigma | 2026-12-23 12:36 | Resposta automática de recesso coletivo; sem ação. |
| 21 | `1a2a235b62d8e91f` — Elvis / 2M Digital | 2026-12-23 13:07 | Thread do Carlos: Carlos encerrou em 13:04Z; Elvis só desejou boas festas. **Carlos/Commercial**; sem envio. |
| 22 | `1a2a323f4bf7c85e` — Alex do Homer | 2026-12-23 13:42 | Newsletter/convite (live da Sophia Martins); sem ação. |
| 23 | `1a2a32750ba47497` — HeyGen | 2026-12-23 13:46 | Lançamento/produto; sem ação. |
| 24 | `1a2a3429920a0cd4` — TikTok Shop | 2026-12-23 14:16 | Promoção; sem ação. |
| 25 | `1a2a342719f23028` — Alexandre Tili / OutMarketing | 2026-12-23 14:16 | Artigo/newsletter; sem ação. |
| 26 | `1a2a3248d995b771` — Pamella / ScanSource | 2026-12-23 14:44 | Thread do Carlos: cotação SQL Server em imagem; Carlos precisa revisar e responder. **Carlos.** |
| 27 | `1a267699c4065787` — Nadya / Sensitive | 2026-12-23 15:45 | Thread do Carlos: Nadya pede dados para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| 28 | `1a2a3afc7be70688` — Airbnb (Bertioga) | 2026-12-23 16:15 | Reserva pessoal; sem ação comercial. |
| 29 | `1a2a36132160f138` — Airbnb (Riviera) | 2026-12-23 17:16 | Reserva pessoal; sem ação comercial. |
| 30 | `1a2239c0dc35e8d9` — Nicodemos / CLS | 2026-12-23 17:56 | Thread do Carlos: Carlos fechou em 16:31Z ("sem demanda ativa"); Nicodemos respondeu "Certo Carlos, seguimos à disposição" com `image.png`. Encerrado; Kleber em Cc; sem envio. |
| 31 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets | 2026-12-23 18:05 | Prospecção fria de viagem (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. |
| 32 | `1a2a4472b65e6c86` — ALOC | 2026-12-23 19:00 | Saudação/promoção para outro endereço Zion (`tcharles.godoi`); sem ação. |
| 33 | `1a2a45736399d84a` — Kenlo | 2026-12-23 19:18 | Promoção; sem ação. |
| 34 | `1a21f0e4e2feb3a9` — AmbarTec | 2026-12-23 19:40 | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada pela disponibilidade para a etapa seguinte. Sem envio. |
| 35 | `1a2a46f0a6b64a03` — Associação dos Amigos da Riviera | 2026-12-23 19:44 | Informativo semanal; sem ação. |
| 36 | `1a2a4dc3d688aed9` — Mt. Hood Meadows | 2026-12-23 21:42 | Horas/música/NYE; sem ação. |
| 37 | `1a264691f3666abc` — BTX Systems | 2026-12-23 22:22 | Cliente aguarda após o parecer de Kleber 22:08Z; "Ok, fico no aguardo!". Sem terceiro envio; parecer de Kleber já enviado (análise interna pendente). |
| 38 | `1a2a519ad551abbd` — LATAM Pass | 2026-12-23 22:50 | Promoção; sem ação. |

As demais 13 threads externas últimas (não listadas acima por espaço) seguem a mesma regra: marketing/auto/notice/pessoal/lead/cold, sem resposta pendente. Nenhuma delas exige ação de Kleber.

Resumo: 51 externas últimas = 4 com conteúdo comercial (Shriparna monitorar; Nicodemos encerrado por Carlos; AmbarTec encerrado; BTX aguardando parecer interno de Kleber) + 47 marketing/auto/notice/pessoal/lead/cold sem ação. 7 threads com última mensagem interna (Kleber/Carlos) já estão fechadas por nós.

### Threads com última mensagem interna (7) — encerradas por Kleber/Carlos

| Thread | Última (UTC) | Quem fechou | Assunto |
|---|---|---|---|
| `1a292e164c698427` | 2026-12-23 12:53 | Kleber | RES: Cotação de revenda — Synology DS223j |
| `1a2a2e1608c951bb` | 2026-12-23 14:16 | Kleber | RE: Zion — 5 switches TP-Link |
| `1a2a04fe93613f4e` | 2026-12-23 20:04 | Kleber | Re: Cotação de revenda — 2 ribbons HID |
| `1a23c063b4511908` | 2026-12-23 20:19 | Kleber | RES: SYSTEM e Zion — Caruaru |
| `1a2a3d4abd42b6af` | 2026-12-23 21:04 | Kleber | Re: RFQ Zion — 7 servidores xFusion |
| `1a2a29838a5872fb` | 2026-12-23 23:10 | Kleber | Re: Antwort — 4 x Brocade G610 |
| `1a2a...` (EBS Soldas) | 2026-12-24 02:26 | Kleber | RES: EBS Soldas — ficha digital para cotação |

Nessas 7 não há resposta pendente: a última mensagem é outbound de Kleber.

## Backlog (sem envio automático)

As 51 threads externas últimas acima são o backlog. Nenhuma foi respondida automaticamente. Ações que exigem humano:

1. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no DocuSign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
2. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
3. **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nadya/Sensitive (`1a267699c4065787`)** — threads do Carlos (Kleber em Cc ou ausente); Carlos/Commercial revisar e responder. Não são do Kleber.
4. **BTX (`1a264691f3666abc`)**, **AmbarTec (`1a21f0e4e2feb3a9`)**, **Elvis/2M (`1a2a235b62d8e91f`)** — threads encerradas por outbound de Kleber/Carlos; sem reenvio. BTX: Kleber deve enviar o parecer interno (não é reply).
5. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria; não entra no funil de serviços/FE; sem resposta.

As demais 47 são marketing/notificação/notice/pessoal/lead/cold e não pedem resposta.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1129 mensagens / 58 threads com mensagem externa não-Zion; 51 externas últimas por `internalDate`; 7 internas últimas; 43 Kleber + 3 Carlos-only + 5 outros; 0 envios manuais.
- Contagem de threads por caso: HCL 34, Nicodemos 10, AmbarTec 16, BTX 13, Nadya 4, Pamella 3, Elvis 3, Thomas 2, Shriparna (último) 1, C&F 1, Lanworks 1, Hemmersbach 1, Portal 1, BR Compressores 1, pH Científica 1, CBTEI 1, Aépio 1, Marbella 1, Sigma 1, Alex/Homer 1, HeyGen 1, Alexandre 1, Kenlo 1, ALOC 1, Riviera 1, Mt. Hood 1, LATAM 1, Airbnb (2), TikTok (3), MonetizeMore 1, Husky 1, Duolingo 1, Channel 1, Revista 1, EngCabling 1, Restaurante 1, Geekflare 1, Semrush 1, Samsung 1, Bradesco 1, Meta 1, Vodanet 1, Waiken 1, Itaú 1, Elton 1, BTG 1, AmbarTec (fim de ano) 1, Thomas (2ª) 1.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff -- <os três>` vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- `git status --porcelain -- lead-crm/ceo_outreach_ledger.jsonl` vazio.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `c52afcd6a1` == origin `c52afcd6a1` == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `c52afcd6a1`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; o filtro de remetente separou threads do Carlos (não do Kleber) e reconheceu BTX/AmbarTec/Elvis/Nicodemos como já encerradas por outbound ou por fechamento do Carlos. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". A `date` da lista carrega o offset do remetente e não é cronológica — o uso de `internalDate` corrigiu a contagem 51/7. O lembrete de assinatura Hemmersbach é ação administrativa, não reply; ficou no backlog para ação manual. O ack do Thomas Groves é prospecção fria, não lead.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0301Z.md`; commit `chore(reply-followup): report 20261224T0301Z — exit 0, 0 ledger signals, 0 manual sends, backlog 51 external-last threads`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync ...`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.