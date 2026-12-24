# Reply-followup loop — 2026-12-24T0401Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T04:01:09.703555+00:00", "run_id": "20261224-040109", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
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

- `gog gmail messages list -a kleber@ziontechgroup.com -j --all "newer_than:24h"` → **1104 mensagens**, `nextPageToken` vazio (sem truncamento em 400).
- Leitura por `threads get -j` em paralelo (10 workers) + ordenação por `internalDate` (UTC), não pela `date` da lista (que carrega o offset do remetente): **698 threads**.
- Classificação da última mensagem de cada thread: **490 encerradas por outbound de Kleber/Carlos** (RFQ/prospecção/respostas nossas — sem reply pendente por definição), **85 com última externa e Kleber/Carlos como destinatário** (75 Kleber em To, 10 só do Carlos/Cc) e **123 externas sem Kleber/Carlos** (notificações de GitHub para repos, sem participação humana).
- Das 85 externas com destinatário: todas lidas individualmente (`threads get -j`, headers `From/To/Cc/Subject`, snippet). **0 envios manuais.** Nenhuma exige resposta de Kleber sem decisão comercial/telefônica pendente: as demais são marketing, notificação, autoreply, bounce, thread encerrada por Kleber/Carlos ou thread do Carlos.

### Kleber direto (To) — itens humanos/comerciais

| # | Thread / remetente | Última (UTC) | Leitura / ação / owner |
|---|---|---|---|
| 1 | `1a2a2b498e353de8` — Hemmersbach Partner Management | 2026-12-23 11:41 | Lembrete de assinatura digital (DocuSign) do contrato BC 09.12.2026; **ação administrativa do Kleber**, não reply. Backlog. |
| 2 | `1a2652de1144f688` — Shriparna / HCLTech (34 msgs) | 2026-12-23 11:48 | Atualização do fornecedor: aguardando feedback do cliente; resposta prevista 1ª/2ª semana de jan/2027. Kleber já deu status em 21–22/12; monitorar, sem envio. Backlog. |
| 3 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets (2 msgs) | 2026-12-23 18:05 | Prospecção fria de aviação executiva (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. Backlog (sem resposta). |
| 4 | `1a2a342719f23028` — Alexandre Tili / OutMarketing (2 msgs) | 2026-12-23 14:16 | Artigo/newsletter; sem ação. |
| 5 | `1a2a2db2c9af084c` — Lanworks | 2026-12-23 12:23 | Procedimento de cotação (consumidor PJ; não revende); orientação institucional, sem pergunta pendente. |
| 6 | `1a21f0e4e2feb3a9` — AmbarTec (16 msgs) | 2026-12-23 19:40 | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada pela disponibilidade para a etapa seguinte. Sem envio. |
| 7 | `1a2a302a90906302` — AmbarTec | 2026-12-23 13:06 | Saudação de fim de ano; sem ação. |
| 8 | `1a264691f3666abc` — BTX Systems (13 msgs) | 2026-12-23 22:22 | Cliente aguarda após o parecer de Kleber 22:08Z; "Ok, fico no aguardo!". Sem terceiro envio; parecer interno de Kleber já enviado (análise pendente). Backlog. |
| 9 | `1a2a2808cbe28903` — C&F Plásticos | 2026-12-23 10:44 | Recesso/férias 16/12–05/01/2027; autoreply; sem ação. |
| 10 | `1a2a14dc39a6bb70` — BR Compressores | 2026-12-23 05:09 | Recesso de fim de ano; autoreply; sem ação. |
| 11 | `1a2a17e6e6a7c268` — pH Científica | 2026-12-23 06:02 | Férias coletivas; autoreply; sem ação. |
| 12 | `1a2a1d65b7caa483` — Aépio | 2026-12-23 07:38 | Resposta automática; sem ação. |
| 13 | `1a2a1d66013b5284` — CBTEI | 2026-12-23 07:38 | Resposta automática de recesso; sem ação. |
| 14 | `1a2a2e739a101c56` — Sigma | 2026-12-23 12:36 | Resposta automática de recesso coletivo; sem ação. |
| 15 | `1a2a1faf757bd88a` — Marbella | 2026-12-23 08:18 | Autoreply de recebimento; sem ação. |
| 16 | `1a2a28f2063071b5` — EngCabling | 2026-12-23 11:00 | Agradecimento/anúncio de fim de ano; sem assunto comercial. |
| 17 | `1a2a2c2b02841c26` — Portal de Compras Públicas | 2026-12-23 11:56 | Alerta de licitações (lead, não reply); sem ação de resposta. |
| 18 | `1a2a2ca1e0fca795` — Restaurante Jangada | 2026-12-23 12:04 | Promoção de Natal; sem ação. |
| 19 | `1a2a24a4ae28807a` — Channel Insider | 2026-12-23 09:45 | Newsletter; sem ação. |
| 20 | `1a2a3042392ad8a6` — Geekflare | 2026-12-23 13:08 | Newsletter; sem ação. |
| 21 | `1a2a323f4bf7c85e` — Alex do Homer | 2026-12-23 13:42 | Newsletter/convite (live da Sophia Martins); sem ação. |
| 22 | `1a2a32750ba47497` — HeyGen | 2026-12-23 13:46 | Lançamento/produto; sem ação. |
| 23 | `1a2a3429920a0cd4` — TikTok Shop | 2026-12-23 14:16 | Promoção; sem ação. |
| 24 | `1a2a36c5302cfc3a` — Lineup | 2026-12-23 15:01 | Promoção; sem ação. |
| 25 | `1a2a384ca545ea7f` — Samsung | 2026-12-23 15:28 | Promoção; sem ação. |
| 26 | `1a2a3e951ccb59f5` — Bradesco Principal | 2026-12-23 11:18 | Marketing; sem ação. |
| 27 | `1a2a42099921e78e` — Meta | 2026-12-23 12:18 | Marketing; sem ação. |
| 28 | `1a2a4473aa51529d` — Itaú | 2026-12-23 13:01 | Informação bancária; sem ação. |
| 29 | `1a2a44a90e240111` — Elton Dias / EMSD | 2026-12-23 19:04 | Feliz Natal; sem ação. |
| 30 | `1a2a45736399d84a` — Kenlo | 2026-12-23 19:18 | Promoção; sem ação. |
| 31 | `1a2a45b1e985b499` — TikTok | 2026-12-23 19:22 | Notificação; sem ação. |
| 32 | `1a2a45b70e8c4427` — Airbnb | 2026-12-23 19:23 | Pedido de avaliação; pessoal; sem ação. |
| 33 | `1a2a461b82bc4874` — Vodanet | 2026-12-23 19:29 | Happy Holidays; sem ação. |
| 34 | `1a2a46f0a6b64a03` — Associação Riviera | 2026-12-23 19:44 | Informativo semanal; sem ação. |
| 35 | `1a2a4d1deb8331d6` — BTG Pactual | 2026-12-23 15:32 | Informação de feriados; sem ação. |
| 36 | `1a2a519ad551abbd` — LATAM Pass | 2026-12-23 22:50 | Promoção; sem ação. |
| 37 | `1a2a5d9cb6bf7e3d` — Google Search Console | 2026-12-23 18:20 | Alerta de indexação (informação; não é reply). |
| 38 | `1a2a5f42d542da7e` — Wincher | 2026-12-24 02:49 | Relatório de ranking; sem ação. |
| 39 | `1a2a4798bf3a6eb5` — ChatGPT Task Update | 2026-12-24 03:57 | Automação; nota de progresso comercial do CoelhoLog (ver abaixo). |
| 40 | `1a29bf99d9cd6ed7` — ChatGPT Task Update | 2026-12-23 19:06 | Automação; sem ação. |

As demais ~35 threads Kleber-direto são bounces (12), notificações de GitHub (6), Google Calendar (2), task updates de automação (2), pessoais/recibos (5) e marketing/newsletter restante — sem ação.

### Carlos/Cc-only (não é do Kleber)

| Thread / remetente | Última (UTC) | Leitura / owner |
|---|---|---|
| `1a2a179a0cb8b5ea` — Eduardo/AGIS (portal) | 2026-12-23 18:10 | Atualização de solicitação 962674 (Dell P2425HE); **Carlos/Commercial**. |
| `1a2a25a8d9aa0269` — Eduardo/AGIS (portal) | 2026-12-23 18:13 | Atualização 962685 (Logitech); **Carlos/Commercial**. |
| `1a2a2ce19c72ee2d` — Eduardo/AGIS (portal) | 2026-12-23 18:17 | Atualização 962736 (Epson EcoTank); **Carlos/Commercial**. |
| `1a2a2dcf3935b1ca` — Eduardo/AGIS (portal) | 2026-12-23 18:18 | Atualização 962747 (AOC); **Carlos/Commercial**. |
| `1a2a414b636033fd` — BRA Customer Support | 2026-12-23 18:05 | Case #128365864 (autonomia 12m39s); notificação de caso para Carlos; **Carlos**. |
| `1a2239c0dc35e8d9` — Nicodemos / CLS (10 msgs) | 2026-12-23 17:56 | Thread do Carlos: Carlos fechou em 16:31Z ("sem demanda ativa"); Nicodemos responde "Certo Carlos, seguimos à disposição" com `image.png`. Encerrado; Kleber em Cc; sem envio. |
| `1a267699c4065787` — Nadya / Sensitive (4 msgs) | 2026-12-23 15:45 | Thread do Carlos: Nadya pede dados para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| `1a2a3248d995b771` — Pamella / ScanSource (3 msgs) | 2026-12-23 14:44 | Thread do Carlos: cotação SQL Server em imagem; Carlos precisa revisar e responder. **Carlos.** |
| `1a2a235b62d8e91f` — Elvis / 2M Digital (3 msgs) | 2026-12-23 13:07 | Thread do Carlos: Carlos encerrou em 13:04Z; Elvis só desejou boas festas. **Carlos/Commercial**; sem envio. |
| `1a255a1ccef449d8` — Primex (12 msgs) | 2026-12-23 12:32 | Thread do Carlos: proposta de nobreak NHS vs. Force Line; Carlos avaliando. **Carlos/Commercial**. |

Contexto, não thread externa para o Kleber: CoelhoLog (`1a160b2f556fa5d1`, 26 msgs) termina com Carlos em 2026-12-24 00:01Z, respondendo à proposta revisada de Bruno (até 15% de desconto no piloto da Grande SP); Kleber está em Cc e a negociação é do Carlos. O Task Update de 03:57Z registra esse avanço.

## Backlog (sem envio automático)

As 85 threads externas últimas acima são o backlog. Nenhuma foi respondida automaticamente. Ações que exigem humano:

1. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no DocuSign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
2. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
3. **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Elvis/2M (`1a2a235b62d8e91f`)**, **Primex (`1a255a1ccef449d8`)** e **AGIS (`1a2a179a0cb8b5ea`, `1a2a25a8d9aa0269`, `1a2a2ce19c72ee2d`, `1a2a2dcf3935b1ca`)** — threads do Carlos (Kleber em Cc ou ausente); Carlos/Commercial revisar e responder. Não são do Kleber.
4. **BTX (`1a264691f3666abc`)**, **AmbarTec (`1a21f0e4e2feb3a9`)** — threads encerradas por outbound de Kleber/Carlos; sem reenvio. BTX: Kleber deve enviar o parecer interno (não é reply).
5. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria de aviação; não entra no funil de serviços/FE; sem resposta.
6. **CoelhoLog (`1a160b2f556fa5d1`)** — Carlos respondeu ao cliente em 00:01Z; Kleber em Cc. Acompanhar o retorno do Bruno; sem ação do Kleber nesta execução.

As demais ~55 Kleber-direto são marketing/notificação/notice/pessoal/recibos/bounces e não pedem resposta.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1104 mensagens / 698 threads; 490 internas últimas (outbound nosso) + 85 externas com destinatário (75 Kleber TO + 10 Carlos/Cc) + 123 externas sem Kleber/Carlos (GitHub etc.) = 698. 0 envios manuais.
- Contagem de threads por caso: HCL 34, Nicodemos 10, AmbarTec 16, BTX 13, Primex 12, CoelhoLog 26 (última Carlos), Nadya 4, Pamella 3, Elvis 3, Thomas 2, Hemmersbach 1, Lanworks 1, Shriparna 1, C&F 1, BR Compressores 1, pH Científica 1, CBTEI 1, Aépio 1, Sigma 1, Marbella 1, EngCabling 1, Portal 1, Restaurante 1, Channel 1, Geekflare 1, Homer 1, HeyGen 1, Alexandre 1, Kenlo 1, TikTok (3), Airbnb (3), Samsung 1, Lineup 1, LinkedIn (2), Bradesco 1, Meta 1, Itaú 1, Elton 1, BTG 1, LATAM 1, Vodanet 1, Riviera 1, AmbarTec (fim de ano) 1, GSC 1, Wincher 1, ChatGPT Task Updates (2), plus bounces/GitHub/notificações.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff -- <os três>` vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- `git status --porcelain -- lead-crm/ceo_outreach_ledger.jsonl lead-crm/outreach_sent_history.jsonl outreach_monitor/processed/hot_followup_reply_ledger.jsonl` vazio.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `473c9a2c06` == origin `473c9a2c06` == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `473c9a2c06`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; o filtro de destinatário separou corretamente 75 threads do Kleber de 10 threads do Carlos (antes, parsing ingênuo de display names com vírgula subconta participantes); reconheceu BTX/AmbarTec/Elvis/Nicodemos/CoelhoLog como já encerradas por outbound ou por fechamento do Carlos. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". O `date` da lista carrega o offset do remetente e não é cronológico — o uso de `internalDate` corrigiu a contagem 85/75/10. O lembrete de assinatura Hemmersbach é ação administrativa, não reply; ficou no backlog para ação manual. O Thomas Groves é prospecção fria, não lead.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0401Z.md`; commit `chore(reply-followup): report 20261224T0401Z — exit 0, 0 ledger signals, 0 manual sends, backlog 85 external-last threads (75 Kleber-direct)`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync for reply-followup 20261224T0401Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.