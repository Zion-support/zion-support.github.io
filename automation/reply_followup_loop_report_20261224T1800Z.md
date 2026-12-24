# Reply-followup loop — 2026-12-24T1800Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T18:00:40.635183+00:00",
  "run_id": "20261224-180040",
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

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real.

| Ledger | Linhas | Status |
|---|---:|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 20 | `sent` 18, vazias 2 |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `send_blocked_analysis` 1 |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, vazias 3 |

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h`, paginação com `--page` até `nextPageToken` vazio (página 1: 400 mensagens; página 2: 239; token vazio). Resultado: **639 mensagens / 458 threads / 0 erros de leitura**. Labels: `SENT` 99, `UNREAD` 540, `INBOX` 533 (labels sobrepostos).

Última mensagem por thread, ordenada pelo header `Date` em UTC: 290 com Kleber/Carlos como remetente, 1 interna de outro endereço, 167 externas. Das 167 externas: 134 ruído (newsletters, notificações, calendário, bounces, promoções) e 33 não ruído. Das 33: 30 para Kleber em `To`, 1 para Carlos em `To` (Rei dos HDs, Kleber só em `Cc`) e 2 sem Kleber/Carlos (Baccarelli auto-e-mail; Mt. Hood para `kleber@ztg.com.br`).

Delta desde o relatório de 1701Z: **28 threads** com última mensagem após 17:01Z — 14 outbound do Carlos (fora do escopo de Kleber), 12 ruído (11 GitHub/CI + 1 `[Task Update]` da ChatGPT) e 2 operacionais Airbnb. Nenhuma resposta comercial nova de Kleber. A varredura inclui 18:03:31Z (GitHub Actions), depois do loop às 18:00:40Z.

Correção de fuso: o prefilter por data da lista e o scan completo por thread concordam — **0 threads externas não ruído fora do prefilter** (`miss=0`). Não houve thread escondida por offset de fuso.

### Triagem das threads relevantes

| Thread | Última mensagem (UTC) | Dono / ação | Motivo |
|---|---|---|---|
| AmbarTec `1a21f0e4e2feb3a9` | 23/12 19:40:18 — agradecimento | Kleber última 19:30:44 | Backlog: revisão interna/documentação e próximo passo comercial. Não responder automaticamente. |
| BTX Systems `1a264691f3666abc` | 23/12 22:22:46 — "fico no aguardo" | Kleber respondeu 22:08:33 (minuta revisada) | Cliente ack após promessa de análise; thread encerrada. Sem reenvio. |
| Lanworks duplicata `1a2a7bb1093b08b3` | 24/12 11:06:23 — resend | Original `1a2a2db2c9af084c` respondido por Kleber 11:06:20Z | `duplicate_thread`; não reenviar. |
| Rei dos HDs `1a2a7f9a48617d15` | 24/12 12:33:36 — "não temos o modelo" | Thread de Carlos (Kleber em Cc) | Rotear a Carlos/Commercial. |
| Thomas Groves / V2 Jets `1a25c4b97cee0252` | 23/12 18:05:26 — follow-up não solicitado | Externo | Sem ação (classificação anterior mantida). |
| Zendesk #128365864 `1a2a414b636033fd` | 1 mensagem interna | `commercial@` → `carlos@` | Kleber não é destinatário; rotear a Carlos/Commercial. |

### Airbnb operacional (7 threads)

`1a2a90b77a475113` (17:13:49Z), `1a2a87ddd9b9d865` (17:06:05Z), `1a2a8dbc893b4d4e` (16:21:44Z), `1a2a8f8bedbf4f80` (16:53:22Z), `1a2a84d2ed3dc6ad` (13:45:58Z), `1a2a78ab8da8e940` (10:13:35Z, consulta da Juliana) e `1a2a45b70e8c4427` (23/12 19:23:04Z, avaliação). São notificações/reservas/pagamentos/avisos de hóspede, não replies comerciais. Verificar no app Airbnb se houver resposta pendente (ex.: Juliana, 10:13:35Z); não responder por email.

### Bounces (7 threads)

`1a295fbe71d16379` (falha, `comercial@credencialrapida.com.br`), `1a2a4dee1e3fe243` (falha, grupo `comercial`), `1a2a6b549b78bca6` (falha, `gimavendas@uol.com`), `1a2a6bc7091d4737` (falha, `contato@stamplavras.ind.br`), `1a2a6d797106f449` (falha, `gelic@sea.sc.gov.br`), `1a2a0274833071df` (delay, `vendas@biofibra.com.br`, 30h restantes) e `1a2a4487c397d192` (delay, `contato@astralcloud.com.br`, 66h restantes). Operacionais, sem ação de reply; vale checar validação de lista antes do próximo envio em massa.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). A duplicata do Lanworks não foi rerespondida; AmbarTec e BTX ficam em backlog para a revisão interna do Kleber; as threads de Carlos/Rei e o caso Zendesk são rotear a Carlos/Commercial; Thomas fica sem ação. Airbnb fica para verificação no app, não por email.

## Backlog

- **AmbarTec** (`1a21f0e4e2feb3a9`): última externa 23/12 19:40:18Z; Kleber última 19:30:44Z; pendente de revisão interna/documentação e próximo passo comercial. Não responder automaticamente.
- **BTX Systems** (`1a264691f3666abc`): Kleber já respondeu em 22:08:33Z (minuta revisada); Henrique aguarda análise de vigência, encerramento, aceite técnico e cobrança proporcional. Pendente do Kleber; cliente ack em 22:22:46Z.
- **Lanworks** (`1a2a7bb1093b08b3`): duplicata do inbound de 23/12 12:23Z, já respondida em `1a2a2db2c9af084c` (Kleber, 24/12 11:06:20Z); log `duplicate_thread`; não reenviar.
- **Rei dos HDs** (`1a2a7f9a48617d15`): fornecedor informou ausência do modelo; thread de Carlos (Kleber em Cc). Rotear a Carlos/Commercial.
- **Thomas Groves / V2 Jets** (`1a25c4b97cee0252`): follow-up não solicitado; sem ação.
- **Caso Zendesk #128365864** (`1a2a414b636033fd`): resposta interna para Carlos; Kleber não é destinatário.
- **Airbnb operacional** (7 threads acima): notificações/reservas/pagamentos/avisos; verificar no app se houver resposta pendente.
- **Bounces** (7 threads acima): 5 falhas definitivas + 2 retry; checar validação de lista.
- **Outbound do Carlos** (14 threads após 1701Z): pipeline do Carlos, não backlog do Kleber; IDs `1a2a93277c58b52f`, `1a2a92fd5188e3cd`, `1a28b378edb26f1d`, `1a2a923c2210f76e`, `1a2a91f69c67633d`, `1a2a91b73dd271b7`, `1a2a917c64e7fccf`, `1a2a91527c947d1b`, `1a2a91084ab99782`, `1a2a90d94cc7ee27`, `1a2a90cb61f6baf0`, `1a27b15afe9084b4`, `1a2a9059b2b56b6a`, `1a2a901f358df948`.
- **Ruído** (12 threads após 1701Z): 11 GitHub/CI + 1 `[Task Update]` da ChatGPT; sem ação.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 639 mensagens / 458 threads / 0 erros; 2 páginas (400 + 239), `nextPageToken` vazio; 28 threads após 1701Z (14 Carlos, 12 ruído, 2 Airbnb); 0 actionable; 0 prefilter misses.
- Thread IDs: as 8 de negócio/operação na tabela e seções acima (AmbarTec, BTX, Lanworks duplicata/original, Rei dos HDs, V2 Jets, Zendesk, 7 Airbnb, 7 bounces) + 14 outbound do Carlos + 12 ruído após 1701Z.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com paginação (token vazio), ordenação pelo header `Date` em UTC e scan completo de 458 threads mostrou que, após 1701Z, só houve outbound do Carlos, notificações GitHub/CI, operacionais Airbnb e um `[Task Update]` da ChatGPT; nenhuma resposta comercial humana que exija envio automático. Os 5 envios Kleber e 15 outbound Carlos recentes (até 1701Z) não criam sinal de reply. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1800Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.