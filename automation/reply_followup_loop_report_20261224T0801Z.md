# Reply-followup loop — 2026-12-24T0801Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T08:01:28.247343+00:00", "run_id": "20261224-080128", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Registros manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução (nenhum alterado; hashes idênticos aos do relatório 0701Z):

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envio manual usa `status: "sent"`). Última linha 2026-12-23T23:10:30Z (reply Mans/Brocade).

SHA256 dos três (sem alteração nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

`git diff` nos três vazio; `git status --porcelain` nesses caminhos vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -j --all --max 400 "newer_than:24h"` → **1006 mensagens**, `nextPageToken` vazio (sem truncamento em 400).
- Leitura por `threads get -j` nas **79 threads / 328 mensagens** da janela, ordenadas por `internalDate` (UTC), não pela `date` da lista (que carrega o offset do remetente).
- Classificação do dono da thread (pelo primeiro `To`/`From`): **56 Kleber-primária**, **16 do Carlos**, **7 Cc/outro**.
- Kleber-involvida: 40 threads com 1 mensagem (maioria marketing/newsletter/alerta de ferramenta/bounce) e 19 com mais de uma mensagem. Das 19: 7 terminam em Kleber (thread fechada), 5 terminam em Carlos (thread conduzida pelo Carlos, Kleber participante) e 7 terminam em mensagem externa — 2 bounces, 2 acks do cliente após o retorno de Kleber, 1 prospecção fria, 1 nota interna do fornecedor (HCLTech) e 1 reserva pessoal (Airbnb). Nenhuma é reply de cliente pendente de resposta.

### Kleber iniciador ou participante, >1 mensagem (19 threads)

| # | Thread / remetente | Última (UTC) | Leitura / ação / owner |
|---|---|---|---|
| 1 | `1a2a21fb5e1e5dd7` — EBS Soldas (3) | 2026-12-24 02:26 | Kleber respondeu com a ficha digital de cotação; fechada. |
| 2 | `1a2a29838a5872fb` — Brocade / Mans-network (3) | 2026-12-23 23:10 | Kleber respondeu ao pedido de 4 Brocade G610; fechada. |
| 3 | `1a2a3d4abd42b6af` — Gisoltec / RFQ servidores xFusion (7) | 2026-12-23 21:04 | Kleber respondeu ao RFQ de 7 servidores; fechada. |
| 4 | `1a23c063b4511908` — SYSTEM / Caruaru (12) | 2026-12-23 20:19 | Kleber respondeu ao apoio presencial em Caruaru; fechada. |
| 5 | `1a2a04fe93613f4e` — ScBrasil / 2 ribbons (15) | 2026-12-23 20:04 | Kleber respondeu à troca de CC (Ingrid sai, comercial fica); fechada. |
| 6 | `1a2a2e1608c951bb` — Pauta / 5 switches (7) | 2026-12-23 14:16 | Kleber respondeu à cotação de 5 switches TP-Link; fechada. |
| 7 | `1a292e164c698427` — Controle Net / Synology (12) | 2026-12-23 12:53 | Kleber respondeu à cotação de Synology + 2 HDs; fechada. |
| 8 | `1a160b2f556fa5d1` — CoelhoLog / logística (26) | 2026-12-24 04:01 | Thread do Carlos (Kleber participante): Carlos fecha o assunto. **Carlos.** |
| 9 | `1a29d527382378db` — Agis / SQL Server (5) | 2026-12-23 13:43 | Thread do Carlos (Kleber participante): Carlos conduz. **Carlos.** |
| 10 | `1a1888364fd1470a` — J&T Express / TI em campo (4) | 2026-12-23 12:58 | Thread do Carlos (Kleber participante): Carlos conduz. **Carlos.** |
| 11 | `1a2580a9e82a1f10` — Delbras UPS / discovery (6) | 2026-12-23 10:46 | Thread do Carlos (Kleber participante): Carlos conduz. **Carlos.** |
| 12 | `1a264691f3666abc` — BTX Systems / Botucatu (13) | 2026-12-23 22:22 | Cliente "Ok, fico no aguardo!" após o parecer de Kleber 22:08Z; análise da minuta revisada pendente do Kleber. Sem terceiro envio; parecer interno (não reply). Backlog. |
| 13 | `1a21f0e4e2feb3a9` — AmbarTec / Smart Hands (16) | 2026-12-23 19:40 | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada para a etapa seguinte. Sem envio. |
| 14 | `1a2239c0dc35e8d9` — Nicodemos / CLS (10) | 2026-12-23 17:56 | Thread do Carlos: Carlos fechou em 16:31Z ("sem demanda ativa"); Nicodemos responde "Certo Carlos, seguimos à disposição". Encerrado; Kleber em Cc. **Carlos.** |
| 15 | `1a2652de1144f688` — HCLTech / Multi Vendor (34) | 2026-12-23 11:48 | Notificação interna do fornecedor: aguardando feedback do cliente (previsão 1ª/2ª semana de jan/2027). Kleber já deu status em 21–22/12. Monitorar; sem envio. |
| 16 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets (2) | 2026-12-23 18:05 | Prospecção fria de aviação executiva (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. Backlog (sem resposta). |
| — | `1a2a36132160f138` — Airbnb / reserva Riviera (2) | 2026-12-23 17:16 | Reserva pessoal/turística, não negócio; sem ação. |
| — | `1a2a1ec79e800a9a` — bounce Skymail (2) | 2026-12-23 08:02 | Bounce de envio; limpeza de lista, não reply. |
| — | `1a2a2e87029622e5` — bounce Montes Claros (2) | 2026-12-23 12:37 | Bounce de envio; limpeza de lista, não reply. |

### Kleber-primária, 1 mensagem — itens que merecem nota

| Thread / remetente | Data (UTC) | Leitura / ação |
|---|---|---|
| `1a2a2b498e353de8` — Hemmersbach (Zoko Sign) | 2026-12-23 11:41 | Lembrete de assinatura digital para "Zion Comércio e Serviços de Informática Ltda BC 09.12.2026"; **ação administrativa do Kleber**, não reply. Backlog/ação. |
| `1a2a44a90e240111` — Elton Dias / EMSD | 2026-12-23 19:04 | "Feliz Natal" para Carlos, Fernanda e Kleber; saudação, sem ação. |
| `1a2a2808cbe28903` — C&F Plásticos | 2026-12-23 10:44 | Autoresponse de recesso (16/12–05/01/2027); sem reply. |
| `1a2a1faf757bd88a` — Marbella | 2026-12-23 08:18 | Autoresponse de "seu email foi recebido"; sem ação. |
| `1a2a2db2c9af084c` — Lanworks | 2026-12-23 12:23 | Comunicado de procedimento para consulta de preços; marketing/informativo, sem reply. |
| `1a2a28f2063071b5` — EngCabling | 2026-12-23 11:00 | E-mail de "obrigado por fazer parte do nosso 2026" (mail marketing); sem reply. |
| `1a2a323f4bf7c85e` — Homer | 2026-12-23 13:42 | Notificação de replay de live (marketing); sem reply. |
| `1a2a2c2b02841c26` — Portal de Compras Públicas | 2026-12-23 11:56 | Alerta de licitações (20 oportunidades); informativo, não reply. |
| `1a2a2ca1e0fca795` — Restaurante Jangada | 2026-12-23 12:04 | "Tem alguém especial na sua lista de Natal?"; marketing, sem reply. |

As demais ~31 Kleber-primárias com 1 mensagem são newsletters/alertas de ferramentas (Google Search Console, Semrush, LinkedIn, TikTok Shop, Wikiloc, Geekflare, HeyGen, Veloe, Samsung, BTG, LATAM Pass, Wincher, Rip Curl, Duolingo etc.), bounces ou promotões — sem ação de reply.

### Carlos/Cc-only (não é do Kleber)

| Thread / remetente | Última (UTC) | Leitura / owner |
|---|---|---|
| `1a2a3248d995b771` — Pamella / ScanSource (3) | 2026-12-23 14:44 | Thread do Carlos: cotação SQL Server 2025 em imagem (R$ 128.542,72, válida até 31/12); Carlos precisa revisar e responder. **Carlos/Commercial.** |
| `1a2a235b62d8e91f` — Elvis / 2M Digital (3) | 2026-12-23 13:07 | Thread do Carlos: Carlos encerrou em 13:04Z; Elvis só desejou boas festas. **Carlos/Commercial**; sem envio. |
| `1a267699c4065787` — Nadya / Sensitive (4) | 2026-12-23 15:45 | Thread do Carlos: Nadya pede dados para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| `1a255a1ccef449d8` — Primex (12) | 2026-12-23 12:32 | Thread do Carlos: proposta de nobreak NHS vs. Force Line; Carlos avaliando. **Carlos/Commercial.** |
| `1a22b2c2ec87e007` — HLTI (20) | 2026-12-23 19:15 | Thread do Carlos: parceria para visitas de infraestrutura no DF; Carlos conduz. **Carlos.** |
| `1a2a342719f23028` — Alexandre Tili / OutMarketing (2) | 2026-12-23 14:16 | Newsletter/promoção B2B; sem ação. |
| `1a2a35ca8768175a` — Compras Waiken (1) | 2026-12-23 14:44 | Comunicado de reforma tributária; informativo. |
| `1a2a4472b65e6c86` — ALOC (1) | 2026-12-23 19:00 | "Boas Festas" institucional; saudação. |
| `1a2a45b84fc3af40` — Gustavo Baccarelli / Ingram Micro (1) | 2026-12-23 19:22 | Promoção de estoque HP Poly; marketing. |
| `1a2a4dc3d688aed9` — Mt. Hood Meadows (1) | 2026-12-23 21:42 | Informativo de horas/NYE; marketing. |

## Backlog (sem envio automático)

Nenhuma das 79 threads foi respondida automaticamente. Ações que exigem humano:

1. **BTX (`1a264691f3666abc`)** — Kleber deve enviar o parecer interno sobre a minuta revisada (não é reply); não reenviar mensagem ao cliente.
2. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no Zoko Sign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
3. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
4. **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Elvis/2M (`1a2a235b62d8e91f`)**, **Primex (`1a255a1ccef449d8`)**, **HLTI (`1a22b2c2ec87e007`)** — threads do Carlos (Kleber em Cc ou participante); Carlos/Commercial revisar e responder. Não são do Kleber.
5. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria de aviação; não entra no funil de serviços/FE; sem resposta.
6. **Elton Dias (`1a2a44a90e240111`)** — saudação de Natal; sem ação.
7. **C&F (`1a2a2808cbe28903`)** — autoresponse de recesso; sem ação.
8. As demais Kleber-primárias de 1 mensagem e as 16 do Carlos/7 Cc/outro são marketing/newsletters/alertas/bounces, sem reply pendente.

As 14+ bounces e as newsletters/assuntos automáticos são limpeza de lista, não replies.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1006 mensagens / 79 threads / 328 mensagens em thread / 56 Kleber-primária / 16 Carlos / 7 Cc-outro (a triagem manual inclui 5 threads do Carlos com Kleber participante) / 0 envios manuais.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff` nos três vazio; `grep -c followup_sent` = 0.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `b5c13879893f883451131fa5bf5fc523c51fb471` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `b5c13879893f883451131fa5bf5fc523c51fb471`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; a classificação por papel separou Kleber-primária de threads do Carlos (Pamella, Nicodemos, Nadya, Elvis, Primex, HLTI) e reconheceu BTX/AmbarTec como encerradas por outbound, HCLTech como nota interna do fornecedor, Hemmersbach como ação administrativa e C&F/Marbella/Elton como autoresponse/saudação. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". A filtragem de automação por domínio/assunto/categoria é necessária — sem ela, ~482 mensagens internas e ~117 notificações GitHub/OpenAI dominariam a lista. O `date` da lista carrega o offset do remetente e não é cronológico; o uso de `internalDate` corrigiu a ordenação. Os bounces são limpeza de lista, não replies. Thomas Groves é prospecção fria, não lead.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0801Z.md`; commit `chore(reply-followup): report 20261224T0801Z — exit 0, 0 ledger signals, 0 manual sends, 79 Gmail threads read (0 Kleber replies)`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync for reply-followup 20261224T0801Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.