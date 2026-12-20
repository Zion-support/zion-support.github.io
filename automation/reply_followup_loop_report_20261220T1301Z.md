# reply_followup_loop.py — 2026-12-20T1301Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-20T13:01:33.798444+00:00`, `run_id 20261220-130133`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de enviados):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

Não há resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três (total 0). Linhas não contadas por defeito latente, não alterado:

- `john@tsit.com` / `already_replied_in_thread` (2 linhas) — o regex `\b(replied|reply|re)\b` não casa com `_` (underscore é word char); o endereço estaria mascarado de qualquer forma.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`, e a lista vira chave inválida no `sent_map`.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1202Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-20T13:01:33.798444+00:00`, conteúdo 3/0/0/0, sha256 `2dcfb06ab1b96b5e2f4100a089cda6aa79d39db20b0e9d27a63e6164f975fa5c`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Gmail — scan indisponível neste run (quota)

`gog gmail ls "newer_than:2d" -j --all --max=500` → **403 rateLimitExceeded** (quota `Queries` excedida), sem retry por política. O loop não lê Gmail; a conclusão de 0 envios vem dos ledgers. Último scan read-only completo válido: **12:01Z** (925 threads, `nextPageToken=""`), sem reply humana de lead rastreado após 09:02Z. A janela 12:01Z–13:01Z não foi verificada por limitação de quota.

Itens fora de escopo (do scan de 12:01Z) permanecem não-reply: Metainox OOO (retorno 05/01/2027), DSN `joestmavi@mavi.com.br` (hard bounce 5.1.3, sem reenvio), Newtonteste (cold pitch), Datech World (vendor registration), Veritas Pericia (parceria regional), TRE/SP (registro de licitação), Homer (inbound novo sobre o site), CM Comandos (thread viva; pendência é a resposta humana do Kleber).

## Entrega

- Relatório local: este arquivo (`automation/reply_followup_loop_report_20261220T1301Z.md`), commitado por caminho explícito.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit de relatório `0e07f2731229183d59b0a2a7c57aa3ebb450f21d`, push em `ab7b7b5b14..0e07f27312` (fast-forward; inclui os commits concorrentes do job de homepage sanidade `0ef2e315b1`/`ab7b7b5b14`).
- Verificação four-way após push: local == origin == ls-remote == GitHub API = `0e07f2731229183d59b0a2a7c57aa3ebb450f21d`, 0/0.
- Este commit de verificação atualiza apenas esta seção de entrega.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).
- Telegram 8435383377 — este resumo é a entrega configurada.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; shas/linhas dos três ledgers idênticos ao run anterior; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commits por caminho explícito.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; corrigir gate/dedupe como mudança revisada com dry-run; Gmail em quota neste run, sem scan da última hora.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Gmail 403 rateLimitExceeded] → [Não retentar; registrar scan indisponível com timestamp e apoiar a conclusão no ledger; manter o último scan válido explícito.]
- [Push em branch compartilhada com commits concorrentes] → [Push normal; se rejeitado, fetch específico da branch + rebase (nunca force) e re-push; four-way; não commitar `M` pré-existente nem untracked.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: scan Gmail bloqueado por quota em 13:01Z; janela 12:01Z–13:01Z não verificada]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~205 untracked]
- [GAP: DSN `joestmavi@mavi.com.br` sem limpeza/supressão registrada; thread CM Comandos aguardando resposta do Kleber]