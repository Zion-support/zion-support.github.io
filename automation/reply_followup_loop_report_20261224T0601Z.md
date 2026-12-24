# Reply-followup loop — 2026-12-24T0601Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T06:01:11.316073+00:00", "run_id": "20261224-060111", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Registros manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução (nenhum alterado):

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 19 linhas — 17 `sent`, 2 sem status. Nenhum `followup_sent` (envio manual usa `status: "sent"`). Última linha 2026-12-23T23:10:30Z (reply Mans/Brocade).

SHA256 dos três (sem alteração nesta execução, iguais aos do relatório 0500Z):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`

`git diff` nos três vazio; `git status --porcelain` nesses caminhos vazio.

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -a kleber@ziontechgroup.com -j --all "newer_than:24h -from:me"` → **1068 mensagens** no total, **911 inbound** (exclui as 157 nossas SENT), `nextPageToken` vazio (sem truncamento em 400).
- Leitura por `threads get -j` em paralelo (12 workers) + ordenação por `internalDate` (UTC), não pela `date` da lista (que carrega o offset do remetente).
- Exclusões de automação: 442 mensagens internas (`ziontechgroup.com`), 262 (`github.com`), 81 (`tm.openai.com`/`email.openai.com`) + newsletters/recibo/notification/bounce/autoreply por domínio, assunto e categoria.
- Resultado: **41 threads com última mensagem externa, não automatizada, e Kleber/Carlos como destinatário**. **0 envios manuais.**
- As 41 foram lidas individualmente (headers `From/To/Cc/Subject` e body). Nenhuma é um reply claro e acionável de Kleber sem decisão comercial/telefônica pendente: a maior parte é newsletter, notificação, recibo, autoreply, bounce ou saudação; as demais são threads do Carlos (Kleber em Cc) ou threads já encerradas por outbound de Kleber/Carlos.

### Kleber direto (To) — itens humanos/comerciais

| # | Thread / remetente | Última (UTC) | Leitura / ação / owner |
|---|---|---|---|
| 1 | `1a2652de1144f688` — Shriparna / HCLTech (34 msgs) | 2026-12-23 11:48 | Notificação interna do fornecedor: aguardando feedback do cliente (previsão 1ª/2ª semana de jan/2027). Kleber já deu status em 21–22/12. Monitorar; sem envio. Backlog. |
| 2 | `1a2a2b498e353de8` — Hemmersbach Partner Management | 2026-12-23 11:41 | Lembrete de assinatura digital (Zoko Sign) para "Zion Comércio e Serviços de Informática Ltda BC 09.12.2026"; **ação administrativa do Kleber**, não reply. Backlog/ação. |
| 3 | `1a25c4b97cee0252` — Thomas Groves / V2 Jets (2 msgs) | 2026-12-23 18:05 | Prospecção fria de aviação executiva (follow-up de 09/12); não é lead de serviços/FE e não pede resposta comercial. Backlog (sem resposta). |
| 4 | `1a21f0e4e2feb3a9` — AmbarTec (16 msgs) | 2026-12-23 19:40 | Cliente agradece após o retorno de Kleber 19:30Z; thread encerrada pela disponibilidade para a etapa seguinte. Sem envio. |
| 5 | `1a264691f3666abc` — BTX Systems (13 msgs) | 2026-12-23 22:22 | Cliente "Ok, fico no aguardo!" após o parecer de Kleber 22:08Z; análise da minuta revisada pendente do Kleber. Sem terceiro envio; parecer interno (não reply). Backlog. |
| 6 | `1a2a44a90e240111` — Elton Dias / EMSD | 2026-12-23 19:04 | "Feliz Natal" para Carlos, Fernanda e Kleber; saudação, sem ação. |

As demais ~35 threads Kleber-To são marketing/newsletter/promo/notificação/autoreply/bounce/recibo/pessoal — sem ação.

### Carlos/Cc-only (não é do Kleber)

| Thread / remetente | Última (UTC) | Leitura / owner |
|---|---|---|
| `1a2a3248d995b771` — Pamella / ScanSource (3 msgs) | 2026-12-23 14:44 | Thread do Carlos: cotação SQL Server 2025 em imagem (R$ 128.542,72, válida até 31/12); Carlos precisa revisar e responder. **Carlos/Commercial.** |
| `1a2239c0dc35e8d9` — Nicodemos / CLS (10 msgs) | 2026-12-23 17:56 | Thread do Carlos: Carlos fechou em 16:31Z ("sem demanda ativa"); Nicodemos responde "Certo Carlos, seguimos à disposição". Encerrado; Kleber em Cc. **Carlos.** |
| `1a267699c4065787` — Nadya / Sensitive (4 msgs) | 2026-12-23 15:45 | Thread do Carlos: Nadya pede dados para a proposta de frete; Carlos pediu medidas/peso/valor/endereços. **Carlos.** |
| `1a255a1ccef449d8` — Primex (12 msgs) | 2026-12-23 12:32 | Thread do Carlos: proposta de nobreak NHS vs. Force Line; Carlos avaliando. **Carlos/Commercial.** |
| `1a2a235b62d8e91f` — Elvis / 2M Digital (3 msgs) | 2026-12-23 13:07 | Thread do Carlos: Carlos encerrou em 13:04Z; Elvis só desejou boas festas. **Carlos/Commercial**; sem envio. |
| `1a2a25a8d9aa0269` — Eduardo/AGIS (portal, 2 msgs) | 2026-12-23 18:13 | Atualização da solicitação 962685 (Logitech); notificação de portal para **Carlos/Commercial**. |
| `1a2a414b636033fd` — BRA Customer Support (1 msg) | sem data | Case #128365864 (autonomia 12m39s); notificação de caso para **Carlos**. |
| `1a261965784d33fe` — Maria Eduarda / Maqprint | 2026-12-23 15:01 | Thread do Carlos: Carlos encerrou em 15:01Z (Maqprint não atende; sem chamado ativo). **Carlos.** |

Contexto, não thread externa para o Kleber: CoelhoLog (`1a160b2f556fa5d1`) termina com Carlos em 2026-12-24 04:01Z, negociando a proposta revisada de Bruno (até 15% de desconto no piloto da Grande SP); Kleber está em Cc e a negociação é do Carlos.

### Anomalias de entrega (bounces) — incluídas nas 41

Várias mensagens de `Mail Delivery System`/`MAILER-DAEMON` (Skymail, Montes Claros, Limerpak, Google) são bounces/delays de envios anteriores — não são replies e não geram ação.

## Backlog (sem envio automático)

As 41 threads externas últimas acima são o backlog. Nenhuma foi respondida automaticamente. Ações que exigem humano:

1. **Hemmersbach (`1a2a2b498e353de8`)** — abrir e assinar o contrato BC 09.12.2026 no Zoko Sign (ação administrativa do Kleber; registrada no backlog anterior, não confirmada como concluída nesta execução).
2. **HCLTech (`1a2652de1144f688`)** — monitorar o feedback do cliente (resposta prevista 1ª/2ª semana de jan/2027); Kleber/Carlos. Sem envio agora.
3. **Pamella/ScanSource (`1a2a3248d995b771`)**, **Nicodemos/CLS (`1a2239c0dc35e8d9`)**, **Nadya/Sensitive (`1a267699c4065787`)**, **Elvis/2M (`1a2a235b62d8e91f`)**, **Primex (`1a255a1ccef449d8`)**, **AGIS (`1a2a25a8d9aa0269`)**, **BRA Case (`1a2a414b636033fd`)** e **Maqprint (`1a261965784d33fe`)** — threads do Carlos (Kleber em Cc ou ausente); Carlos/Commercial revisar e responder. Não são do Kleber.
4. **BTX (`1a264691f3666abc`)** e **AmbarTec (`1a21f0e4e2feb3a9`)** — threads encerradas por outbound de Kleber/Carlos; sem reenvio. BTX: Kleber deve enviar o parecer interno (não é reply).
5. **Thomas Groves (`1a25c4b97cee0252`)** — prospecção fria de aviação; não entra no funil de serviços/FE; sem resposta.
6. **CoelhoLog (`1a160b2f556fa5d1`)** — Carlos respondeu ao cliente em 04:01Z; Kleber em Cc. Acompanhar o retorno do Bruno; sem ação do Kleber nesta execução.

As demais ~35 Kleber-To são marketing/notificação/notice/pessoal/recibos/bounces e não pedem resposta.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 1068 mensagens / 911 inbound / 41 threads externas últimas não automatizadas; 0 envios manuais.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 19 linhas, SHA256 `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c`. `git diff` nos três vazio; `grep -c followup_sent` = 0 por desenho (envio manual seria `status: "sent"`, não `followup_sent`).
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `af5cf488cb6435491b6d202286be0948e69373f3` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `af5cf488cb6435491b6d202286be0948e69373f3`.

## Pós-mortem

- O que funcionou: a varredura Gmail independente com `threads get`/`internalDate` evitou decidir por ordem de lista; a classificação por papel separou Kleber-To de threads do Carlos (Pamella, Nicodemos, Nadya, Primex, Elvis, AGIS, BRA, Maqprint); reconheceu AmbarTec/BTX como encerradas por outbound e HCLTech como nota interna do fornecedor; o Hemmersbach foi classificado como ação administrativa, não reply. Nenhum envio duplicado.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". A filtragem de automação por domínio/assunto/categoria é necessária — sem ela, ~785 mensagens internas/notificações dominariam a lista. O `date` da lista carrega o offset do remetente e não é cronológico; o uso de `internalDate` corrigiu a ordenação. Os bounces são limpeza de lista, não replies. Thomas Groves é prospecção fria, não lead.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T0601Z.md`; commit `chore(reply-followup): report 20261224T0601Z — exit 0, 0 ledger signals, 0 manual sends, backlog 41 external-last threads (0 Kleber replies)`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync for reply-followup 20261224T0601Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API.
