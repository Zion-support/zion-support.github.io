# Reply-followup loop — 2026-12-24T1200Z

## Comando / saída

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit 0. JSON em `automation/reports/reply-followup-loop-latest.json`:

```json
{"ts": "2026-12-24T12:01:38.322062+00:00", "run_id": "20261224-120138", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que 0 sinais de ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e **não tem caminho de leitura do Gmail**. Envios manuais de reply usam `status: "sent"` e `trigger: "inbound_reply"`; o script classifica `sent` como “não reply” (`_NOT_REPLY_STATUS`), então 0 é esperado e **não** prova que não houve respostas. A varredura Gmail independente abaixo é a fonte real do triaje.

Conferência dos ledgers nesta execução:

- `hot_followup_reply_ledger.jsonl`: 11 linhas — 1 `sent_found`, 2 `already_replied_in_thread`, 2 `bounce_thread_already_present`, 3 `already_sent_ceo_reply`, 3 sem status. Nenhum status de reply pendente.
- `outreach_sent_history.jsonl`: 1 linha — `send_blocked_analysis` (2026-07-15).
- `ceo_outreach_ledger.jsonl`: 20 linhas — 18 `sent`, 2 sem status. Nenhum `followup_sent` (envio manual usa `status: "sent"`). Última linha 2026-12-24T11:06:20Z (reply Lanworks, execução anterior).

SHA256 dos três antes/depois (todos inalterados — nenhum envio manual nesta execução):

- `hot_followup_reply_ledger.jsonl`: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (sem alteração).
- `outreach_sent_history.jsonl`: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (sem alteração).
- `ceo_outreach_ledger.jsonl`: `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a` (20 linhas, sem alteração).

`git diff --numstat` nos três ledgers: vazio (0 insertions, 0 deletions). `grep -c followup_sent` = 0 por desenho.

## Varredura Gmail independente (somente leitura)

- `gog gmail messages list -j --max 400 --all "newer_than:24h"` (paginado por `--page` quando necessário): **841 mensagens**, `nextPageToken` vazio, sem truncamento em 400; janela 2026-12-23T12:01Z–2026-12-24T12:01Z.
- **573 threads** lidas por `gog gmail threads get -a kleber@ziontechgroup.com <id> -j`, 0 erros de fetch; ordenação por `internalDate`/header `Date` em UTC — não pela `date` da lista (que carrega o offset do remetente e não é cronológica).
- **58 threads** com última mensagem externa e Kleber/Carlos como destinatários.
- Das 58: **10** inbound com conteúdo real/contato comercial; **48** newsletters, promoções, notificações automáticas, bounces, delays e respostas automáticas de recesso.
- **0 envios do script**; **0 envios manuais novos** nesta execução.

### As 10 threads com última mensagem externa e conteúdo real

1. **`1a2a414b636033fd` — BRA Customer Support (via Commercial Department), 1 mensagem.** Caso #128365864 (“APC BX2200BI-BR | autonomia a 500 W e documentação”), endereçado a `carlos@ziontechgroup.com`, CC `commercial@ziontechgroup.com`. Kleber não é destinatário. Backlog do time de Comercial/Carlos; sem reply.
2. **`1a255a1ccef449d8` — Primex (`vendas28@primexdistribuidora.com.br`), 12:32:20Z, 12 mensagens.** Thread do Carlos (8 saídas do Carlos; Kleber não participa). A última externa responde ao Carlos em 12:26:48Z. Backlog do Carlos; não é do Kleber responder.
3. **`1a2a235b62d8e91f` — Elvis Martins / 2M Digital, 13:07:00Z, 3 mensagens.** Thread do Carlos; agradecimento de fim de ano após a saída do Carlos em 13:04:57Z. Fecho; sem reply.
4. **`1a2a3248d995b771` — Pamella Lopes / ScanSource, 14:44:59Z, 3 mensagens.** Thread do Carlos (Carlos enviou em 13:43:30Z, Kleber em Cc). Última externa do fio. Não é do Kleber responder.
5. **`1a267699c4065787` — Nadya Toledo / Sensitive Transportes, 15:45:24Z, 4 mensagens.** Thread do Carlos (Carlos respondeu em 15:30:48Z); Kleber não participa. Backlog do Carlos.
6. **`1a2239c0dc35e8d9` — Nicodemos / CLS Soluções em TI, 17:56:06Z, 10 mensagens.** Trecho final do thread do Carlos (Carlos 16:31:22Z; Kleber em Cc). Não é do Kleber responder.
7. **`1a25c4b97cee0252` — Thomas Groves / V2 Jets, 18:05:26Z, 2 mensagens.** Thread do Kleber. Prospecção fria de aviação executiva com follow-up; já registrada no backlog do relatório 1100Z e não é lead de serviços/FE. Sem resposta (decisão anterior).
8. **`1a21f0e4e2feb3a9` — AmbarTec, 19:40:18Z, 16 mensagens.** Thread do Kleber; ack de cliente (“ficamos à disposição…”) após a saída do Kleber em 19:30:44Z. Fecho; sem reply.
9. **`1a264691f3666abc` — BTX Systems, 22:22:46Z, 13 mensagens.** Thread do Kleber; ack do cliente (“Ok, fico no aguardo!”) após o parecer do Kleber em 22:08:33Z. Fecho; a análise da minuta revisada continua pendente do Kleber (não é reply pendente por e-mail; não reenviar mensagem ao cliente).
10. **`1a2a7bb1093b08b3` — Lanworks (`loja@lanworks.com.br`), 11:06:23Z, 1 mensagem.** Duplicata exata da mensagem de 2026-12-23T12:23:21Z já respondida pelo Kleber em `1a2a2db2c9af084c` (reply `1a2a7bb02b08acfc`, 11:06:20Z). Mesmo assunto e mesmo texto; sem conteúdo novo. Sem resposta nova, para não duplicar o ack já enviado.

### Backlog (sem envio)

- **Threads do Carlos / Commercial (6):** `1a255a1ccef449d8` (Primex), `1a2a235b62d8e91f` (Elvis/2M), `1a2a3248d995b771` (Pamella/ScanSource), `1a267699c4065787` (Nadya/Sensitive), `1a2239c0dc35e8d9` (Nicodemos/CLS) e `1a2a414b636033fd` (BRA Support) — Kleber só em Cc ou não participa; não é dele responder. Este lote não teve novas inbound que mudassem a classificação.
- **Threads do Kleber já fechadas (3):** `1a21f0e4e2feb3a9` (AmbarTec — ack após 19:30:44Z), `1a264691f3666abc` (BTX — ack após 22:08:33Z) e `1a25c4b97cee0252` (Thomas Groves — prospecção fria já backlogada). Sem novas mensagens externas depois do último ack/saída relevante.
- **Duplicata / bounces:** `1a2a7bb1093b08b3` (duplicata do Lanworks já respondido); bounces e delays de outbound do Kleber — `1a2a6d797106f449`, `1a2a6bc7091d4737`, `1a2a6b549b78bca6`, `1a295fbe71d16379`, `1a2a4487c397d192`, `1a2a4dee1e3fe243`, `1a2a2e87029622e5`, `1a2a2e6ff8eccd63`, `1a292c9633027160`. Limpar os endereços das listas ativas; não geram follow-up.
- **Newsletters, promoções, notificações e autorespondentes (48):** Geekflare, Restaurante Jangada, Kenlo, Alexandre Tili, TikTok Shop, Bradesco, Meta, Wikiloc, Semrush, HeyGen, Veloe, Lineup, LATAM Pass, Makeitfuture, OMC Cloud, Airan/Performax, Associação da Riviera, BTG Pactual, Itaú, Vodanet, Rip Curl, Duolingo, Elton/EMSD, Equilab, Metalsul, Sigma, Alex do Homer, ChatGPT [Task Update], Mail Delivery System, Google Calendar e demais lançamentos promocionais. Sem pedido ou sem ação de reply.

## Verificação

- Loop: exit 0; `reply_signals_found: 0`, `send_attempted: 0`, `send_succeeded: 0`, `send_failed: 0`, `selected: []`, `errors: []`.
- Gmail: 841 mensagens / 573 threads / 0 fetch errors / `nextPageToken` vazio; 58 threads com última externa; 10 inbound reais; 0 envios do script; 0 envios manuais.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas, SHA256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `outreach_sent_history.jsonl` 1 linha, SHA256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `ceo_outreach_ledger.jsonl` 20 linhas, SHA256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`. `git diff --numstat` = vazio; `grep -c followup_sent` = 0.
- Branch `deliver-homepage-sanity-20261114`. Antes do commit: local `f64ed9e271466c740aff2aa2c00fbea2310d0ca3` == origin == `git ls-remote refs/heads/deliver-homepage-sanity-20261114` == GitHub API `f64ed9e271466c740aff2aa2c00fbea2310d0ca3`.
- Arquivos sujos pré-existentes (`automation/lead_forge.py`, `__pycache__/reply_followup_loop.cpython-314.pyc`, `outreach-send-log.jsonl`) ficaram intactos e fora do commit; commit só com o caminho explícito do relatório.
- A janela de 24h foi lida por completo (573 threads, sem token final); não houve addendum de janela curta porque `--all` consumiu todas as páginas e `nextPageToken` veio vazio.

## Pós-mortem

- O que funcionou: a leitura por thread com ordenação por `internalDate`/`Date` em UTC corrigiu a decisão das threads com múltiplas mensagens (Primex, AmbarTec, BTX, Nicodemos); a separação por papel (Kleber vs Carlos/Cc-only) manteve as threads do Carlos fora do escopo; a checagem de duplicata por conteúdo/thread evitou um segundo ack para o Lanworks.
- O que podia ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail; 0 deve ser reportado como “0 sinais de ledger”, nunca como “0 respostas”. A janela de 24h gera 573 threads e 58 candidatos, muito acima de janelas de 6h — um parâmetro de janela explícito no relatório ajudaria. A duplicata do Lanworks mostra a utilidade de dedupe por `Message-ID`/hash de conteúdo antes de considerar uma resposta nova; vale registrar o caso no ledger como `duplicate_thread` para próximas execuções não repassarem o fio.
- `[GAP: reply_followup_loop.py → adicionar leitura de Gmail ou documentar explicitamente que 0 ledger ≠ 0 replies]` (já registrado na skill).

## Entrega

- Relatório: `automation/reply_followup_loop_report_20261224T1200Z.md`.
- Commit: `chore(reply-followup): report 20261224T1200Z — exit 0, 0 ledger signals, 0 sends, 841 Gmail messages / 573 threads / 58 external-last candidates / 10 real inbound / 0 new manual sends`.
- SHA do relatório append em `.cron_last_commit_tracker`; commit `chore(sync): tracker sync reply-followup 20261224T1200Z`; `git ls-remote` + push FF (sem amend/force); checagem local == origin == ls-remote == GitHub API após o push.
