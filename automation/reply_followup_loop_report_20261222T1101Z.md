# reply_followup_loop.py — 2026-12-22T1101Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T11:01:38.370315+00:00`, `run_id 20261222-110138`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (`_load_jsonl_sent_emails()` carrega o próprio `LEDGER` de sinais no mapa de envios):

| sinal | status / ação | assunto | linha |
|---|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow | 5 |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement | 6 |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee | 8 |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas desde 2026-07-12). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** em todos; 0 `body-*.txt`.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é caractere de palavra; a linha também está mascarada no `sent_map`.
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela `newer_than:2d`, `--max=300`)

`gog gmail ls "newer_than:2d" -j --all --max=300` → **670 threads**; **358** não-notificação; 284 com label `SENT`; **17** candidatas (múltiplas mensagens, inbound, sem `SENT`).

Dos 17, 12 são threads internas (`carlos@ziontechgroup.com` — Kleber/própria domínio). Das **5 externas**, todas foram abertas:

| thread | de | msgs | última mensagem | leitura |
|---|---|---|---|---|
| `1a2652de1144f688` | shriparna.bhatt@hcltech.com | 33 | Kleber (2026-12-21T23:00Z) | Kleber por último — sem inbound pendente |
| `1a275fd97c92d15e` | Tiago.Oliveira@ingrammicro.com | 4 | Kleber (2026-12-21T15:44Z) | Kleber por último — respondido |
| `1a298bfaf6d513a8` | alexandre.souza@outmarketing.com.br | 2 | Alexandre Tili (2026-12-21T10:37Z) | newsletter em massa ("Olá, Luiz"/"Olá, Kleber") — não é resposta a outreach |
| `1a29a1713dc0f874` | vasconcelos@ewalesco.com.br | 2 | Kleber (2026-12-22T03:59Z) | Kleber por último — respondido |
| `1a290a0bdc46b0c6` | contato@newtonteste.com.br | 2 | Kleber (2026-12-20T17:57Z) | Kleber por último — respondido |

Também houve **1 thread externa de 1 mensagem** com assunto `Re:` não coberta pela varredura de múltiplas mensagens:

- `1a299312ca35c41b` — Timberlake Analytics Brasil (`info@timberlake-analytics.com.br`), Ana Lemgruber / Sales, 2026-12-21T12:20Z, `UNREAD`: texto curto sobre impostos/Nota Fiscal. **1 fio humano não respondido**, mas é o fio comercial/handoff já registrado no run de 0902Z — não é follow-up automático; permanece para ação humana/comercial.
- `1a29d4eb4b577094` — Pictest (`pictest@pictest.com.br`), 2026-12-22T07:31Z: mensagem **gerada automaticamente pela caixa postal** — descartada.

**Resultado: 0 respostas comerciais humanas pendentes para resposta automática.** O 0 envios é o resultado correto, porém por outro motivo que o que o loop reporta (ele não lê Gmail).

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T11:01:38.370315+00:00`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 2 dias com 670 threads / 358 humanas / 17 candidatas e 5 externas abertas uma a uma — 0 resposta comercial pendente além de 1 fio human handoff (Timberlake).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. O fio Timberlake é o caso concreto: resposta humana não detectada pelo loop.
- Job concorrente: homepage sanity 1102Z (`f3274eb75a`, `04b790e93f`) já commitado/pushado antes deste run — base `04b790e93f` inclui os dois. Sem amend/force; `git add` por caminho explícito; `M outreach-send-log.jsonl` e untracked pré-existentes intocados/não commitados.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano/comercial; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage sanity 1102Z já commitado/pushado antes deste run)] → [Conferir HEAD == `ls-remote` antes de commitar; se o push for rejeitado, rebase/merge e re-push preservando o commit do outro job; nunca amend/force-push.]
- [Tracker raiz é append por job concorrente] → [Depois de cada push, conferir `git show HEAD:.cron_last_commit_tracker`; se a entrada deste run não for a última, reanexar e re-push preservando as linhas; nunca assumir que o append sobreviveu por ter acontecido.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12/16; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `04b790e93fd074ffd6d0ba9ab272f878f151d7fd` == `ls-remote` antes de commitar (inclui os commits concorrentes do homepage sanity 1102Z: `f3274eb75a`, `04b790e93f`).
- Commits: relatório `3266b26d822727e162b2d78717e6272b1d22f6b6`, sync do tracker `6138688e1d9b379eb02f5a5f2930f45ae57add2d`, preenchimento da verificação `8282a60dca3c03c4d9026d32bbd309bdd2b29e1d` e verificação final `<SHA_FINAL>`.
- Push fast-forward `04b790e93fd074ffd6d0ba9ab272f878f151d7fd..8282a60dca3c03c4d9026d32bbd309bdd2b29e1d` (sucesso).
- Verificação four-way em HEAD `8282a60dca3c03c4d9026d32bbd309bdd2b29e1d`: local == origin == ls-remote == GitHub API = `8282a60dca3c03c4d9026d32bbd309bdd2b29e1d`; `git show HEAD:.cron_last_commit_tracker` termina em `3266b26d822727e162b2d78717e6272b1d22f6b6` (commit do relatório); a sincronização do tracker é `6138688e1d9b379eb02f5a5f2930f45ae57add2d`; nenhum commit estrangeiro no tip (só commits deste run), preservados os commits concorrentes do homepage sanity 1102Z (`f3274eb75a`, `04b790e93f`). Sem amend/force; `git add` por caminho explícito. `M outreach-send-log.jsonl` e untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em `8282a60dca3c03c4d9026d32bbd309bdd2b29e1d`; o commit que a atualiza é este (E), seguido de novo push + four-way em E.