# reply_followup_loop.py — 2026-12-22T1801Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T18:01:30.678384+00:00`, `run_id 20261222-180130`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

- O classificador só aceita status explícitos de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) ou corpo com sinal real (`replied`/`reply`, `>>>`, `wrote:`). Artefatos outbound antigos (`sent_found`, `already_replied_in_thread`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `no_reply`, `send_blocked_analysis`), o próprio Kleber, listas em `to`, `to_addr` e corpos curtos são descartados.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas, inalteradas desde 2026-09-20T09:50:13Z. Linhas 1-4 (`john@tsit.com`: `sent_found`/`already_replied_in_thread`), 3 e 7 (`rimpy.bawa@techsub.it`: `bounce_thread_already_present`), 5-6 (`tsit-quotes/rimpy`/`homer-contact`: `already_sent_ceo_reply`), 8 (`kleber@...`: `already_sent_ceo_reply`, auto), 9 (`to_addr` `rsingh@solyssey.com` + `decision: no_reply`), 10 (`draft_ceo_reply`, sem `status`), 11 (`to` como lista + `last_status: sent`). Nenhuma linha com status de resposta.
- `lead-crm/ceo_outreach_ledger.jsonl`: 5 linhas — 3 `sent` (mweiss@procurri.com x2, fabricioecheverria@gmail.com) + 2x404 sem `to`/assunto (`leads@servi.com`, `anjali@quantomtech.com`). `lead-crm/outreach_sent_history.jsonl`: 1 linha `send_blocked_analysis`. Nenhum `to` de resposta.
- O loop não lê Gmail. O 0 é o resultado correto para a fonte que ele consulta, mas não é prova de que não houve resposta humana — a varredura de Gmail abaixo é independente.

## Gmail — scan read-only (janela ~17:03Z → 18:04Z, `newer_than:1h`)

`gog gmail ls "newer_than:1h" -j --all --max=500` → **17 threads**. Fora de resposta comercial: 6 notificações de falha de GitHub Actions (Composio Health & Credentials Sync), 1 reply de bot `kilo-code-bot` em `zion-app-network`, 1 atualização de tarefa da ChatGPT (21 msgs), 2 avisos de conta/pagamento Google, 3 promoções (Kenlo, Restaurante Jangada, ServiceNow), 1 interno de `carlos@` (Artech) e 1 SENT do Kleber para a Brame (2 msgs, última 17:09:03Z, só outbound).

Fios com mensagem recebida nesta hora (handoff, sem envio automático):

| thread | de | assunto | última msg (UTC / -03) | leitura | situação |
|---|---|---|---|---|---|
| `1a29ae9104cbcb00` | Aventis Rental (`regis.casellato@aventisrental.com.br`, `igor.garcia@aventisrental.com.br`) via AJA Tech | Re: Locação HPE Aruba por seis meses na Bahia | 2026-12-22T18:02:23Z / 15:02 | UNREAD, IMPORTANT — 4 msgs | **resposta comercial direta**: "Temos disponíveis os itens abaixo: Poderia nos dizer se atendem?" — chegou ~53s após o run; o loop não lê Gmail, então não viu nem agiu. Handoff comercial/responder Kleber. |
| `1a27b15afe9084b4` | Jose Luiz da Rocha de Almeida Junior (AJA Tech) | RES: RFQ Zion \| Locação HPE Aruba por seis meses \| Bahia | 2026-12-22T17:35:33Z / 14:35 | UNREAD — 4 msgs | handoff: Jose compartilha os contatos da Aventis Rental; aguardando commercial/Carlos. Sem envio automático. |

Fora de escopo: notificações GitHub, LinkedIn Job Alerts, mailer-daemon (DSN), atualizações de tarefa da ChatGPT, promoções/newsletters e threads internas de `carlos@ziontechgroup.com` / `all@ziontechgroup.com`.

**Resultado: 0 sinais para o loop (fonte de ledgers), mas 1 resposta comercial direta nova no Gmail (Aventis) e 1 handoff de contatos (AJA) nesta hora, ambos fora do escopo do loop e não enviados.** A pergunta direta da Aventis precisa de resposta humana/comercial; o loop não a envia.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script intacto (235 linhas / 8490 B / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`); `python3 -m py_compile` OK; 15 casos sintéticos via `_extract_reply_state_from_ledger` MATCH (positivos: `replied`, `inbound_reply`, `reply`, corpo com "reply", corpo com `>>>`; negativos: `sent`, `no_reply`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, self, `to` lista, corpo curto, corpo sem sinal, `to_addr`+`no_reply`).
- JSON do run re-lido: 0/0/0/0, `selected []`, `errors []`.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; py_compile OK; 15/15 casos do classificador; Gmail scan de 1h com 17 threads e 1 resposta comercial direta identificada fora do loop.
- O que poderia ser melhor: o loop continua cego ao Gmail e os ledgers param em 2026-09-20; a pergunta direta da Aventis chegou ~53s após o run e não seria capturada nem no tick seguinte sem uma fonte de Gmail. A correção de fundo é uma mudança revisada com `--dry-run`, leitura de Gmail (threads/mensagens) e gate de 7 dias completos — não patch em cron.
- Risco observado: `reply_signals_found=0` significa "nada na fonte de ledgers", não "sem oportunidades". O inverso também é verdade: respostas reais passam batida porque a fonte é Gmail. Os fios Aventis/AJA mostram o caso concreto.
- Job concorrente: homepage sanity 1800Z (`097cf1ae23` → `e4e33e906e`) já commitado/pushado antes deste run; base `e4e33e906e` inclui esse commit. Sem amend/force; `git add` por caminho explícito. `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc` (gerado por py_compile) e `M outreach-send-log.jsonl` (pré-existente, outro job) intactos/não commitados; untracked pré-existentes intactos/não commitados.

## Gap check

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M automation/scripts/__pycache__/...pyc` gerado por py_compile — fora do escopo deste run]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `e4e33e906ebaf123a374a7501cb4d8870189a003` == `origin/<branch>` antes de commitar.
- Commits: A = `50ce04f28df4e115338abd3337731b9b8e05bc41` (relatório), B = `2787b35115acb9f95bd6d539694f2f934409ce17` (sync do tracker), C = esta verificação final.
- Push fast-forward `e4e33e906e..C` (após C).
- Verificação four-way em `C` (este commit): local == origin == ls-remote == GitHub API = `C` (este commit); `git show HEAD:.cron_last_commit_tracker` termina em `50ce04f28df4e115338abd3337731b9b8e05bc41` (commit do relatório A); a sincronização do tracker é `2787b35115acb9f95bd6d539694f2f934409ce17` (B); nenhum commit estrangeiro no tip (só commits deste run), preservados os commits concorrentes do homepage 1800Z. Sem amend/force; `git add` por caminho explícito. `M automation/scripts/__pycache__/...pyc` (py_compile) e `M outreach-send-log.jsonl` (pré-existente) intactos/não commitados; untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em `C` (este commit); o commit que a atualiza é este (C), seguido de novo push + four-way em C.