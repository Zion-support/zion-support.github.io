# reply_followup_loop.py — 2026-12-22T1304Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T13:04:31.920119+00:00`, `run_id 20261222-130431`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.
- Correção aplicada antes desta execução: classificador de sinal (ver "Defeito corrigido").

## Defeito corrigido (não alterado em 2026-12-22T1201Z)

O classificador antigo casava substring em `status`, então tratava como "resposta" linhas de **saída**:

- `already_sent_ceo_reply` → contém `reply` (falso positivo);
- `no_reply` → contém `reply` (falso positivo);
- `john@tsit.com` com `already_replied_in_thread` → `\breplied\b` não casa porque `_` é caractere de palavra (falso negativo);
- `to` em lista (`["rsingh@solyssey.com", ...]`) virava chave `"['rsingh@...']"` e não era validada como endereço.

Aplicado em `automation/scripts/reply_followup_loop.py` (235 linhas, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`):

1. `_NOT_REPLY_STATUS` explícito (`sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce*`, `error`, `analysis_only`, `send_blocked_analysis`) → nunca é sinal;
2. `_REPLY_STATUS` explícito (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`);
3. `_is_valid_recipient()` — descarta self (`kleber@ziontechgroup.com`), listas com `[`/`]`, espaços, múltiplos `@` e domínios sem ponto.

## Execuções no dia

| ts (UTC) | run_id | sinais | envios | observação |
|---|---|---|---|---|
| 12:01:53 | 20261222-120153 | 3 | 0 | classificador antigo (3 falsos positivos mascarados no `sent_map`) |
| 13:02:22 | 20261222-130222 | 3 | 0 | classificador antigo, mesmo resultado |
| 13:04:31 | 20261222-130431 | **0** | **0** | classificador corrigido |

O `130222` rodou com o classificador antigo (3 sinais, todos bloqueados pelo `sent_map` auto-referencial). O `130431` já com o patch.

## Os 3 sinais da versão antiga e por que são 0

Linhas de **saída** de 2026-07-12 (`action=avoid_duplicate_send`), não respostas inbound. Todas mascaradas pelo `sent_map` auto-referencial (`_load_jsonl_sent_emails()` carrega o próprio `LEDGER` de sinais no mapa de envios):

| sinal | status / ação | assunto | linha |
|---|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow | 5 |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement | 6 |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots | 8 |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas desde 2026-07-12).

Linhas não contadas, por defeito latente (agora cobertas pelo patch):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — falso negativo do regex; também mascarado no `sent_map`.
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta. Agora descartado por validação de endereço + `no_reply`.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (12:01Z → 13:04Z)

`gog gmail ls "newer_than:2h" -j --all --max=300` → **39 threads**. De fora, 14 UNREAD não-social/notificação; 3 são respostas humanas reais e ainda sem leitura por Kleber:

| thread | de | assunto | última msg (UTC) | leitura |
|---|---|---|---|---|
| `1a23c063b4511908` | contato@systemsi.com.br (SYSTEM, Caruaru) | RES: SYSTEM e Zion \| apoio presencial a servidores e redes | 2026-12-22T11:56:45Z (08:56 -03) | UNREAD, IMPORTANT — 6 msgs, Kleber respondeu 11:53:54Z e recebeu resposta 3 min depois |
| `1a2080e53e507106` | Vanessa Santos (ldsistemas) | RE: NF 134/26 - (Zion) | 2026-12-22T12:19:07Z (09:19 -03) | UNREAD — Kleber respondeu 12:17:51Z, cliente respondeu 1 min depois |
| `1a29db47114307fe` | Edna Silva - Controle Net (edna@controle.net) | Orçamento 116407-1 | 2026-12-22T12:22:57Z (09:22 -03) | UNREAD, IMPORTANT — 1 msg, sem resposta |

Também em aberto (handoff humano/comercial, não follow-up automático): `1a299312ca35c41b` Timberlake Analytics Brasil, 2026-12-21T15:20:54Z, UNREAD — consulta técnica EViews 14 Seat.

Fora de escopo: notificações GitHub/TikTok/Canary/yoast/Correios, LinkedIn Job Alerts, mailer-daemon (DSN), atualizações de tarefa da ChatGPT, e threads internas de carlos@ziontechgroup.com (EuroInfo, Inlog, SITEC — estas últimas com Kleber já respondendo em tempo real).

**Resultado: 0 respostas comerciais trataradas por follow-up automático.** O 0 envios é correto, mas o loop não lê Gmail — os 3 fios acima são handoff humano/comercial. Nenhum cumpriu os 7 dias completos de silêncio, então nenhum follow-up automático estaria elegível.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script compila (`python3 -m py_compile` OK); casos sintéticos do classificador: `replied`/`inbound_reply` → sinal; `no_reply`/`sent`/`bounced`/lista/self/sem-status → descartado.
- JSON do run: `ts 2026-12-22T13:04:31.920119+00:00`, 0/0/0/0, `selected []`, `errors []`.