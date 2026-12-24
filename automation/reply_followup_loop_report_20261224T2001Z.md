# Reply-followup loop — 2026-12-24T2001Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T20:01:10.824267+00:00",
  "run_id": "20261224-200110",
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

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. O `sent_map` (união dos três ledgers) tem 24 endereços e cobre qualquer destinatário que aparecesse como reply.

| Ledger | Linhas | Status |
|---|---:|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 20 | `sent` 18, vazias 2 |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `send_blocked_analysis` 1 |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `already_sent_ceo_reply` 3, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `sent_found` 1, vazias 3 |

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Scan de `newer_than:4h` com `--max 400`: **95 mensagens / 74 threads / `nextPageToken` vazio / 0 erros de leitura**. Janela 16:01Z–20:01Z. A janela de 24h anterior (1800Z) tinha 639 mensagens; a de 1905Z tinha 611. Delta 1905Z → 2001Z: **16 threads com última mensagem depois de 19:05:26Z** — 5 do Carlos (incluindo o thread interno HCLTech/LD), 9 de notificações GitHub/CI, 1 digest interno da ChatGPT e 1 externa humana (Richard Vieira).

Leitura completa dos 74 threads (headers `From`/`To`/`Cc`/`Date` do payload, ordenação pelo `Date` convertido para UTC). Todas as últimas mensagens por thread:

- 33 do Carlos (pipeline comercial/interno; Kleber só em `Cc` em várias) — não backlog do Kleber.
- 31 de notificações GitHub/CI (`notifications@github.com`, incl. `kilo-code-bot[bot]` e `github-actions[bot]`) — ruído de automação.
- 2 do Kleber (AMP `1a2a8e76203b7ce5` e Biofibra `1a2a0274833071df`) — outbound do próprio Kleber, não reply.
- 1 do ChatGPT (`[Task Update]`, digest interno) — sem ação.
- 1 do Homer (`ajuda@homer.com.br`, promoção) — spam/promoção.
- 1 do Samsung (`samsunglatam@br.email.samsung.com`, promoção; header sem data) — spam/promoção.
- 1 do Airbnb payout (`automated@airbnb.com`, R$ 7.288,21) — notificação financeira.
- 3 do Airbnb `express@airbnb.com` (Juliana 17:06:05Z, Monica 16:21:44Z, Bianco 17:13:49Z) — operacional/anfitrião.
- 1 do Richard Vieira (`richard.tktkshop@gmail.com`, "interesse em um imóvel", 20:00:48Z) — prospecção a frio da Praia Digital, não reply.

### Triagem das threads relevantes

| Thread | Última mensagem (UTC) | Dono / ação | Motivo |
|---|---|---|---|
| Richard Vieira `1a2a9a457104d126` | 24/12 20:00:48 — prospecção a frio | Externo (Praia Digital) | Sem ação de reply: cold pitch para construir páginas de imóveis; não é resposta a algo do Kleber. Backlog para revisão manual se houver interesse. |
| Airbnb Bianco `1a2a90b77a475113` | 24/12 17:13:49 — pede entrada às 16:00 | Kleber (anfitrião) | Backlog pessoal/operacional; responder no app Airbnb, não por email. |
| Airbnb Juliana `1a2a87ddd9b9d865` | 24/12 17:06:05 — consulta | Kleber (anfitrião) | Backlog pessoal; app Airbnb. |
| Airbnb Monica `1a2a8dbc893b4d4e` | 24/12 16:21:44 — informa cães/produtos | Kleber (anfitrião) | Informacional; sem resposta obrigatória. |
| Airbnb payout `1a2a8f8bedbf4f80` | 24/12 16:53:22 — R$ 7.288,21 | Airbnb | Notificação de payout; sem ação. |
| Homer `1a2a8e377ba98633` | 24/12 16:30:07 — promoção | `ajuda@homer.com.br` | Spam/promoção; sem ação. |
| Samsung `1a2a98d0d8196821` | header sem data — promoção | `samsunglatam@br.email.samsung.com` | Spam/promoção; sem ação. |
| ChatGPT `[Task Update]` `1a2a4798bf3a6eb5` | 24/12 19:23:00 — digest | OpenAI | Automação interna; sem ação. |
| AMP `1a2a8e76203b7ce5` | 24/12 16:34:26 — Kleber envia | Kleber (outbound) | Kleber é o remetente; não é reply. |
| Biofibra `1a2a0274833071df` | 23/12 23:47:38 — Kleber envia + 8 bounces | Kleber (outbound) | Bounce/delay de envio anterior; não é reply. |
| HCLTech/LD `1a232270ac89431c` | 24/12 19:14:21 — Carlos | Thread de Carlos (Kleber em Cc) | Rotear a Carlos/Commercial; não responder como Kleber. |
| Projeto Multi Vendor `1a2652de1144f688` | 24/12 19:13:40 — Carlos | Thread de Carlos (Kleber em Cc) | Fechado por Carlos; rotear se necessário. |
| AJA Tech `1a27b15afe9084b4` | 24/12 17:09:25 — Carlos | Thread de Carlos (Kleber em Cc) | Fechado por Carlos; rotear se necessário. |
| MOMENT `1a28b378edb26f1d` | 24/12 17:45:29 — Carlos | Thread de Carlos (Kleber em Cc) | Rotear a Carlos/Commercial; não responder como Kleber. |

As 33 threads outbound do Carlos (Kleber só em `Cc` ou participante secundário) não são backlog do Kleber. IDs das novas desde 1800Z estão na seção de backlog abaixo.

### Airbnb operacional (7 threads)

`1a2a90b77a475113` (17:13:49Z), `1a2a87ddd9b9d865` (17:06:05Z), `1a2a8dbc893b4d4e` (16:21:44Z), `1a2a8f8bedbf4f80` (16:53:22Z, payout), `1a2a84d2ed3dc6ad` (13:45:58Z, pedido de avaliação), `1a2a78ab8da8e940` (10:13:35Z, consulta da Juliana) e `1a2a45b70e8c4427` (23/12 19:23:04Z, avaliação). São notificações/reservas/pagamentos/avisos de hóspede, não replies comerciais. Verificar no app Airbnb se houver resposta pendente; não responder por email.

### Bounces (7 threads, inalterados)

`1a295fbe71d16379` (falha, `comercial@credencialrapida.com.br`), `1a2a4dee1e3fe243` (falha, grupo `comercial`), `1a2a6b549b78bca6` (falha, `gimavendas@uol.com`), `1a2a6bc7091d4737` (falha, `contato@stamplavras.ind.br`), `1a2a6d797106f449` (falha, `gelic@sea.sc.gov.br`), `1a2a0274833071df` (delay, `vendas@biofibra.com.br`, 30h restantes) e `1a2a4487c397d192` (delay, `contato@astralcloud.com.br`, 66h restantes). Operacionais, sem ação de reply; vale checar validação de lista antes do próximo envio em massa.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). A única mensagem externa humana nova (Richard) é prospecção a frio, não reply; ficou no backlog. As threads de FoxTI/AJA/MOMENT/HCLTech são do Carlos (Kleber em Cc) e devem ser rotadas a Carlos/Commercial.

## Backlog

- **Richard Vieira / Praia Digital** (`1a2a9a457104d126`): prospecção a frio sobre páginas de imóveis para imobiliárias em Bertioga. Sem reply automático; revisar manualmente só se houver interesse. Mensagem de 20:00:48Z, após o relatório de 1905Z.
- **Airbnb operacional** (7 threads acima): notificações/reservas/pagamentos/avisos; verificar no app se houver resposta pendente. 4 threads novas desde 1800Z; 3 antigas (10:13:35Z, 13:45:58Z, 23/12 19:23:04Z).
- **Thomas Groves / V2 Jets** (`1a25c4b97cee0252`): follow-up não solicitado; sem ação.
- **FoxTI** (`1a2a6a6c36d29f9e`), **AJA Tech** (`1a27b15afe9084b4`), **MOMENT** (`1a28b378edb26f1d`), **HCLTech/LD** (`1a232270ac89431c`) e **Projeto Multi Vendor** (`1a2652de1144f688`): threads do Carlos (Kleber em Cc); rotear a Carlos/Commercial.
- **Outbound do Carlos** (33 threads no scan de 4h, incluindo AzureTI `1a2a98af224c57f8`, INACE `1a2a98f861d7b831`, Medtronic `1a2a9a1121bf98d4`, Letek `1a2a93a1409662c3`, Videomart `1a2a93e2dda28569`, LineUp `1a2a945a2a7d30a4`, UsiRER `1a2a8fd5ac1e16af`, RMB `1a2a901f358df948`, i4 `1a2a9059b2b56b6a`, RQI `1a2a90cb61f6baf0`, Encanel `1a2a90d94cc7ee27`, Provare `1a2a91084ab99782`, Campo Doce `1a2a91527c947d1b`, Brago `1a2a917c64e7fccf`, COMMAQ `1a2a91b73dd271b7`, X3 `1a2a91f69c67633d`, Alimentos do Brasil `1a2a923c2210f76e`, A&M `1a2a92fd5188e3cd`, CVEDigital `1a2a93277c58b52f`, INACE `1a2a98f861d7b831`, AzureTI `1a2a98af224c57f8`, Medtronic `1a2a9a1121bf98d4` e as demais): pipeline do Carlos, não backlog do Kleber.
- **GitHub/CI** (9 threads novas desde 1905Z; 31 no total no scan de 4h): ruído de automação; sem ação.
- **ChatGPT `[Task Update]`** (`1a2a4798bf3a6eb5`): digest interno; sem ação.
- **Bounces** (7 threads acima): 5 falhas definitivas + 2 retry; checar validação de lista.
- **Ruído** (promoções Homer/Samsung, newsletters, calendário): sem ação.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 95 mensagens / 74 threads / `--max 400` / `nextPageToken` vazio / 0 erros; delta 1905Z: 16 threads (5 Carlos, 9 GitHub/CI, 1 ChatGPT, 1 externa); 10 threads com última externa/não-Carlos (7 externas: 3 Airbnb operacionais, 1 payout, 2 promoções, 1 cold pitch; 3 não-clientes: 2 outbound do Kleber, 1 digest interno); 0 replies B2B acionáveis para Kleber.
- Thread IDs: 33 do Carlos (inclui 4 da tabela), 2 do Kleber (inclui 2 da tabela), 1 do ChatGPT (na tabela), 7 externas (inclui Richard + 3 Airbnb da tabela) e 31 de notificações GitHub/CI. Total: 74 threads no scan de 4h.
- `git status` nos três ledgers: limpo (sem diff).
- Branch: `deliver-homepage-sanity-20261114` (verificado antes do commit).

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com `--max 400`, token vazio, ordenação pelo header `Date` em UTC e leitura completa dos headers mostrou que, desde 1905Z, houve 16 threads: 5 do Carlos (incluindo o interno HCLTech/LD), 9 de notificações GitHub/CI, 1 digest da ChatGPT e 1 prospecção a frio de Richard Vieira. Nenhuma resposta comercial humana de Kleber. A janela de 4h confirma 95 mensagens / 74 threads, com 7 últimas externas (3 Airbnb operacionais, 1 payout, 2 promoções, 1 cold pitch) e 3 não-clientes (2 outbound do Kleber, 1 digest interno). O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. O cold pitch de Richard ficou no backlog; não houve envio. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T2001Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.