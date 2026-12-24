# Reply-followup loop — 2026-12-24T14:01Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T14:01:05.693875+00:00",
  "run_id": "20261224-140105",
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

O script lê apenas três ledgers (`hot_followup_reply_ledger.jsonl`, `outreach_sent_history.jsonl`, `ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. Status presentes: `hot_followup` — `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, vazios 3; `ceo_outreach` — `sent` 18, vazios 2; `outreach_sent_history` — `send_blocked_analysis` 1. Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h`, paginada com `--page` até `nextPageToken` vazio.

- 731 mensagens / 514 threads.
- 432 threads com mensagem externa (exclui Kleber/self e `SENT`).
- 298 candidatos pós-filtro de automáticos, newsletters e domínios de marketing.
- 52 threads inspecionadas no total: 37 candidatos não-Carlos/internas e 15 threads ziontechgroup multi-message de controle (outbound de Carlos/internas). Das 37: 25 do Kleber (1 aberta: AmbarTec; 24 fechadas/informacionais), 9 de Carlos (outbound/prospecção, com Kleber em Cc ou como autor), 1 duplicata (Lanworks), 1 interna (Rafay) e 1 não destinada a Kleber (ICRO).
- A maior parte dos 298 candidatos são outbound de Carlos com Kleber em Cc (prospecção), não caixa de entrada do Kleber.

### Triagem das threads relevantes

| Thread | Última mensagem | Dono | Ação | Motivo |
|---|---|---|---|---|
| AmbarTec — cobertura Smart Hands / xFusion | 23/12 19:40Z, agradecimento | Kleber | Nenhuma | Backlog: revisão interna/documentação e próximo passo comercial; não responder automaticamente |
| Lanworks — procedimento de preços | 24/12 11:06:23Z, resend | Duplicata já respondida | Nenhuma | Original respondido em `1a2a2db2c9af084c` (Kleber, 11:06:20Z); log `duplicate_thread`, não reenviar |
| Nadya / Sensitive Transportes — frete Imperatriz/SP | 23/12 15:45Z, pede dados para proposta | Carlos | Nenhuma | Thread de Carlos; encaminhar a Carlos/Commercial |
| Nicodemos / CLS — nobreaks APC | 23/12 17:56Z, “seguimos à disposição” | Carlos | Nenhuma | Thread fechada por Carlos (sem demanda ativa) |
| Pamella / ScanSource — revenda SQL Server | 23/12 14:44Z, cotação enviada | Carlos | Nenhuma | Thread de Carlos; Kleber só em Cc |
| Eduardo / Agis — periféricos Logitech (Zendesk) | 23/12 18:13Z, simulação | Carlos/Commercial | Nenhuma | Ticket interno/Commercial; não é thread do Kleber |
| Rei dos HDs — SSD Crucial X9 Pro | 24/12 09:33 -03, sem o modelo | Carlos | Nenhuma | Thread de Carlos; fornecedor informou indisponibilidade |
| CoelhoLog — integração logística/field services | 24/12 04:01Z, follow-up | Carlos | Nenhuma | Kleber em Cc; seguir com Carlos |
| Ex.: BM Eletro, Calriz, AJA, SND, Bz Tech, MPE, Maqprint, POSITIVO (threads de controle ziontechgroup) | variado | Carlos | Nenhuma | Outbound de Carlos; sem ação do Kleber |
| Demais 29 threads (dos 37 candidatos) | variado | Externo/Carlos | Nenhuma | Newsletters, avisos de recessão, atualizações de produto, one-offs sem pergunta externa pendente |

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). A duplicata do Lanworks não foi rerespondida; AmbarTec ficou em backlog para a revisão interna do Kleber.

## Backlog

- **AmbarTec** (`1a21f0e4e2feb3a9`): última mensagem externa 23/12 19:40Z; Kleber última 19:30Z; pendente de revisão interna/documentação e próximo passo comercial. Não responder automaticamente.
- **Lanworks** (`1a2a7bb1093b08b3`): duplicata do inbound de 23/12 12:23Z, já respondida em `1a2a2db2c9af084c` (Kleber, 24/12 11:06:20Z, message id `<CAKmgny0Kko2YaE1MxW9X7e1r2aiOS_agEGxmkVXm4h1N9B1v1w@mail.gmail.com>`); log `duplicate_thread`; não reenviar.
- Threads de Carlos/Nadya, CLS, ScanSource, Agis, Rei dos HDs, CoelhoLog etc.: rotear a Carlos/Commercial; não responder como Kleber.

## Verificação

- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas.
- `grep -c followup_sent lead-crm/ceo_outreach_ledger.jsonl` → `0`; `grep -c followup_sent outreach_monitor/processed/hot_followup_reply_ledger.jsonl` → `0` (por design).
- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `errors=[]`.
- Gmail: 731 mensagens / 514 threads / 432 com mensagem externa / 298 candidatos / 52 inspecionadas (37 candidatos + 15 de controle) / 0 envios.
- Thread IDs: AmbarTec `1a21f0e4e2feb3a9`; Lanworks original `1a2a2db2c9af084c`, duplicata `1a2a7bb1093b08b3`.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail confirmou que as últimas mensagens externas são agradecimentos, follow-ups de venda não solicitados, threads de Carlos/Commercial, duplicatas já respondidas, one-offs sem pergunta pendente e trânsito interno; não houve resposta inbound do Kleber que exija envio automático. O risco de falso negativo por janela truncada foi mitigado pela paginação até `nextPageToken` vazio e pela checagem por conjunto de ids; a contagem desta janela (731/514) não é comparável diretamente à janela anterior por deslocamento de 1h e filtros distintos.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1401Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.