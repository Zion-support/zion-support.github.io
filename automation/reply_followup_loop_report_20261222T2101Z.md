# reply_followup_loop.py — 2026-12-22T2101Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T21:01:45.299773+00:00`, `run_id 20261222-210145`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

- O classificador só aceita status explícitos de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) ou corpo com sinal real (`replied`/`reply`, `>>>`, `wrote:`). Artefatos outbound antigos (`sent_found`, `already_replied_in_thread`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `no_reply`, `send_blocked_analysis`), o próprio Kleber, listas em `to`, `to_addr` e corpos curtos são descartados.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas, todas artefatos outbound/arqueivo (sem status de resposta). Linhas 1-4 (`john@tsit.com`: `sent_found`/`already_replied_in_thread`), 3 e 7 (`rimpy.bawa@techsub.it`: `bounce_thread_already_present`), 5-6 (`tsit-quotes`/`homer-contact`: `already_sent_ceo_reply`), 8 (`kleber@...`: `already_sent_ceo_reply`, auto), 9 (`to_addr` `rsingh@solyssey.com` + `decision: no_reply`), 10 (`draft_ceo_reply` para `api@heygen.com`, sem `status`), 11 (`to` como lista + `last_status: sent`). Nenhuma linha com status de resposta.
- `lead-crm/ceo_outreach_ledger.jsonl`: 5 linhas — 3 `sent` (mweiss@procurri.com x2, fabricioecheverria@gmail.com) + 2x404 sem `to`/assunto (`leads@servi.com`, `anjali@quantomtech.com`). `lead-crm/outreach_sent_history.jsonl`: 1 linha `send_blocked_analysis`. Nenhum `to` de resposta.
- O loop não lê Gmail. O 0 é o resultado correto para a fonte que ele consulta, mas não é prova de que não houve resposta humana — a varredura de Gmail abaixo é independente.

## Gmail — scan read-only (janela 1h e 6h)

- 1h (`newer_than:1h`, 20:05Z→21:05Z): **14 threads**. A única resposta externa nova na janela é `1a2239c0dc35e8d9` (CLS Soluções), última mensagem de `nicodemos@clsinfo.com.br` em 20:45:18Z / 17:45 -03 — orçamento atualizado da Opção A com PDF anexo; handoff comercial. As demais são internas (Carlos/Kleber), GitHub, LinkedIn, promoções, ChatGPT e notificações de calendário.
- 6h (`newer_than:6h`, 15:05Z→21:05Z): **94 threads**. Consulta direta aos três remetentes retorna exatamente as mesmas 3 threads conhecidas, sem nova:
  - `1a2580a9e82a1f10` — Delbras UPS; resposta de `coordenacaotecnica@delbrasups.com.br` em 19:41:11Z / 16:41 -03: pede modelo do equipamento e descritivo das falhas para a proposta; handoff comercial.
  - `1a160b2f556fa5d1` — CoelhoLog; resposta de `contato@coelholog.com.br` em 19:18:34Z / 16:18 -03: "Conectamos a reunião porém não tivemos aceite na mesma!" (reunião de 22/12 14:00 não conectou/sem aceite); handoff comercial.
  - `1a2239c0dc35e8d9` — CLS Soluções; resposta de `nicodemos@clsinfo.com.br` em 20:45:18Z / 17:45 -03: orçamento atualizado para a Opção A, PDF anexo; handoff comercial.
- Nenhuma resposta externa nova além dessas 3; nenhuma foi enviada pelo loop (ele não consulta Gmail). As 3 permanecem para triagem humana/comercial.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script intacto (235 linhas / 8490 B / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`); `python3 -m py_compile` OK; 14/14 casos sintéticos do classificador MATCH (3 positivos: `replied`, `inbound_reply`, corpo com "reply"; 11 negativos: `sent` com corpo de reply, `no_reply`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, self, `to` lista, corpo curto com status `sent`, `to_addr`+`no_reply`, `to_addr` sem status, lista em `to_addr`).
- JSON do run re-lido: 0/0/0/0, `selected []`, `errors []`.
- Gmail 1h: 14 threads, 1 resposta externa (CLS); 6h: 94 threads, as 3 respostas conhecidas e nenhuma nova.
- `git status`: `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc` e `M outreach-send-log.jsonl` são pré-existentes e intactos/não commitados; untracked pré-existentes intactos/não commitados. O script não alterou arquivos rastreados.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; py_compile OK; 14/14 casos do classificador (com duas ressalvas abaixo); Gmail 1h/6h com as 3 respostas conhecidas e nenhuma nova.
- O que poderia ser melhor: o loop continua cego ao Gmail e os ledgers param em 2026-07-12/16; as 3 respostas da última hora não seriam capturadas nem no tick seguinte sem uma fonte de Gmail. A correção de fundo é uma mudança revisada com `--dry-run`, leitura de Gmail (threads/mensagens) e gate de 7 dias completos — não patch em cron. Relatório ~60 linhas para um 0/0 no-op é longo (auditoria completa preservada).
- Risco observado: `reply_signals_found=0` significa "nada na fonte de ledgers", não "sem oportunidades". As 3 respostas reais do período (Delbras, CoelhoLog, CLS) mostram o falso-negativo concreto.
- Job concorrente: sanity 2030Z (`d172bfbd19` → `7788a49956`) já commitado/pushado antes deste run; base `7788a49956` inclui ambos. Sem amend/force; `git add` por caminho explícito.

## Gap check

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12/16; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção]
- [GAP: classificador trata qualquer status contendo "reply" como resposta — `draft_ceo_reply` seria falso positivo se aparecer como `status`; não ocorre nos ledgers atuais. O heuristic de corpo é só em inglês (`reply`, `wrote:`, `on `, `>>>`), então corpos em português sem marcador podem ser perdidos se não houver status.]

## Regras

- [Reply-followup cron] -> [run exato, verificar exit 0 + contagens do JSON, hash/linhas dos ledgers, py_compile + 14/14 classificador, scan Gmail 1h/6h independente; reportar 0/0 como falso-negativo se o Gmail mostrar respostas, nunca como "sem oportunidade"].
- [Deliver to origin] -> [confirmar tracker canônico raiz `.cron_last_commit_tracker`; append SHA do relatório, commit, push FF, four-way local==origin==ls-remote==API; re-checar ls-remote imediatamente antes do push].

## Delivery

- Relatório `automation/reply_followup_loop_report_20261222T2101Z.md` -> commit A -> append A em `.cron_last_commit_tracker` -> commit B -> push FF em `origin/deliver-homepage-sanity-20261114` -> four-way verification.