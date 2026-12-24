# Reply-followup loop — 2026-12-24T2101Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T21:01:33.735985+00:00",
  "run_id": "20261224-210133",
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

Conta: `kleber@ziontechgroup.com`. Scan de `newer_than:24h` com `--max 400`: a primeira página trouxe 400 mensagens com `nextPageToken` preenchido, então fiz paginação explícita por `--page` (2 páginas: 400 + 175). Resultado: **575 mensagens / 428 threads / `nextPageToken` vazio / 0 erros de leitura**. 86 mensagens com label `SENT`.

Filtros aplicados: self (`ziontechgroup.com`), notificações/automação (`notifications@github.com`, `github-actions[bot]`, `kilo-code-bot[bot]`, `tm.openai.com`, LinkedIn), newsletters/promoções. Resultado: **58 mensagens externas não automáticas em 54 threads**. Deltas por hora: **0 mensagens externas depois de 20:01Z**.

### Delta 20:01Z → 21:02Z (23 mensagens)

| Origem | Qtd | Tratamento |
|---|---:|---|
| Carlos Alcatrão (interno, pipeline comercial) | 10 | Não é reply do Kleber; threads do Carlos/Comercial |
| GitHub/CI (`notifications@github.com`, `github-actions[bot]`, `kilo-code-bot`) | 9 | Ruído de automação |
| ChatGPT `[Task Update]` (digest interno) | 3 | Sem ação |
| LinkedIn (`messages-noreply@linkedin.com`) | 1 | Notificação de rede social |
| **Externo humano** | **0** | — |

A última mensagem externa humana da caixa é o cold pitch de Richard Vieira (`richard.tktkshop@gmail.com`, "interesse em um imóvel", 20:00:48Z) — já registrado no backlog do relatório de 20:01Z, não é resposta a nada do Kleber e não gerou envio.

### Threads externas mais recentes (24h, último envio externo)

| Thread | Última externa (UTC) | Remetente | Dono / ação |
|---|---|---|---|
| `1a2a9a457104d126` | 24/12 20:00:48 | Richard Vieira | Prospecção a frio (Praia Digital) — backlog manual |
| `1a2a98d0d8196821` | 24/12 19:35:00 | Samsung (promoção) | Spam/promoção — sem ação |
| `1a2652de1144f688` | 24/12 19:11:00 | shriparna.bhatt@hcltech.com | Thread do Carlos (Kleber em Cc), fechado por Carlos |
| `1a2a6a6c36d29f9e` | 24/12 18:22:00 | atendimento@foxti.com.br | Thread do Carlos (Kleber em Cc) |
| `1a28b378edb26f1d` | 24/12 17:41:00 | atendimento@momentsolucoesdigitais.com | Thread do Carlos (Kleber em Cc) |
| `1a2a90b77a475113` | 24/12 17:13:49 | express@airbnb.com | Airbnb operacional — app, não email |
| `1a2a87ddd9b9d865` | 24/12 17:06:05 | express@airbnb.com | Airbnb operacional — app, não email |
| `1a2a0274833071df` | 24/12 16:59:00 | mailer-daemon@googlemail.com | Bounce/delay anterior |
| `1a2a8f8bedbf4f80` | 24/12 16:53:22 | automated@airbnb.com | Payout — sem ação |
| `1a2a8e377ba98633` | 24/12 16:30:07 | ajuda@homer.com.br | Promoção — sem ação |

Nenhuma dessas threads tem última mensagem externa depois de 20:01Z. As 54 threads externas do scan de 24h foram cobertas pela triagem de 20:01Z (cold pitch, Airbnb operacional, bounces, promoções e threads do Carlos); nada novo entrou na fila de replies.

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`).

## Backlog

- **Richard Vieira / Praia Digital** (`1a2a9a457104d126`): prospecção a frio sobre páginas de imóveis para imobiliárias em Bertioga. Sem reply automático; revisar manualmente só se houver interesse. Mensagem de 20:00:48Z, antes do ciclo atual.
- **Airbnb operacional** (7 threads): notificações/reservas/pagamentos/avisos; verificar no app se houver resposta pendente. Não responder por email.
- **Thomas Groves / V2 Jets** (`1a25c4b97cee0252`): follow-up não solicitado; sem ação.
- **FoxTI** (`1a2a6a6c36d29f9e`), **AJA Tech** (`1a27b15afe9084b4`), **MOMENT** (`1a28b378edb26f1d`), **HCLTech/LD** (`1a232270ac89431c`), **Projeto Multi Vendor** (`1a2652de1144f688`): threads do Carlos (Kleber em Cc); rotear a Carlos/Commercial.
- **Outbound do Carlos** (33 threads no scan de 4h anterior, incluindo AzureTI, INACE, Medtronic, Letek, Videomart, LineUp, UsiRER, RMB, i4, RQI, Encanel, Provare, Campo Doce, Brago, COMMAQ, X3, Alimentos do Brasil, A&M, CVEDigital e demais): pipeline do Carlos, não backlog do Kleber.
- **GitHub/CI** (9 threads novas no delta; 31 no scan de 4h): ruído de automação; sem ação.
- **ChatGPT `[Task Update]`** (`1a2a4798bf3a6eb5` e os do delta): digest interno; sem ação.
- **Bounces** (7 threads, inalterados): 5 falhas definitivas + 2 retry; checar validação de lista antes do próximo envio em massa.
- **Ruído** (promoções Homer/Samsung, newsletters, calendário, LinkedIn): sem ação.
- **Novos itens neste ciclo:** nenhum. O backlog não ganhou itens comerciais.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 575 mensagens / 428 threads / 2 páginas (`--max 400` + `--page`) / `nextPageToken` vazio / 0 erros; 86 SENT; 58 externas não automáticas em 54 threads; 0 externas depois de 20:01Z; delta de 23 mensagens = 10 Carlos + 9 GitHub/CI + 3 ChatGPT + 1 LinkedIn.
- Thread IDs: 54 threads externas no scan de 24h, todas com última mensagem externa anterior a 20:01Z; nenhuma thread nova com resposta externa no delta.
- `git status`: apenas `outreach-send-log.jsonl` modificado (pré-existente) e artefatos de scan não rastreados; relatório e ledgers explícitos; ledgers limpos.
- Branch: `deliver-homepage-sanity-20261114` (verificado antes do commit).

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com paginação explícita (para não cair nos 400 truncados), filtros de automação e leitura por thread mostrou que, desde 20:01Z, houve 23 mensagens: 10 do Carlos (pipeline interno), 9 de notificações GitHub/CI, 3 digest da ChatGPT e 1 do LinkedIn. Nenhuma resposta comercial humana do Kleber. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T2101Z.md`
- Commit: `chore(reply-followup): report 20261224T2101Z (0 sends, Gmail scan)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261224T2101Z`
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.