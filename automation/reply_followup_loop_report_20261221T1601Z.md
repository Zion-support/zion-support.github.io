# reply_followup_loop.py — 2026-12-21T1601Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (ignorado pelo git), `ts 2026-12-21T16:01:15Z`, `run_id 20261221-160115`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** (em todos os ledgers).

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — o status contém `reply`, mas `_` não é limite de palavra no regex, então não casa; a linha também está mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:2h" --all -j --max=200` → exit 0, **32 threads**, `nextPageToken` vazio (janela ~14:01Z–16:01Z / 11:01–13:01 -03).

Classificação por categoria real:

| categoria | threads |
|---|---|
| GitHub/CI/bot (notificações, workflows, task update do ChatGPT, kilo-code) | 13 |
| Interno (carlos@, marcelo.silveira via commercial@, Hugo via ALL, listas internas) | 5 |
| SENT próprias (ATX 11:34Z; Intelbras 11:57Z) | 2 |
| Humano externo real | **2** — Tiago.Oliveira@ingrammicro.com (11:37Z, já conhecido) e **Timberlake (15:20Z, novo)** |
| Promo externo (Everingham & Kerr, newsletter, Adobe, TikTok, calendário, WPBeginner, Wellhub) | 10 |

**Resposta inbound real e nova (fora dos ledgers):** Ana Lemgruber / Timberlake Analytics Brasil — thread `1a299312ca35c41b`, "Re: Consulta técnica | manutenção de licenças EViews 14 do tipo Seat", 1 mensagem, 15:20Z (12:20 -03). Contexto: Kleber pediu a discriminação de tributos/encargos do orçamento de R$40.030,00 (validade 20/12/2026, pagamento à vista por transferência; consulta não é aceite nem pedido). Ana responde em 2 linhas: "As informações dos impostos são enviados na Nota Fiscal." — responde a pergunta apenas apontando a NF, sem discriminar os tributos. Pendência: receber/comparar a NF e retomar a discriminação (ou confirmar que a NF cobre todos os tributos). Não é follow-up automático do loop; não houve envio nesta execução.

O loop **não viu** essa resposta: não lê Gmail, e `info@timberlake-analytics.com.br` não está em nenhum ledger nem em `app/data/discovered_leads.json` (266 entradas). A thread do Tiago/INGRAM (11:37Z) segue pendente como no run anterior (SKU 404K6C#AC4, sem preço/estoque/prazo/frete). Não houve envio nesta execução.

Nota: nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T16:01:15Z`, conteúdo 3/0/0/0, `selected []`, `errors []`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo (`automation/reply_followup_loop_report_20261221T1601Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit: `10f5c2b41a` (`chore(reply-followup): run report 20261221T1601Z — 3 sinais, 0 envios (no-op)`), sobre `cb3cd5bb42`.
- Push: `cb3cd5bb42..10f5c2b41a` → `origin/deliver-homepage-sanity-20261114` (exit 0).
- Verificação four-way em `10f5c2b41a`: local == origin == ls-remote == GitHub API = `10f5c2b41a4d668f80be57bc1e0e95f9ed3d8a01`, 0/0.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 2h com 32 threads classificadas por categoria e a resposta nova (Timberlake) identificada como item humano.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: 3 sinais ≠ "sem resposta"; uma resposta real nova (Timberlake) passou batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1–2h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `reply` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commits concorrentes no mesmo minuto] → [Registrar base atual, não reescrever; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Timberlake/INGRAM e TIMBERLAKE reais não foram detectados]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~220 dirty/untracked]