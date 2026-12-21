# reply_followup_loop.py — 2026-12-21T1502Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (ignorado pelo git), `ts 2026-12-21T15:02:31Z`, `run_id 20261221-150231`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0**.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — o status contém `reply`, mas `_` não é limite de palavra no regex, então não casa; a linha também está mascarada no `sent_map` (a própria linha tem `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:1h" --all -j --max=200` → exit 0, **26 threads**, `nextPageToken` vazio (janela ~11:03Z–15:02Z).

Classificação por categoria real:

| categoria | threads |
|---|---|
| GitHub/CI/bot (notificações, workflows, PR kilo-code, task update do ChatGPT) | 13 |
| Interno (carlos@, marcelo.silveira via commercial@, listas internas) | 4 |
| SENT próprias (ATX 11:34Z; Intelbras 11:57Z) | 2 |
| Humano externo real | **1** — Tiago.Oliveira@ingrammicro.com (ver abaixo) |
| Promo externo (Everingham & Kerr, newsletter, Adobe, TikTok, calendário) | 5 |

**Resposta inbound real e recente (fora dos ledgers):** Tiago.Oliveira@ingrammicro.com — thread `1a275fd97c92d15e`, "OPORTUNIDADE - INGRAM - HP SIMPRESS", 3 mensagens, última hoje ~11:37 (-03). Linha do tempo:

- 14/12 19:11Z — Tiago avisa que os modelos de lançamento HP SIMPRESS estão em estoque (hardware, não suprimentos).
- 19/12 08:48 (-03) — Kleber responde com perguntas detalhadas: SKU nacional, ficha técnica (duplex/OS), estoque, prazo e preço unitário com frete para Rio Branco/AC; ponto decisivo = garantia presencial de 12 meses com início do reparo em até 7 dias úteis; prazo de retorno até segunda, 21/12, 15h de Brasília; "só consulta, sem reserva nem pedido".
- 21/12 ~11:37 (-03) — Tiago responde com o SKU **404K6C#AC4** (HP OfficeJet Pro 9130 AIO), anexa datasheet PDF e os canais de suporte; **ainda não** informa preço, estoque, prazo de entrega ou frete.

O loop **não viu** essa resposta: não lê Gmail, e `Tiago.Oliveira@ingrammicro.com` não está em nenhum ledger nem em `app/data/discovered_leads.json` (266 entradas). É um inbound real aguardando retorno (preço/estoque/prazo/frete + certificado de garantia), não um follow-up automático do loop. Não houve envio nesta execução.

Nota: nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-21T15:02:31Z`, conteúdo 3/0/0/0, `selected []`, `errors []`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo (`automation/reply_followup_loop_report_20261221T1502Z.md`).
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit: `ee71b9d56f` (`chore(reply-followup): run report 20261221T1502Z — 3 sinais, 0 envios (no-op)`), sobre `ef30894ef3`.
- Push: `ef30894ef3..ee71b9d56f` → `origin/deliver-homepage-sanity-20261114` (exit 0).
- Verificação four-way em `ee71b9d56f`: local == origin == ls-remote == GitHub API = `ee71b9d56f1e19097f1ab25051185a17879f78e4`, 0/0.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; commit por caminho explícito; Gmail 1h com 26 threads classificadas por categoria e o único humano externo real identificado (Tiago/INGRAM).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: 3 sinais ≠ "sem resposta"; uma resposta real (Tiago) passou batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `reply` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commits concorrentes no mesmo minuto] → [Registrar base atual, não reescrever; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Tiago/INGRAM real não foi detectado]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~220 dirty/untracked]