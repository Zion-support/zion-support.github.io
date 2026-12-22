# reply_followup_loop.py — 2026-12-22T0004Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T00:04:34Z`, `run_id 20261222-000434`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto | linha |
|---|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow | 5 |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement | 6 |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee | 8 |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas — sha256 idêntico ao pré-run). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** em todos; 0 `body-*.txt`.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é caractere de palavra; a linha também está mascarada no `sent_map`.
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela após 2026-12-19, excluindo GitHub/OpenAI)

`gog gmail messages list "in:inbox after:2026/12/19 -from:notifications@github.com -from:noreply@tm.openai.com"` → dezenas de threads, incluindo respostas reais que o loop não vê (ele não lê Gmail). Três fios Kleber await reply, verificados por ordem de mensagens:

| thread / remetente | data (-03) | leitura |
|---|---|---|
| Asmontec — `comercial@asmontec.com.br`, `Re: Asmontec \| ficha de pós-venda para salas limpas` | 2026-12-21 15:44:48 | última mensagem do fio; Kleber enviou 15:01:53 -03, o contato respondeu 43 min depois → **awaiting Kleber** |
| Timberlake — Ana Lemgruber, `Re: Consulta técnica \| manutenção de licenças EViews 14 do tipo Seat` | 2026-12-21 12:20:54 | mensagem única no fio → **awaiting Kleber** |
| Symmetry — Tatiana Gomes, `Re: Symmetry × Zion \| Consulta de locação HPE Aruba por seis meses na Bahia` | 2026-12-21 11:44:36 | última das 7 mensagens; último envio de Kleber 2026-12-19 08:39:57 -0800 → **awaiting Kleber** |
| City of Abilene — `procurement@abilenecityhall.com`, RFP de Internet Services e Managed IT | 2026-12-21 15:03:11 | mensagem única, novo RFP (não é reply); fora do escopo do loop, oportunidade a triar |

Fora desses, os demais fios de contato já foram respondidos por Kleber hoje (CoelhoLog 19:55:56 -0800 após o 22:55:18Z de Bruno; SST 22:17:44Z após 22:10:34Z; Estação do Vidro 16:49 após 16:43; R4 14:45 após 13:40; ATX 11:34 após 11:15; Ingram 13:04 após 11:37). Grupoinlog e Eletron Luz são fios de `carlos@ziontechgroup.com`, não de Kleber. Demais threads são promoções, faturamento, CI/GitHub ou atualizações internas.

**Nenhum envio automático.** Os 3 itens acima são handoff humano/CRM; o loop não deve responder sozinho.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T00:04:34Z`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito).

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `ba7153c8b6bd1f02ad38c434a11e83eb20026a36` == `ls-remote` antes de commitar.
- Commits: relatório `f32079ea75c7e56f812d6691708ffb3f4080e326` (`chore(report): reply-followup loop 20261222T0004Z — 3 sinais, 0 envios (no-op)`) e sync do tracker `92cb00c5adc528c08b8a86b7f2e22cbf36f49ee0` (`chore(sync): tracker sync for reply-followup 20261222T0004Z`).
- Push fast-forward `ba7153c8b6..92cb00c5ad`.
- Verificação four-way em HEAD `92cb00c5adc528c08b8a86b7f2e22cbf36f49ee0`: local == origin == ls-remote == GitHub API = `92cb00c5adc528c08b8a86b7f2e22cbf36f49ee0`; `git show HEAD:.cron_last_commit_tracker` termina em `f32079ea75c7e56f812d6691708ffb3f4080e326`; nenhum commit estrangeiro no tip. Sem amend/force; `git add` por caminho explícito (relatório + tracker). `M outreach-send-log.jsonl` e ~225 untracked pré-existentes intactos/não commitados.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail scan separou 3 fios reais awaiting Kleber.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commits concorrentes no mesmo minuto] → [Conferir base e `ls-remote` antes de commitar/push; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job; nunca amend/force-push.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Fahad Afzal (talento) e respostas reais não detectadas pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~225 dirty/untracked]