# Reply-followup loop — 2026-12-24T1905Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T19:01:26.355897+00:00",
  "run_id": "20261224-190126",
  "mode": "reply_followup",
  "reply_signals_found": 0,
  "send_attempted": 0,
  "send_succeeded": 0,
  "send_failed": 0,
  "selected": [],
  "errors": []
}
```

## Por que 0 sinais no ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. Além disso, os 24 endereços do `sent_map` (união dos três ledgers) já cobrem qualquer destinatário que aparecesse como reply.

| Ledger | Linhas | Status |
|---|---:|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 20 | `sent` 18, vazias 2 |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `send_blocked_analysis` 1 |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `already_sent_ceo_reply` 3, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `sent_found` 1, `no_reply` 1, `draft_ceo_reply` 1, vazias 1 |

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Scan completo de `newer_than:24h` com paginação: **611 mensagens / 2 páginas (400 + 211) / `nextPageToken` vazio / 0 erros de leitura**. Janela anterior (1800Z) tinha 639 mensagens; delta desde então: **14 mensagens / 12 threads**.

Delta 1800Z → 1905Z, por thread:

- GitHub Actions/CI: 8 mensagens / 7 threads (notificações de PR run failed, security advisory e comentários de bots) — ruído.
- FoxTI `1a2a6a6c36d29f9e`: 2 mensagens (inbound `atendimento@foxti.com.br` 15:22Z + Carlos 15:27Z) — thread de Carlos, Kleber só em `Cc`.
- ChatGPT `[Task Update]` `1a2a4798bf3a6eb5`: 1 mensagem — automação interna, sem ação.
- Carlos outbound: 3 mensagens / 3 threads (Letek `1a2a93a1409662c3`, Videomart `1a2a93e2dda28569`, LineUp `1a2a945a2a7d30a4`) — pipeline do Carlos, Kleber só em `Cc`.

Nenhuma resposta comercial nova de Kleber. A janela `newer_than:4h` trouxe 102 mensagens / 41 candidatas / 38 threads; foram buscadas 43 threads (incluindo as 46 do triagem de 1800Z com última mensagem ≥ 15:00Z e `last_is_self=false`), todas com leitura OK. Da última mensagem por thread: 37 são outbound do Carlos (Kleber apenas em `Cc`) e 6 são externas a Kleber:

1. `1a2a8bee74d3ec42` — notificação de evento `calendar-notification@google.com` (15:50:12Z), automação interna.
2. `1a2a8dbc893b4d4e` — Airbnb, Monica 16:21:44Z (hóspedes são cães e vão levar produtos).
3. `1a2a8e377ba98633` — promoção do Homer `ajuda@homer.com.br` (16:30:07Z).
4. `1a2a8f8bedbf4f80` — Airbnb, pagamento de R$ 7.288,21 BRL `automated@airbnb.com` (16:53:22Z).
5. `1a2a87ddd9b9d865` — Airbnb, Juliana 17:06:05Z (pedido de indicação de diarista).
6. `1a2a90b77a475113` — Airbnb, Bianco 17:13:49Z (pedido de entrada antecipada às 16:00).

Nenhuma delas é reply comercial para Kleber: 3 são operacionais/pessoais do Airbnb (anfitrião), 1 é notificação de payout, 1 é evento automático e 1 é promoção/spam. A notificação do evento e o payout não pedem resposta; o Homer é spam. Os Airbnb ficam para verificação/resposta no app, não por email.

Correções de método: thread list order não é cronologia — todas as decisões usaram o header `Date` convertido para UTC; `From`/`To` foram lidos dos headers do payload (não do `snippet`); o parser aceitou `internalDate` em ms string e o sufixo `(UTC)` em alguns headers. A triagem de 1800Z tinha um `threadId` errado para Thomas Groves/V2 Jets (`1a27b15afe9084b4` é o thread da AJA Tech, não o da V2 Jets); o thread real é `1a25c4b97cee0252`, com 2 mensagens e última em 23/12 18:05:26Z.

### Triagem das threads relevantes

| Thread | Última mensagem (UTC) | Dono / ação | Motivo |
|---|---|---|---|
| Thomas Groves / V2 Jets `1a25c4b97cee0252` | 23/12 18:05:26 — follow-up não solicitado | Externo | Sem ação (classificação anterior mantida). |
| Airbnb Bianco `1a2a90b77a475113` | 24/12 17:13:49 — pede entrada às 16:00 | Kleber (anfitrião) | Backlog pessoal/operacional; decidir e responder no app Airbnb, não por email. |
| Airbnb Juliana `1a2a87ddd9b9d865` | 24/12 17:06:05 — pede indicação de diarista | Kleber (anfitrião) | Backlog pessoal; app Airbnb. |
| Airbnb Monica `1a2a8dbc893b4d4e` | 24/12 16:21:44 — informa cães/produtos | Kleber (anfitrião) | Informacional; sem resposta obrigatória. |
| Airbnb payout `1a2a8f8bedbf4f80` | 24/12 16:53:22 — R$ 7.288,21 | Airbnb | Notificação de payout; sem ação. |
| Calendar `1a2a8bee74d3ec42` | 24/12 15:50:12 — evento automático | Google | Sem ação. |
| Homer `1a2a8e377ba98633` | 24/12 16:30:07 — promoção | `ajuda@homer.com.br` | Spam/promoção; sem ação. |
| FoxTI `1a2a6a6c36d29f9e` | 24/12 18:27:20 — Carlos valida R$ 795.185,00/G610 | Thread de Carlos (Kleber em Cc) | Rotear a Carlos/Commercial; não responder como Kleber. |
| AJA Tech `1a27b15afe9084b4` | 24/12 17:09:25 — Carlos responde Jose Luiz | Thread de Carlos (Kleber em Cc) | Fechado por Carlos; rotear se necessário. |

As 37 threads outbound do Carlos (Kleber só em `Cc`) não são backlog do Kleber. IDs: `1a2a8942d723b834`, `1a2a89ea5741083b`, `1a2a8a08f8d5f081`, `1a2a8a72e6785ebc`, `1a2a8ad3ae12af02`, `1a2a8b46eb8d514b`, `1a2a8bc3b0b18856`, `1a2a8c018f2111e6`, `1a2a8c50190035f6`, `1a2a8cc241badc36`, `1a2a8d1fa4a1fc71`, `1a2a8d5dc3c2b612`, `1a2a8d99057aa4a8`, `1a2a8dff071dc9d8`, `1a2a8e5f8e676ef3`, `1a2a8e9cfbcb058d`, `1a2a8efa2673e41b`, `1a2a8f359c5d4e6c`, `1a2a8fd5ac1e16af`, `1a2a901f358df948`, `1a2a9059b2b56b6a`, `1a27b15afe9084b4`, `1a2a90cb61f6baf0`, `1a2a90d94cc7ee27`, `1a2a91084ab99782`, `1a2a91527c947d1b`, `1a2a917c64e7fccf`, `1a2a91b73dd271b7`, `1a2a91f69c67633d`, `1a2a923c2210f76e`, `1a28b378edb26f1d`, `1a2a92fd5188e3cd`, `1a2a93277c58b52f`, `1a2a93a1409662c3`, `1a2a93e2dda28569`, `1a2a945a2a7d30a4`, `1a2a6a6c36d29f9e`.

### Airbnb operacional (7 threads)

`1a2a90b77a475113` (17:13:49Z), `1a2a87ddd9b9d865` (17:06:05Z), `1a2a8dbc893b4d4e` (16:21:44Z), `1a2a8f8bedbf4f80` (16:53:22Z), `1a2a84d2ed3dc6ad` (13:45:58Z, pedido de avaliação), `1a2a78ab8da8e940` (10:13:35Z, consulta da Juliana) e `1a2a45b70e8c4427` (23/12 19:23:04Z, avaliação). São notificações/reservas/pagamentos/avisos de hóspede, não replies comerciais. Verificar no app Airbnb se houver resposta pendente (ex.: Juliana, 10:13:35Z); não responder por email.

### Bounces (7 threads, inalterados)

`1a295fbe71d16379` (falha, `comercial@credencialrapida.com.br`), `1a2a4dee1e3fe243` (falha, grupo `comercial`), `1a2a6b549b78bca6` (falha, `gimavendas@uol.com`), `1a2a6bc7091d4737` (falha, `contato@stamplavras.ind.br`), `1a2a6d797106f449` (falha, `gelic@sea.sc.gov.br`), `1a2a0274833071df` (delay, `vendas@biofibra.com.br`, 30h restantes) e `1a2a4487c397d192` (delay, `contato@astralcloud.com.br`, 66h restantes). Operacionais, sem ação de reply; vale checar validação de lista antes do próximo envio em massa.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). As threads de FoxTI/AJA são do Carlos (Kleber em Cc) e devem ser rotadas a Carlos/Commercial; Thomas fica sem ação; Airbnb fica para verificação no app, não por email.

## Backlog

- **Airbnb operacional** (7 threads acima): notificações/reservas/pagamentos/avisos; verificar no app se houver resposta pendente. 4 threads novas desde 1800Z; 3 antigas (10:13:35Z, 13:45:58Z, 23/12 19:23:04Z).
- **Thomas Groves / V2 Jets** (`1a25c4b97cee0252`): follow-up não solicitado; sem ação.
- **FoxTI** (`1a2a6a6c36d29f9e`) e **AJA Tech** (`1a27b15afe9084b4`): threads de Carlos (Kleber em Cc); rotear a Carlos/Commercial.
- **Outbound do Carlos** (37 threads no scan de 4h): pipeline do Carlos, não backlog do Kleber; IDs acima.
- **GitHub/CI** (7 threads novas desde 1800Z; 8 mensagens): ruído de automação; sem ação.
- **ChatGPT `[Task Update]`** (`1a2a4798bf3a6eb5`): digest interno; sem ação.
- **Bounces** (7 threads acima): 5 falhas definitivas + 2 retry; checar validação de lista.
- **Ruído** (promoções, newsletters, calendário): sem ação.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 611 mensagens / 2 páginas (400 + 211) / `nextPageToken` vazio / 0 erros; delta 1800Z: 14 mensagens / 12 threads; janela 4h: 102 mensagens / 41 candidatas / 43 threads buscadas / 0 erros; 6 últimas externas (3 Airbnb operacionais, 1 payout, 1 evento, 1 promoção); 0 actionable Kleber-owned B2B.
- Thread IDs: as 9 da tabela acima + 37 outbound do Carlos + 7 Airbnb + 7 bounces + 7 GitHub/CI + 1 ChatGPT + Thomas. Total de threads consultadas: 43 no scan de 4h (incluindo o thread real da V2 Jets fora desse conjunto).
- `git status` nos três ledgers: limpo (sem diff).

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com paginação (token vazio), ordenação pelo header `Date` em UTC e leitura completa dos headers mostrou que, desde 1800Z, só houve notificações GitHub/CI, outbound do Carlos, o thread FoxTI (Carlos, Kleber em Cc) e um digest interno da ChatGPT; nenhuma resposta comercial humana de Kleber. A janela de 4h confirma: 37 outbound do Carlos, 6 externas operacionais/pessoais/spam e zero replies B2B para Kleber. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. A correção do `threadId` errado da triagem de 1800Z (Thomas) evita tratar a AJA Tech como V2 Jets. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1905Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.