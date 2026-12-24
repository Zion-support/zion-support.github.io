# Reply-followup loop — 2026-12-24T13:00Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T13:00:41.454368+00:00",
  "run_id": "20261224-130041",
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

O script lê apenas três ledgers (`hot_followup_reply_ledger.jsonl`, `outreach_sent_history.jsonl`, `ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h`, paginada com `--page` até `nextPageToken` vazio.

- 777 mensagens / 530 threads.
- Filtro: exclui Kleber (self), `SENT`, notificações/automáticos/newsletters e remetentes de domínio real não relacionado.
- 43 threads com última mensagem externa (candidates).
- 11 threads com 2+ mensagens (10 de negócio/pessoal + 1 newsletter/roteamento); 32 com 1 mensagem (1 pessoal Airbnb + 31 newsletters/automados).
- 11 threads de negócio/pessoal para triagem (10 multi-message + 1 single-message Airbnb).
- 0 novos envios manuais.

### Triagem das threads de negócio/pessoal

| Thread | Última mensagem | Dono | Ação | Motivo |
|---|---|---|---|---|
| AmbarTec — cobertura Smart Hands / xFusion | 23/12 19:40Z, agradecimento | Kleber | Nenhuma | Thread fechada com retorno; aguardando validação documental/PO futura |
| BTX Systems — cobertura Botucatu / minuta | 23/12 19:22 -03, "fico no aguardo" | Kleber | Nenhuma | Kleber já pediu parecer técnico; pendente de análise interna, não de resposta do cliente |
| Thomas Groves / V2 Jets — follow-up de viagem | 23/12 18:05Z, follow-up de venda | Kleber | Nenhuma | Prospecção não solicitada; sem resposta necessária |
| Nadya / Sensitive Transportes — frete Imperatriz/SP | 23/12 12:45 -03, pede dados para proposta | Carlos | Nenhuma | Thread de Carlos; encaminhar a Carlos/Commercial |
| Nicodemos / CLS — nobreaks APC | 23/12 17:56Z, "seguimos à disposição" | Carlos | Nenhuma | Thread fechada por Carlos (sem demanda ativa) |
| Elvis / 2M Digital — revenda Synology | 23/12 13:07Z, saudação de fim de ano | Carlos | Nenhuma | Thread fechada por Carlos; só mensagem de festejo |
| Pamella / ScanSource — revenda SQL Server | 23/12 14:44Z, cotação enviada | Carlos | Nenhuma | Thread de Carlos; Kleber só em Cc |
| Eduardo / Agis — periféricos Logitech (Zendesk) | 23/12 18:13Z, simulação | Carlos | Nenhuma | Ticket interno/Commercial; não é thread do Kleber |
| Rei dos HDs — SSD Crucial X9 Pro | 24/12 09:33 -03, sem o modelo | Carlos | Nenhuma | Thread de Carlos; fornecedor informou indisponibilidade |
| Airbnb — Mansão na Riviera (9–15 fev) | 23/12 17:16Z, hóspede agradece | Kleber (host) | Nenhuma | Reserva pessoal/hospedagem, sem ação comercial |
| Airbnb — Mansão em Bertioga (24–27 dez) | 23/12 16:15Z, confirmação | Kleber (host) | Nenhuma | Reserva pessoal/hospedagem, sem ação comercial |
| Alexandre Tili / OutMarketing — 7 leituras | 23/12 14:16Z, e-mail de conteúdo | Externo | Nenhuma | Newsletter/roteamento, não é resposta de negócio |

Demais 32 threads: newsletters, automáticos, avisos de recessão, atualizações de produto e one-offs sem pergunta externa pendente.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`).

## Verificação

- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas.
- `grep -c followup_sent lead-crm/ceo_outreach_ledger.jsonl` → `0`.
- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `errors=[]`.
- Gmail: 777 mensagens / 530 threads / 43 candidates / 11 multi-message / 0 novos envios.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail confirmou que as últimas mensagens externas são agradecimentos, follow-ups de venda não solicitados, threads de Carlos/Commercial ou reservas pessoais; não houve resposta inbound do Kleber que exija envio. O risco é falso negativo por janela truncada, mas a paginação terminou sem `nextPageToken` e a contagem foi feita por conjunto de ids.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1300Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.