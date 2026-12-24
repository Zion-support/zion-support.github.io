# Reply-followup loop — 2026-12-24T15:00Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T15:01:50.438334+00:00",
  "run_id": "20261224-150150",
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

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h`, paginada com `--page` até `nextPageToken` vazio (400 + 283 mensagens, token esvaziado na página 2). Nenhum `--all` (trava em janela curta).

- 683 mensagens / 482 threads / 482 threads lidas em `/j` / 0 erros de leitura.
- 48 candidatos com última mensagem externa (exclui Kleber/self, `SENT`, domínios de automáticos).
- 13 threads multi-mensagem: 6 de negócio pessoal (Nadya 4, Nicodemos 10, Thomas Groves 2, AmbarTec 16, BTX 13, Rei dos HDs 2), 5 bounces do `Mail Delivery Subsystem` e 2 notificações do ChatGPT (`[Task Update]` n=48 e "scheduled task has been updated" n=100).
- 1 duplicata de Lanworks (`1a2a7bb1093b08b3`) cujo original é `1a2a2db2c9af084c` (n=2, já respondida pelo Kleber em 24/12 11:06:20Z).
- Resto: 35 threads de 1 mensagem — newsletters, felicitações, avisos de recessão, notificações de produto/tutorial, bounces e um caso interno do Zendesk (`commercial@ziontechgroup.com` → `carlos@ziontechgroup.com`, Cc `commercial@`).

### Triagem das threads relevantes (13 multi-mensagem + duplicata)

| Thread | Última mensagem | Dono | Ação | Motivo |
|---|---|---|---|---|
| Nadya / Sensitive Transportes — frete Imperatriz/SP | 23/12 15:45Z, pede dados para a proposta | Carlos | Nenhuma | Thread de Carlos; Kleber só em Cc; validação interna pendente |
| Nicodemos / CLS — nobreaks APC | 23/12 17:56Z, "seguimos à disposição" | Carlos | Nenhuma | Fechada por Carlos (sem demanda ativa confirmada) |
| Thomas Groves / V2 Jets — viagem | 23/12 18:05Z, follow-up não solicitado | Externo | Nenhuma | Prospecção/aviso comercial, sem pergunta pendente |
| AmbarTec — cobertura Smart Hands | 23/12 19:40Z, agradecimento | Kleber | Nenhuma | Backlog: revisão interna/documentação e próximo passo comercial |
| BTX Systems — cobertura Botucatu | 23/12 22:22Z, "fico no aguardo" | Kleber | Nenhuma | Kleber já respondeu (22:08Z) com a minuta; pendente de análise técnica do Kleber |
| Rei dos HDs — SSD Crucial X9 Pro | 24/12 12:33Z, "não temos o modelo" | Carlos | Nenhuma | Thread de Carlos; Kleber em Cc; fornecedor informou indisponibilidade |
| Lanworks — procedimento de preços | 24/12 11:06:23Z, resend | Duplicata já respondida | Nenhuma | Original respondido em `1a2a2db2c9af084c` (Kleber, 11:06:20Z); log `duplicate_thread` |
| Mail Delivery Subsystem (6 threads; 5 multi-mensagem) | 23/12 21:46Z → 24/12 06:57Z | Automático | Nenhuma | Bounces de envios próprios para endereços inexistentes (`gelic@sea.sc.gov.br`, `contato@stamplavras.ind.br`, `gimavendas@uol.com`, `comercial@credencialrapida.com.br`, grupo "comercial") |
| ChatGPT `[Task Update]` n=48 e n=100 | 23/12 19:06Z e 24/12 14:50Z | Automático | Nenhuma | Digest de tarefas internas / "task updated"; nenhuma ação |

Demais 34 candidatos de 1 mensagem: felicitações de Natal (D2W, YKP, Legalys, Elton/EMSD, Vodanet, OMC, LATAM Pass, Qatar, Riviera, Jangada), avisos de recessão (Equilab, Metalsul, BTG Pactual, Itaú), notificações de produto/tutorial (Geekflare, Canary, Grok, Lineup, Wincher, duolingo, TikTok, Alex do Homer, Makeitfuture), Bradesco/Meta/Samsung (marketing) e o caso interno do Zendesk (para Carlos/Commercial). Nenhum contém pergunta externa pendente do Kleber.

### Itens operacionais observados (não são respostas)

- Bounces acumulados para endereços inexistentes e para o grupo "comercial" — vale checar validação de lista antes do próximo envio em massa; não gerou envio nesta execução.
- O digest `[Task Update]` de 24/12 14:50Z registra que a triagem de três eventos foi concluída e que só a falha autêntica do GitHub Actions foi etiquetada no War Room; CI segue pendente sem bloqueio acionável.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`). A duplicata do Lanworks não foi rerespondida; AmbarTec e BTX ficam em backlog para a revisão interna do Kleber; as threads de Carlos/Nadya, CLS, Rei dos HDs e o caso Zendesk são rotear a Carlos/Commercial.

## Backlog

- **AmbarTec** (`1a21f0e4e2feb3a9`): última externa 23/12 19:40Z; Kleber última 19:30Z; pendente de revisão interna/documentação e próximo passo comercial. Não responder automaticamente.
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
- Gmail: 683 mensagens / 482 threads / 482 lidas / 0 erros / 48 candidatos / 13 multi-mensagem / 6 bounces / 3 notificações ChatGPT / 0 envios.
- Thread IDs: AmbarTec `1a21f0e4e2feb3a9`; BTX `1a264691f3666abc`; Lanworks original `1a2a2db2c9af084c`, duplicata `1a2a7bb1093b08b3`; Rei dos HDs `1a2a7f9a48617d15`; Nadya `1a267699c4065787`; CLS `1a2239c0dc35e8d9`; V2 Jets `1a25c4b97cee0252`.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com paginação completa (token esvazio na página 2) e ordem por `Date`/UTC mostrou que as últimas mensagens externas são agradecimentos, follow-ups de venda não solicitados, threads de Carlos/Commercial, bounces de envios próprios, duplicatas já respondidas e one-offs sem pergunta pendente; não houve resposta inbound do Kleber que exija envio automático. Dois acertos de método: parser de data estendido para o formato `(UTC)` e para `DD Mon YYYY HH:MM:SS ±0000` (sem ele 21 candidatos ficariam sem data e a ordenação por janela ficaria errada), e paginação explícita com `--page` em vez de `--all` (que trava). Melhor — a janela de 24 h desloca a cada run, então contagens não são comparáveis diretamente entre execuções; o que importa é a triagem por thread, não o total. Nada novo operacionalmente; 0 envios é o resultado correto.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T1500Z.md`
- Commit e push no branch `deliver-homepage-sanity-20261114`, com tracker sync e checagem local == origin == ls-remote == API.