# reply_followup_loop.py — 2026-12-20T1103Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-20T11:03:06.778743+00:00`, `run_id 20261220-110306`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de enviados):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

Não há resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três (total 0). Linhas não contadas por defeito latente, não alterado:

- `john@tsit.com` / `already_replied_in_thread` — o regex `\b(replied|reply|re)\b` não casa com `_` (underscore é word char); o endereço estaria mascarado de qualquer forma.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`, e a lista vira chave inválida no `sent_map`.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 1001Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: sha256 `593394927c7834189baa8fad346c1192ceef95b35ce3d1bf06fbfd5aeb654aaa` (ts/run_id novos; conteúdo 3/0/0/0).
- Nenhum `body-*.txt`. Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.

## Gmail — scan read-only completo (o loop não lê Gmail)

`gog gmail ls "newer_than:2d" -j --all --max=500` → **950 threads**, `nextPageToken=false` (janela 18/12 09:00Z–20/12 11:03Z). Classificação por remetente/labels:

- 332 notificações GitHub (kilo-code, bolt-new, github-actions, notifications@github)
- 315 envios SENT da campanha (fichas/cotações)
- 300 outras entradas (internas `carlos@ziontechgroup.com`, marketing, parceiros, licitações)
- 1 Metainox OOO, 1 Duolingo marketing, 1 DSN

Itens não-reply, todos fora do escopo do loop:

- **Metainox** (`vendas@metainox.com.br`), 20/12 05:50Z — férias coletivas 21/12/2026–04/01/2027, retorno 05/01/2027. OOO, não reply; nenhum follow-up antes do retorno.
- **Duolingo** (`hello@duolingo.com`), 20/12 04:01Z — marketing/lembrete. Não reply.
- **DSN** (`mailer-daemon`), 20/12 06:58Z — `joestmavi@mavi.com.br`, status 5.1.3 Address not found, last attempt 19/12 22:58 PST. Hard bounce do próprio envio, não reply: sem reenvio; validar/limpar/suprimir o endereço e registrar.
- **Newtonteste** (`contato@newtonteste.com.br`), 19/12 21:10Z — cold pitch de calibração para `commercial@`. Não reply.
- **Datech World** (`contact@datech.world`), 19/12 19:24Z — Fwd de cadastro de fornecedor/vendor registration. Não reply.
- **Veritas Pericia** (`contato@veritasconnect.com.br`), 18/12 21:27Z — qualificação de parceria regional. Inbound comercial, não reply de lead rastreado.
- **TRE/SP** — Adriana Leghetti (`adriana.ferrario@tre-sp.jus.br`), 18/12 18:27Z — registro formal de licitação. Inbound público, não reply de lead rastreado.
- **Homer** (`ajuda@homer.com.br`), 19/12 15:01Z — "Kleber, mostre no seu site só os imóveis da sua região". Inbound novo sobre o site, não é a thread `homer-contact` de 2026-07-12; não se aplica follow-up genérico.
- **CM Comandos** (`assistencia@cmcomandos.com.br`) — thread viva desde 16/12; última mensagem de Laura 18/12 14:32Z com tabela de valores. Kleber ainda não respondeu: item humano/CRM, não sinal do loop (e não se aplica follow-up automático — a pendência é a resposta do Kleber).

Nenhuma dessas caixas é resposta a um dos 3 candidatos do ledger; nenhum envio automático foi feito.

## Entrega

- Relatório local: este arquivo (`automation/reply_followup_loop_report_20261220T1103Z.md`), commitado por caminho explícito.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit de relatório `6deea2640c` ("chore(reply-followup): run report 20261220T1103Z — 3 signals, 0 sends (no-op)"), push `f7f85d7e72..6deea2640c` (fast-forward, sem rebase).
- Verificação four-way após push: local == origin == ls-remote == GitHub API = `6deea2640c7704672967d903694fc34946264a27`, 0/0. Este commit atualiza apenas esta seção de entrega.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. ~205 untracked pré-existentes — não commitados (`git add -A` não usado).
- `.cron_last_commit_tracker` intacto (tracker do job de homepage sanidade).
- Telegram 8435383377 — este resumo é a entrega configurada.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; shas/linhas dos três ledgers idênticos ao run anterior; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail `--all` sem truncamento (950, `next=false`); OOO/marketing/DSN/vendor/cold classificados como não-reply; commits por caminho explícito.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; corrigir gate/dedupe como mudança revisada com dry-run; o DSN novo precisa de limpeza/supressão registrada; a thread CM Comandos aguarda resposta humana do Kleber.

## Regras extraídas

- [Loop com ledgers parados e só artefatos outbound] → [Esperar 3/0 no-op; verificar hashes + `followup_sent`=0 + script intacto + Gmail após a execução; rotular linhas como saída, não demanda; nunca citar relatório antigo como resultado de hoje.]
- [Gmail `--all` com 950 threads] → [Usar `--all --max=500` e confirmar `nextPageToken=false`; só então classificar por remetente/label; tratar OOO/marketing/DSN/vendor/cold como não-reply.]
- [DSN de envio próprio do CEO] → [Classificar como hard bounce, não reply; sem reenvio; identificar mailbox local e validar/limpar/suprimir, registrando separadamente.]
- [Thread com última mensagem do lead aguardando resposta do CEO] → [Não é sinal de follow-up do loop; item humano/CRM, sem envio automático.]
- [Push em branch compartilhada com commit concorrente] → [Se rejeitado, fetch + `rebase --autostash` e re-push; nunca force-push.]

Gap check:

- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail em `reply_followup_loop.py`]
- [GAP: DSN `joestmavi@mavi.com.br` (20/12) sem limpeza/supressão registrada]
- [GAP: thread CM Comandos aguardando resposta do Kleber desde 18/12; não logada em ledger/CRM]
- [GAP: Homer inbound de site 19/12 sem log/CRM]
- [GAP: ledgers param em 2026-09-20; envios manuais/campanha recentes não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~205 untracked]
