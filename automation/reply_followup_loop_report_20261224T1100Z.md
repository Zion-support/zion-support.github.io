# Reply-followup loop — 2026-12-24T1100Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T11:00:53.344220+00:00", "run_id": "20261224-110053", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Registros manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como "não reply" (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução:

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 20 linhas — 18 `sent`, 2 sem status. Nenhum `followup_sent` (envio manual usa `status: "sent"`). Última linha 2026-12-24T11:06:20Z (reply Lanworks, nesta execução).

SHA256 dos três antes/depois (o ledger do CEO mudou por causa do append manual; os outros dois não):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (sem alteração).
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (sem alteração).
- `ceo_outreach_ledger.jsonl`: `031d86d4c0aa816bbef2ec842dcc94093a96f21b13739f9bc008653f2a2cc56c` (19 linhas, antes) → `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a` (20 linhas, depois).

`git diff` no ledger do CEO: **1 insertion(+), 0 deletions**; a linha nova termina em CRLF e os 5 últimos registros ficaram CRLF (o arquivo já tinha 4 linhas com LF antigo — pré-existente, não tocada). `grep -c followup_sent` = 0 por desenho.

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -j --max 400 "newer_than:24h"` paginado com `--page`: **895 mensagens**, 3 páginas, `nextPageToken` vazio (sem truncamento em 400; janela 2026-12-23 11:00Z–2026-12-24 11:00Z).
- **84 threads** com remetente externo não-Zion/não-noreply.
- **53 threads** cuja última mensagem é externa e está endereçada a Kleber (não a Carlos) antes do reply manual; depois do reply, **52**.
- Leitura por `threads get -j` nessas threads, ordenada por `internalDate`/header `Date` em UTC — não pela `date` da lista (que carrega o offset do remetente e não é cronológica).
- **1 reply manual** enviado (Lanworks); **0 envios do script**.

### Manual send (1)

| Campo | Valor |
|---|---|
| Thread | `1a2a2db2c9af084c` — Lanworks / Procedimento para consulta de preços |
| Mensagem enviada | `1a2a7bb02b08acfc` (2026-12-24T11:06:20Z) |
| Para / CC | `loja@lanworks.com.br` / `commercial@ziontechgroup.com` |
| Assunto | `Re: Procedimento para consulta de preços na Lanworks` |
| Verificação | `threads get -j`: última mensagem = `1a2a7bb02b08acfc`; To/CC corretos; `In-Reply-To` e `References` apontando para `<1798028601.2750521.927816@de-fra-smtpin10.hostinger.io>`; labels `SENT`; thread com 2 mensagens |

Conteúdo: ack do procedimento de consulta de preços e pedido do link do Edital/TR e dos detalhes do portal, caso o processo seja de órgão público, para avaliar participação no certame. Sem reserva, compra ou aprovação.

### Backlog (sem envio automático)

1. **Hemmersbach (`1a2a2b498e353de8`)** — lembrete automático de assinatura do contrato BC 09.12.2026 no Partner Management Central. É ação administrativa do Kleber (abrir/assinar no portal), não reply por e-mail.
2. **HCLTech (`1a2652de1144f688`)** — nota interna do fornecedor: aguardando feedback do cliente, previsão 1ª/2ª semana de jan/2027. Kleber já deu status em 21–22/12; monitorar, sem envio agora.
3. **AmbarTec (`1a21f0e4e2feb3a9`)** — fecho cortês de Livonio ("ficamos à disposição... é só nos acionar"). Sem reply necessário.
4. **BTX Systems (`1a264691f3666abc`)** — cliente "Ok, fico no aguardo!" após o parecer de recebimento/ análise de Kleber (22:08:33Z). O parecer sobre a minuta revisada continua pendente do Kleber; não reenviar mensagem ao cliente.
5. **Thomas Groves / V2 Jets (`1a25c4b97cee0252`)** — prospecção fria de aviação executiva com follow-up; não é lead de serviços/FE e não pede resposta comercial. Sem resposta.
6. **Threads do Carlos / Commercial** (Pamella/ScanSource `1a2a3248d995b771`, Nicodemos/CLS `1a2239c0dc35e8d9`, Nadya/Sensitive `1a267699c4065787`, Elvis/2M `1a2a235b62d8e91f`, Primex `1a255a1ccef449d8`, HLTI `1a22b2c2ec87e007`, Agis `1a2a25a8d9aa0269`, BRA Support `1a2a414b636033fd`) — Kleber só em Cc ou participante; não é dele responder. Esta execução não novas inbound nesse conjunto; o triaje anterior já as registra como do Carlos.
7. **Newsletters, promoções, notificações automáticas, boas-vindas de reserva e saudações** (MonetizeMore, Restaurante Jangada, Geekflare, HeyGen, Alexandre Tili, TikTok Shop, Bradesco, Meta, Kenlo, LATAM Pass, Rip Curl, Duolingo, Makeitfuture, Airbnb, Airan, OMC, Associação Riviera, BTG, Itaú, Vodanet, Google Calendar etc.) — sem pedido ou sem ação de reply.
8. **Bounces/delays de outbound do Kleber (11 threads, limpeza de lista, não replies)** — `1a2a2a4d1fcdcf9a` (11:24Z), `1a2a2ac10b9f2b83` (11:32Z), `1a292c9633027160` (12:24Z), `1a2a2e6ff8eccd63` (12:36Z), `1a2a2e87029622e5` (12:37Z, Undelivered), `1a2a4dee1e3fe243` (21:46Z), `1a2a4487c397d192` (00:10Z, Delay), `1a295fbe71d16379` (05:19Z), `1a2a6b549b78bca6` (06:20Z), `1a2a6bc7091d4737` (06:28Z), `1a2a6d797106f449` (06:57Z). Limpar os endereços das listas ativas; não geram follow-up.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Contagens: 895 mensagens / 3 páginas / `nextPageToken` vazio; 84 threads externas; 53 threads Kleber-addressed com última externa antes do reply; 1 reply manual; 52 restantes; 5 não-promocionais (Hemmersbach, HCLTech, AmbarTec, BTX, Thomas).
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 20 linhas, SHA256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`. `git diff --numstat` no ledger = `1 0`; `grep -c followup_sent` = 0.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `d756bec4dd2284fb879156d8c38eb84b2f874dc3` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `d756bec4dd2284fb879156d8c38eb84b2f874dc3`.
- Ledger no index/commit com `core.autocrlf=false`: SHA do blob do index `==` SHA local (`74021a7c...`), preservando CRLF. `git diff --check` sinaliza o CRLF do arquivo como "trailing whitespace" (estilo pré-existente do jsonl); não é alteração de conteúdo.
- A janela de 24h foi lida por completo (3 páginas, sem token final); não houve addendum de janela curta porque o `--max 400` não truncou (895 > 400, por isso a paginação explícita).

## Pós-mortem

- O que funcionou: a paginação explícita por `--page` evitou o truncamento silencioso em 400 (895 > 400); a leitura por thread e a ordenação por `internalDate` corrigiram a decisão de todas as threads com múltiplas mensagens; a separação por papel (Kleber vs Carlos/Cc-only) manteve as threads do Carlos fora do escopo; o append do ledger em binário com `b"\r\n"` e `core.autocrlf=false` preservou CRLF e manteve `git diff` em 1 insertion.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como "0 sinais de ledger", nunca como "0 respostas". A janela de 24h gerou 895 mensagens / 84 threads, muito mais que a janela de 6h usada antes (179 / 12) — um parâmetro de janela explícito no relatório ajudaria. Corpos HTML/quoted-printable às vezes chegam garbled; o triaje precisou de fallback de decodificação (quopri + strip de tags) para ler Lanworks, AmbarTec, Thomas e Shriparna. O triaje de 53 threads é pesado; priorizar threads com última mensagem externa não-promocional reduziria o ruído.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

Relatório em `automation/reply_followup_loop_report_20261224T1100Z.md`; commit `chore(reply-followup): report 20261224T1100Z — exit 0, 0 ledger signals, 1 manual send (Lanworks), 895 Gmail messages / 84 external threads / 52 backlog threads`; SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync reply-followup 20261224T1100Z`; `git ls-remote` + push FF; checagem local == origin == ls-remote == GitHub API (sem amend/force).