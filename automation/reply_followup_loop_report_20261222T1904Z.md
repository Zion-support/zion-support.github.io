# reply_followup_loop.py — 2026-12-22T1904Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T19:04:27.286717+00:00`, `run_id 20261222-190427`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

- O classificador só aceita status explícitos de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) ou corpo com sinal real (`replied`/`reply`, `>>>`, `wrote:`). Artefatos outbound antigos (`sent_found`, `already_replied_in_thread`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `no_reply`, `send_blocked_analysis`), o próprio Kleber, listas em `to`, `to_addr` e corpos curtos são descartados.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas, inalteradas desde 2026-09-20T09:50:13Z. Linhas 1-4 (`john@tsit.com`: `sent_found`/`already_replied_in_thread`), 3 e 7 (`rimpy.bawa@techsub.it`: `bounce_thread_already_present`), 5-6 (`tsit-quotes`/`rimpy`/`homer-contact`: `already_sent_ceo_reply`), 8 (`kleber@...`: `already_sent_ceo_reply`, auto), 9 (`to_addr` `rsingh@solyssey.com` + `decision: no_reply`), 10 (`draft_ceo_reply`, sem `status`), 11 (`to` como lista + `last_status: sent`). Nenhuma linha com status de resposta.
- `lead-crm/ceo_outreach_ledger.jsonl`: 5 linhas — 3 `sent` (mweiss@procurri.com x2, fabricioecheverria@gmail.com) + 2x404 sem `to`/assunto (`leads@servi.com`, `anjali@quantomtech.com`). `lead-crm/outreach_sent_history.jsonl`: 1 linha `send_blocked_analysis`. Nenhum `to` de resposta.
- O loop não lê Gmail. O 0 é o resultado correto para a fonte que ele consulta, mas não é prova de que não houve resposta humana — a varredura de Gmail abaixo é independente.

## Gmail — scan read-only (janela ~19:04Z → 19:20Z, `newer_than:1h`)

`gog gmail ls "newer_than:1h" -j --max=100` → **7 threads**. Nenhuma é sinal para o loop (o loop não lê Gmail); a classificação abaixo é para triagem humana/comercial.

| thread | de / para | assunto | última msg (UTC / -03) | leitura | situação |
|---|---|---|---|---|---|
| `1a29b48ab82cca7b` | Kleber → TCE-GO; resposta de `licitacoes@tce.go.gov.br` | Pedido de esclarecimento \| PE 61/2026 \| Proc. 202600047004126 \| Datas e versão vigente | 2026-12-22T18:58:43Z / 15:58 | UNREAD, IMPORTANT | **resposta externa**: certame dia 14 (não 13), em breve alteração no site; handoff de compras/licitações. Sem envio automático. |
| `1a29e8171206905c` | Carlos ↔ Julio Cesar (Espigão Informática) | Re: Espigão Informática e Zion \| atendimento avulso em Cacoal/RO | 2026-12-22T18:52:32Z / 15:52 | UNREAD | **resposta externa**: R$ 650,00 para até 2h, R$ 150,00/h adicional; não reserva; handoff comercial/Carlos. Sem envio automático. |
| `1a28b7a4512f4f35` | Carlos/Kleber ↔ Andrey Alves (Grupo Inlog) | RE: Zion \| disponibilidade e ficha do conector Santana 062-0045 | 2026-12-22T18:51:53Z / 15:51 | UNREAD, IMPORTANT | **resposta externa**: 19 embalagens lacradas / 1.900 conectores, frete incluso, retirada em Joinville/SC; proposta em anexo; handoff comercial. Sem envio automático. |
| `1a27b3e58efd103e` | Kleber/Carlos ↔ System Frame | Cotação Zion \| Locação Aruba de 740 W por seis meses na Bahia | 2026-12-22T18:20:37Z / 15:20 | UNREAD, IMPORTANT | thread ativa: prazo ajustado para 12 meses; Carlos enviou razão social/CNPJ/dados de contrato; handoff comercial. Sem envio automático. |
| `1a29ef14f12da2f9` | Carlos → Regis (System Frame) | Locacão de itens ARUBA | 2026-12-22T18:08:50Z / 15:08 | UNREAD | **handoff interno**: pedido de cotação para 6 e 12 meses; sem envio automático. |
| `1a29f05bae72b9b1` | Samsung | Tem presentes com mais de R$ 5.200 OFF! | 2026-12-22T18:31:21Z / 15:31 | UNREAD, CATEGORY_PROMOTIONS | ruído (promoção). |
| `1a29bf99d9cd6ed7` | ChatGPT | [Task Update] Zion \| Novas respostas e pedidos de atendimento | 2026-12-22T19:02:56Z / 16:02 | UNREAD, CATEGORY_PERSONAL | ruído/atualização de tarefa (26 msgs). |

Fora de escopo: notificações GitHub Actions, Google/account, promoções/newsletters, calendário e threads internas de `carlos@ziontechgroup.com` / `all@ziontechgroup.com`.

Janela 6h (`newer_than:6h`, 104 threads): os handoffs de 1801Z permanecem inalterados — Aventis `1a29ae9104cbcb00`, última mensagem de Regis Casellato 2026-12-22T18:02:23Z (15:02); AJA `1a27b15afe9084b4`, última mensagem de Jose Luiz 2026-12-22T17:35:33Z (14:35). Sem nova resposta externa nessa janela.

**Resultado: 0 sinais para o loop (fonte de ledgers), mas 4 threads comerciais externas e 1 handoff interno na janela de 1h, todos fora do escopo do loop e não enviados.** As respostas externas parecem completas (preço, proposta, data), mas a triagem final é humana/comercial.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script intacto (235 linhas / 8490 B / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`); `python3 -m py_compile` OK; 15/15 casos sintéticos via `_extract_reply_state_from_ledger` MATCH (5 positivos: `replied`, `inbound_reply`, `reply`, corpo com "reply", corpo com `>>>`; 10 negativos: `sent`, `no_reply`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, self, `to` lista, corpo curto, corpo sem sinal, `to_addr`+`no_reply`).
- JSON do run re-lido: 0/0/0/0, `selected []`, `errors []`.
- `git status`: `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc` (gerado por py_compile) e `M outreach-send-log.jsonl` (pré-existente, outro job) intactos/não commitados; untracked pré-existentes intactos/não commitados.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; py_compile OK; 15/15 casos do classificador; Gmail scan de 1h com 7 threads e 4 respostas comerciais externas + 1 handoff interno identificadas fora do loop.
- O que poderia ser melhor: o loop continua cego ao Gmail e os ledgers param em 2026-09-20; as 4 respostas externas na janela de 1h não seriam capturadas nem no tick seguinte sem uma fonte de Gmail. A correção de fundo é uma mudança revisada com `--dry-run`, leitura de Gmail (threads/mensagens) e gate de 7 dias completos — não patch em cron. Relatório ~? linhas para um 0/0 no-op é longo (auditoria completa preservada).
- Risco observado: `reply_signals_found=0` significa "nada na fonte de ledgers", não "sem oportunidades". As 4 respostas externas da janela de 1h mostram o caso concreto.
- Job concorrente: homepage sanity 1900Z (`c9d22f4b65` → `0f3b9f2daf`) já commitado/pushado antes deste run; base `0f3b9f2daf` inclui esse commit. Sem amend/force; `git add` por caminho explícito.

## Gap check

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M automation/scripts/__pycache__/...pyc` gerado por py_compile — fora do escopo deste run]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `0f3b9f2daff8aa5aff7adab072295afcafd86202` == `origin/<branch>` antes de commitar; tracker tail `c9d22f4b659dc75a5a1c0dec20d0d2ca2493eadf` (report do sanity 1900Z).
- Base antes de commitar: `0f3b9f2daff8aa5aff7adab072295afcafd86202` == `origin/deliver-homepage-sanity-20261114`; tracker tail antes: `c9d22f4b659dc75a5a1c0dec20d0d2ca2493eadf` (report do sanity 1900Z).
- Commits: A = `9d076b9b5761849c0fe3ee71daf1376721bcfb3d` (este relatório); B = `5a0c3520877b5ce175a94cf1264666daf9f3dc4d` (append do SHA de A no tracker); C = esta verificação final (este commit). Push fast-forward `0f3b9f2daf..C` depois de C.
- Verificação four-way em `C` (este commit): local == origin == ls-remote == GitHub API = `C` (este commit); `git show HEAD:.cron_last_commit_tracker` termina em `9d076b9b5761849c0fe3ee71daf1376721bcfb3d` (A); a sincronização do tracker é `5a0c3520877b5ce175a94cf1264666daf9f3dc4d` (B); range `0f3b9f2daf..C` = A/B/C apenas, sem commit estrangeiro no tip; preservados os commits concorrentes do sanity 1900Z. Sem amend/force; `git add` por caminho explícito. `M ...pyc` (py_compile) e `M outreach-send-log.jsonl` (pré-existente) intactos/não commitados; untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em `C` (este commit); os hashes de A/B são reais, C se refere a si mesmo. Sem D salvo correção de relatório.