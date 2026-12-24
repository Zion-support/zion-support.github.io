# Reply-followup loop — 2026-12-24T1600Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T16:00:57.165956+00:00",
  "run_id": "20261224-160057",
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

Inventário de status (estável, sem diff):

- `lead-crm/ceo_outreach_ledger.jsonl` — 20 linhas: `sent` 18, vazias 2.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha: `send_blocked_analysis`.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas: `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, vazias 3.

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:2h` (cobre tudo depois do relatório de 1500Z), paginação com `--max 400`; `nextPageToken` vazio na primeira página. Resultado: 55 mensagens / 48 threads / todas lidas em `/j` / 0 erros de leitura. 11 threads com última mensagem externa envolvendo Kleber/Carlos.

| Thread | Última mensagem (UTC) | Dono / ação | Motivo |
|---|---|---|---|
| Qatar Airways `1a2a862d06b7c508` | 24/12 14:09:37 | Externo — nenhuma | Promoção festiva, sem pergunta |
| kilo-code-bot `1a2a87194412ddd2` | 24/12 14:25:44 | Interno — nenhuma | Comentário de review do PR #979 (Kleber em Cc) |
| kilo-code-bot `1a2a873dfdf7e0e2` | 24/12 14:28:14 | Interno — nenhuma | Comentário de review do PR #980 |
| Airbnb `1a2a87ddd9b9d865` | 24/12 14:39:09 | Pessoal — nenhuma | Pré-aprovação de reserva (Riviera) |
| Google Calendar `1a2a888005a146ed` | 24/12 14:50:14 | Automático — nenhuma | Checkpoint diário CEO-ops |
| kilo-code-bot `1a2a88a0300e9269` | 24/12 14:52:25 | Interno — nenhuma | Comentário de review do PR #981 |
| kilo-code-bot `1a2a8ad33d05fd68` | 24/12 15:30:50 | Interno — nenhuma | Comentário de review do PR #982 |
| Google Calendar `1a2a8bee74d3ec42` | 24/12 15:50:12 | Automático — nenhuma | Revisão semanal do pipeline de discovery |
| kilo-code-bot `1a2a8c16d7659e07` | 24/12 15:52:55 | Interno — nenhuma | Comentário de review do PR #983 |
| github-actions `1a2a303803e201bf` | 24/12 15:55:46 | Interno/CI — nenhuma | Falha de workflow (lint) |
| ChatGPT `1a2a4798bf3a6eb5` | 24/12 15:55:51 | Interno — nenhuma | Digest `[Task Update]` |

Re-check com `newer_than:1h`: 29 mensagens / token vazio; 14 saídas comerciais novas (5 Kleber, 9 Carlos) na faixa 15:14–16:04Z e nenhuma entrada externa pendente. São envios comerciais recentes, não respostas a tratar.

### Itens operacionais observados (não são respostas)

- 14 envios comerciais novos de Kleber/Carlos (AMC Hidráulica, Fox Automação, Imart Marrara, Conecta Soluções, IF Informática, Filipe Alvim + Zion, Promasul, P2 Distribuidor, ASJ Logística, Belluno, Disnorte, Basso, RFQ HP Z2, Onnix Têxtil) — sem retorno externo ainda.
- Falhas de CI do GitHub Actions e digests `[Task Update]` — rotina interna, sem ação comercial.
- Nenhum bounce novo na janela.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). A duplicata do Lanworks não foi rerespondida; AmbarTec e BTX ficam em backlog para a revisão interna do Kleber; as threads de Carlos/Nadya, CLS, Rei dos HDs e o caso Zendesk são rotear a Carlos/Commercial.

## Backlog

- **AmbarTec** (`1a21f0e4e2feb3a9`): última externa 23/12 19:40Z (agradecimento); Kleber última 19:30Z; pendente de revisão interna/documentação e próximo passo comercial. Não responder automaticamente.
- **BTX Systems** (`1a264691f3666abc`): Kleber já respondeu em 22:08Z (minuta revisada); Henrique aguarda análise de vigência, encerramento, aceite técnico e cobrança proporcional. Pendente do Kleber.
- **Lanworks** (`1a2a7bb1093b08b3`): duplicata do inbound de 23/12 12:23Z, já respondida em `1a2a2db2c9af084c` (Kleber, 24/12 11:06:20Z); log `duplicate_thread`; não reenviar.
- **Rei dos HDs** (`1a2a7f9a48617d15`): fornecedor informou ausência do modelo; thread de Carlos (Kleber em Cc). Rotear a Carlos/Commercial.
- **Nadya / Sensitive Transportes** (`1a267699c4065787`): pede dados mínimos para a proposta; thread de Carlos (Kleber em Cc). Rotear a Carlos/Commercial.
- **Nicodemos / CLS** (`1a2239c0dc35e8d9`): fechada por Carlos sem demanda ativa; Kleber em Cc.
- **Thomas Groves / V2 Jets** (`1a25c4b97cee0252`): follow-up não solicitado; sem ação.
- **Bounces** (6 threads `Mail Delivery Subsystem`): endereços inexistentes/grupo "comercial"; checar validação de lista.
- **Caso Zendesk #128365864** (`1a2a414b636033fd`): resposta interna para Carlos; Kleber não é destinatário.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 55 mensagens / 48 threads / 11 external-last / 0 acionáveis; re-check 1h 29 mensagens / token vazio / 0 envios.
- Thread IDs: as 11 listadas na tabela acima; backlog AmbarTec `1a21f0e4e2feb3a9`, BTX `1a264691f3666abc`, Lanworks original `1a2a2db2c9af084c`/duplicata `1a2a7bb1093b08b3`, Rei dos HDs `1a2a7f9a48617d15`, Nadya `1a267699c4065787`, CLS `1a2239c0dc35e8d9`, V2 Jets `1a25c4b97cee0252`.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com paginação (token vazio) e ordenação pelo header `Date` em UTC mostrou que as últimas mensagens externas são promoções, bots de review de PR, reserva pessoal, notificações de calendário, CI e digest interno; não houve resposta comercial humana que exija envio automático. As 14 saídas comerciais novas não criam sinal de reply. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1600Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.