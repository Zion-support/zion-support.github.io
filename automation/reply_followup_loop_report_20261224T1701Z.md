# Reply-followup loop — 2026-12-24T1701Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T17:01:01.845381+00:00",
  "run_id": "20261224-170101",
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

O script lê apenas três ledgers (`hot_followup_reply_ledger.jsonl`, `outreach_sent_history.jsonl`, `ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real.

Inventário de status (estável, sem diff desde o relatório de 1600Z):

- `lead-crm/ceo_outreach_ledger.jsonl` — 20 linhas: `sent` 18, vazias 2.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha: `send_blocked_analysis`.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas: `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, vazias 3.

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h`, paginação com `--page` até `nextPageToken` vazio (400 + 239 mensagens, token esvaziado na página 2). Resultado: 639 mensagens / 482+ threads / 0 erros de leitura. 103 mensagens `SENT`, 536 não-`SENT`; 308 não-`SENT` de remetente externo não-Kleber/Carlos, com 187 threads `UNREAD` (maioria notificações de GitHub/CI).

Delta desde o relatório de 1600Z: 16 mensagens externas / 14 threads — todas não comerciais:

- `Mail Delivery Subsystem` — Delay (13:59Z), retomada de bounce antigo;
- GitHub Actions / `kilo-code-bot` / `notifications@github.com` — CI e reviews de PR (13:51–13:59Z);
- ChatGPT `[Task Update]` (13:58Z);
- Airbnb (13:21Z e 13:53Z) e Alex do Homer (13:30Z) — pessoais/marketing.

Nenhuma resposta comercial externa nova após 16:00Z. Envios comerciais recentes, não respostas: 5 envios do Kleber desde 12:30 local (Conecta Soluções 12:34, AMC/Fox/Imart 12:52, AMP 13:34) e 15 mensagens de prospecção do Carlos (Disnorte 12:30 through UsiRER 13:58 local), os mais recentes AMP 16:34Z e UsiRER 16:58Z. Sem retorno externo ainda.

### Triagem das threads relevantes

| Thread | Última mensagem (UTC) | Dono / ação | Motivo |
|---|---|---|---|
| AmbarTec `1a21f0e4e2feb3a9` | 23/12 19:40:18 — agradecimento | Kleber última 19:30:44 | Backlog: revisão interna/documentação e próximo passo comercial. Não responder automaticamente. |
| BTX Systems `1a264691f3666abc` | 23/12 22:22:46 — "fico no aguardo" | Kleber respondeu 22:08:33 (minuta revisada) | Cliente ack após promessa de análise; thread encerrada. Sem reenvio. |
| Lanworks duplicata `1a2a7bb1093b08b3` | 24/12 11:06:23 — resend | Original `1a2a2db2c9af084c` respondido por Kleber 11:06:20Z | `duplicate_thread`; não reenviar. |
| Rei dos HDs `1a2a7f9a48617d15` | 24/12 12:33:36 — "não temos o modelo" | Thread de Carlos (Kleber em Cc) | Rotear a Carlos/Commercial. |
| Nadya / Sensitive Transportes `1a267699c4065787` | 23/12 15:45:24 — pede dados mínimos | Thread de Carlos (Kleber em Cc) | Rotear a Carlos/Commercial. |
| Nicodemos / CLS `1a2239c0dc35e8d9` | 23/12 17:56:06 — "seguimos à disposição" | Carlos encerrou 16:31:22 sem demanda ativa | Cliente ack após encerramento; thread fechada. |
| Thomas Groves / V2 Jets `1a25c4b97cee0252` | 23/12 18:05:26 — follow-up não solicitado | Externo | Sem ação. |
| Zendesk #128365864 `1a2a414b636033fd` | 1 mensagem interna | `commercial@` → `carlos@` | Kleber não é destinatário; rotear a Carlos/Commercial. |

Bounces (7 threads, operacionais, sem ação de reply): 5 falhas definitivas — `comercial@credencialrapida.com.br` (grupo inexistente/permissão), `gimavendas@uol.com`, `contato@stamplavras.ind.br`, `gelic@sea.sc.gov.br` e o grupo "comercial"; 2 ainda em retry — `vendas@biofibra.com.br` (30h restantes) e `contato@astralcloud.com.br` (66h restantes). Vale checar validação de lista antes do próximo envio em massa.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). A duplicata do Lanworks não foi rerespondida; AmbarTec e BTX ficam em backlog para a revisão interna do Kleber; as threads de Carlos/Nadya, CLS, Rei dos HDs e o caso Zendesk são rotear a Carlos/Commercial.

## Backlog

- **AmbarTec** (`1a21f0e4e2feb3a9`): última externa 23/12 19:40:18Z; Kleber última 19:30:44Z; pendente de revisão interna/documentação e próximo passo comercial. Não responder automaticamente.
- **BTX Systems** (`1a264691f3666abc`): Kleber já respondeu em 22:08:33Z (minuta revisada); Henrique aguarda análise de vigência, encerramento, aceite técnico e cobrança proporcional. Pendente do Kleber; cliente ack em 22:22:46Z.
- **Lanworks** (`1a2a7bb1093b08b3`): duplicata do inbound de 23/12 12:23Z, já respondida em `1a2a2db2c9af084c` (Kleber, 24/12 11:06:20Z); log `duplicate_thread`; não reenviar.
- **Rei dos HDs** (`1a2a7f9a48617d15`): fornecedor informou ausência do modelo; thread de Carlos (Kleber em Cc). Rotear a Carlos/Commercial.
- **Nadya / Sensitive Transportes** (`1a267699c4065787`): pede dados mínimos para a proposta; thread de Carlos (Kleber em Cc). Rotear a Carlos/Commercial.
- **Nicodemos / CLS** (`1a2239c0dc35e8d9`): fechada por Carlos sem demanda ativa; Kleber em Cc.
- **Thomas Groves / V2 Jets** (`1a25c4b97cee0252`): follow-up não solicitado; sem ação.
- **Bounces** (7 threads `Mail Delivery Subsystem`): 5 falhas definitivas + 2 retry; endereços/grupo inexistentes; checar validação de lista.
- **Caso Zendesk #128365864** (`1a2a414b636033fd`): resposta interna para Carlos; Kleber não é destinatário.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 639 mensagens / 2 páginas / `nextPageToken` vazio; 16 mensagens externas desde 1600Z / 14 threads, 0 acionáveis; 5 envios Kleber + 15 outbound Carlos desde 12:30 local; 0 envios manuais.
- Thread IDs: as 8 de negócio na tabela acima (AmbarTec, BTX, Lanworks duplicata/original, Rei dos HDs, Nadya, CLS, V2 Jets) + Zendesk `1a2a414b636033fd`; bounces `1a295fbe71d16379`, `1a2a0274833071df`, `1a2a4487c397d192`, `1a2a4dee1e3fe243`, `1a2a6b549b78bca6`, `1a2a6bc7091d4737`, `1a2a6d797106f449`.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com paginação (token vazio) e ordenação pelo header `Date` em UTC mostrou que, após 1600Z, só houve ruído de CI, bounce retry, promoções e digest interno; nenhuma resposta comercial humana que exija envio automático. Os 5 envios Kleber e 15 outbound Carlos recentes não criam sinal de reply. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1701Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.