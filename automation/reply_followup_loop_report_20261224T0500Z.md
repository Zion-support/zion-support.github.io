# Reply-followup loop — 2026-12-24T0500Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T05:00:52.181735+00:00", "run_id": "20261224-050052", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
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

- `gog gmail messages list -a kleber@ziontechgroup.com -j --all "newer_than:24h"` → **1088 mensagens**, **683 threads**, `nextPageToken` vazio (sem truncamento em 400).
- Leitura por `threads get -j` em paralelo (10 workers) + ordenação por `internalDate` (UTC), não pela `date` da lista (que carrega o offset do remetente).
- Classificação da última mensagem de cada thread: **67 threads com última externa e Kleber/Carlos como destinatário** — **60 Kleber-To, 2 Kleber-Cc, 5 Carlos-only**. Dessas, **24 com 2+ mensagens** e **43 com 1 mensagem**.
- As demais 616 threads têm última mensagem nossa (Kleber/Carlos outbound — thread encerrada por nós) ou são notificações externas sem participação de Kleber/Carlos (GitHub, calendário, recibos).
- Todas as 67 foram lidas individualmente (`threads get -j`, headers `From/To/Cc/Subject`, snippet). **0 envios manuais.** Nenhuma exige resposta de Kleber sem decisão comercial/telefônica pendente: as demais são marketing, notificação, autoreply, bounce, thread encerrada por Kleber/Carlos ou thread do Carlos.

### Kleber direto (To) — itens humanos/comerciais

| # | Thread / remetente | Última (UTC) | Leitura / ação / owner |
|---|---|---|---|
| 1 | `1a2652de1144f688` — Shriparna / HCLTech (34 msgs) | 2026-12-23 11:48 | Atualização do fornecedor: aguardando feedback do cliente; Kleber já deu status em 21–22/12. Monitorar; sem envio. Backlog. |
| 2 | `1a2a2b498e353de8` — Hemmersbach Partner Management | 2026-12-23 11:41 | Lembrete de assinatura digital (Zoko Sign) para "Zion Comércio e Serviços de Informática Ltda BC 09.12.2026"; **ação administrativa do Kleber**, não reply. Backlog/ação. |
| 3 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets (2 msgs) | 2026-12-23 18:05 | Prospecção fria de aviação executiva (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. Backlog (sem resposta). |
| 4 | `1a21f0e4e2feb3a9` — AmbarTec (16 msgs) | 2026-12-23 19:40 | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada pela disponibilidade para a etapa seguinte. Sem envio. |
| 5 | `1a264691f3666abc` — BTX Systems (13 msgs) | 2026-12-23 22:22 | Cliente "Ok, fico no aguardo!" após o parecer de Kleber 22:08Z; análise da minuta revisada ainda pendente do Kleber. Sem terceiro envio; parecer interno (não reply). Backlog. |
| 6 | `1a2a44a90e240111` — Elton Dias / EMSD | 2026-12-23 19:04 | "Feliz Natal" para Carlos, Fernanda e Kleber; saudação, sem ação. |

As demais ~54 threads Kleber-To são marketing/newsletter/promo/notificação/autoreply/bounce/recibo/pessoal — sem ação. As 12 anomalias de entrega (bounces) estão listadas abaixo.

### Carlos/Cc-only (não é do Kleber)

| Thread / remetente | Última (UTC) | Leitura / owner |
|---|---|---|
| `1a2a3248d995b771` — Pamella / ScanSource (3 msgs) | 2026-12-23 14:44 | Thread do Carlos: cotação SQL Server 2025 em imagem; Carlos precisa revisar e responder. **Carlos/Commercial.** |
| `1a2239c0dc35e8d9` — Nicodemos / CLS (10 msgs) | 2026-12-23 17:56 | Thread do Carlos: Carlos fechou em 16:31Z ("sem demanda ativa"); Nicodemos responde "Certo Carlos, seguimos à disposição". Encerrado; Kleber em Cc. **Carlos.** |
| `1a267699c4065787` — Nadya / Sensitive (4 msgs) | 2026-12-23 15:45 | Thread do Carlos: Nadya pede dados para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| `1a255a1ccef449d8` — Primex (12 msgs) | 2026-12-23 12:32 | Thread do Carlos: proposta de nobreak NHS vs. Force Line; Carlos avaliando. **Carlos/Commercial.** |
| `1a2a235b62d8e91f` — Elvis / 2M Digital (3 msgs) | 2026-12-23 13:07 | Thread do Carlos: Carlos encerrou em 13:04Z; Elvis só desejou boas festas. **Carlos/Commercial**; sem envio. |
| `1a2a25a8d9aa0269` — Eduardo/AGIS (portal, 2 msgs) | 2026-12-23 18:13 | Atualização da solicitação 962685 (Logitech); notificação de portal para **Carlos/Commercial**. |
| `1a2a414b636033fd` — BRA Customer Support (1 msg) | sem data | Case #128365864 (autonomia 12m39s); notificação de caso para **Carlos**. |

Contexto, não thread externa para o Kleber: CoelhoLog (`1a160b2f556fa5d1`, 26 msgs) termina com Carlos em 2026-12-24 04:01Z, negociando a proposta revisada de Bruno (até 15% de desconto no piloto da Grande SP); Kleber está em Cc e a negociação é do Carlos.

### Anomalias de entrega (bounces) — 12 mensagens

| Destinatário | Tipo / observação |
|---|---|
| contato@astralcloud.com.br | Delay — problema temporário, retry em 66h |
| comercial@3solutions.com.br | Failure — grupo Google inexistente / sem permissão para postar |
| mail.montesclaros.mg.leg.br | Undelivered Mail Returned to Sender — permanente |
| contato@hidrot.com.br | Failure — caixa cheia |
| contato@packline.com.br | Failure — erro DNS |
| contato@usimede.com.br | Failure — endereço não encontrado |
| contato@bajofer.com.br | Failure — domínio não encontrado |
| contato@aletech.org | Delay — problema temporário, retry em 66h |
| fctec@fctec.com.br | Failure — falha de entrega ao destinatário |
| comercial@satake.com.br | Failure — "Falha ao enviar este e-mail" |
| vendas@biofibra.com.br | Delay — problema temporário, retry em 66h |
| marketing@hsinklasr.com.br | Permanente — conta/domínio pode não existir, estar blacklisted ou faltar DNS |

## Backlog (sem envio automático)

As 67 threads externas últimas acima são o backlog. Nenhuma foi respondida automaticamente. Ações que exigem humano:

1. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no Zoko Sign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
2. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
3. **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Elvis/2M (`1a2a235b62d8e91f`)**, **Primex (`1a255a1ccef449d8`)**, **AGIS (`1a2a25a8d9aa0269`)** e **BRA Case (`1a2a414b636033fd`)** — threads do Carlos (Kleber em Cc ou ausente); Carlos/Commercial revisar e responder. Não são do Kleber.
4. **BTX (`1a264691f3666abc`)** e **AmbarTec (`1a21f0e4e2feb3a9`)** — threads encerradas por outbound de Kleber/Carlos; sem reenvio. BTX: Kleber deve enviar o parecer interno (não é reply).
5. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria de aviação; não entra no funil de serviços/FE; sem resposta.
6. **CoelhoLog (`1a160b2f556fa5d1`)** — Carlos respondeu ao cliente em 04:01Z; Kleber em Cc. Acompanhar o retorno do Bruno; sem ação do Kleber nesta execução.

As demais ~54 Kleber-To são marketing/notificação/notice/pessoal/recibos/bounces e não pedem resposta.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1088 mensagens / 683 threads; 67 threads externas últimas com destinatário (60 Kleber-To + 2 Kleber-Cc + 5 Carlos-only), sendo 24 multi-message e 43 single. 0 envios manuais.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff` nos três vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- `git status --porcelain -- lead-crm/ceo_outreach_ledger.jsonl lead-crm/outreach_sent_history.jsonl outreach_monitor/processed/hot_followup_reply_ledger.jsonl` vazio.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `d8c7ac797c2bb77d9b7f41c083acae57b53b8587` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `d8c7ac797c2bb77d9b7f41c083acae57b53b8587`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; a classificação por papel separou 60 Kleber-To, 2 Kleber-Cc e 5 Carlos-only; reconheceu AmbarTec/BTX/Nicodemos/Elvis/Primex como já encerradas por outbound ou por fechamento do Carlos; e o Hemmersbach foi corretamente classificado como ação administrativa, não reply. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". O `date` da lista carrega o offset do remetente e não é cronológico — o uso de `internalDate` corrigiu a ordenação. Os 12 bounces são limpeza de lista (hidrot caixa cheia, 3solutions grupo, packline/usimede/bajofer DNS), não replies. O Thomas Groves é prospecção fria, não lead.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0500Z.md`; commit `chore(reply-followup): report 20261224T0500Z — exit 0, 0 ledger signals, 0 manual sends, backlog 67 external-last threads (60 Kleber-direct)`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync for reply-followup 20261224T0500Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.