# reply_followup_loop.py — 2026-12-22T1601Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T16:01:48.417645+00:00`, `run_id 20261222-160148`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

- O classificador corrigido (235 linhas / 8490 B / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`) só aceita status explícitos de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) ou corpo com sinal real (`replied`/`reply`, `>>>`, `wrote:`). Os artefatos outbound antigos (`sent_found`, `already_replied_in_thread`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `no_reply`) e o próprio Kleber são descartados; listas e `to_addr` não são `to` válido.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas, inalteradas desde 2026-07-12. Linhas 1-4 (`john@tsit.com`: `sent_found`/`already_replied_in_thread`), 3 e 7 (`rimpy.bawa@techsub.it`: `bounce_thread_already_present`), 5-6 (`tsit-quotes/rimpy`/`homer-contact`: `already_sent_ceo_reply`), 8 (`kleber@...`: `already_sent_ceo_reply`), 9 (`to_addr` `rsingh@solyssey.com` + `decision: no_reply`), 10 (`draft_ceo_reply`, sem `status`), 11 (`to` como lista, sem `status`). Nenhuma linha com status de resposta.
- `lead-crm/ceo_outreach_ledger.jsonl`: 5 linhas — 3 `sent` (mweiss@procurri.com x2, fabricioecheverria@gmail.com) + 2x404 sem `to`/assunto (`leads@servi.com`, `anjali@quantomtech.com`). `lead-crm/outreach_sent_history.jsonl`: 1 linha `send_blocked_analysis`. Nenhum `to` de resposta.
- O loop não lê Gmail. O 0 é o resultado correto para a fonte que ele consulta, mas não é prova de que não houve resposta humana — a varredura de Gmail abaixo é independente.

## Gmail — scan read-only (janela 14:02Z → 16:02Z)

`gog gmail ls "newer_than:2h" -j --all --max=300` → **55 threads**. Fora de resposta comercial: 17 do ChatGPT (task update automática), 2 do Arbitech (promo de inventário), 1 cada de Bluehost, EA SPORTS FC, BrokerIA, HubSpot, Microsoft, LinkedIn e Todoist (promo/newsletter/notificação), 1 noCRM (prospecção fria de FAQ), 1 Alina/AIOSEO (prospecção fria de SEO) e 1 do tbergamin (`comercial@tbergamin.com.br`, aviso de férias coletivas de Paulo Nazatto, 21/12/2026 a 03/01/2027 — não é resposta comercial e o remetente está fora). Nenhuma é resposta de cliente. **0 respostas comerciais humanas na janela.**

Fios de handoff abertos (verificados por `threads get` na última mensagem, inalterados no essencial):

| thread | de | assunto | última msg (UTC / -03) | leitura | situação |
|---|---|---|---|---|---|
| `1a23c063b4511908` | SYSTEM / Caruaru (`contato@systemsi.com.br`) | RES: SYSTEM e Zion — apoio presencial a servidores e redes | 2026-12-22T11:56:45Z / 08:56 | UNREAD, IMPORTANT — 7 msgs | Kleber respondeu 11:53:54Z; cliente confirmou condições comerciais 11:56:45Z — aguardando próximo passo humano |
| `1a2080e53e507106` | Vanessa Santos (ldsistemas) | RE: NF 134/26 - (Zion) | 2026-12-22T12:19:07Z / 09:19 | UNREAD — 4 msgs | Kleber respondeu 12:17:51Z; cliente respondeu 1 min depois — aguardando resposta |
| `1a29db47114307fe` | Edna Silva — Controle Net (`edna@controle.net`) | Orçamento 116407-1 | 2026-12-22T12:22:57Z / 09:22 | UNREAD — 1 msg | link da proposta; sem resposta — handoff comercial |
| `1a299312ca35c41b` | Timberlake Analytics Brasil (`info@timberlake-analytics.com.br`) | Re: Consulta técnica — manutenção de licenças EViews 14 (Seat) | 2026-12-21T15:20:54Z / 12:20 | UNREAD — 1 msg | consulta técnica; handoff humano/comercial (sem 7 dias completos) |

Fora de escopo: notificações GitHub/TikTok/Canary/yoast/Correios, LinkedIn Job Alerts, mailer-daemon (DSN), atualizações de tarefa da ChatGPT e threads internas de `carlos@ziontechgroup.com` / `all@ziontechgroup.com`.

**Resultado: 0 respostas comerciais novas para follow-up automático na janela.** Os 4 fios acima são handoff humano/comercial; nenhum cumpriu os 7 dias completos de silêncio, então nenhum follow-up automático estaria elegível. Não houve envio automático.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script intacto (235 linhas / 8490 B / sha inalterado); `python3 -m py_compile` OK; 10 casos sintéticos do classificador OK (`replied`/`inbound_reply`/corpo com "reply" → sinal; `no_reply`/`sent`/`already_sent_ceo_reply`/`bounce`/self/lista/curto → descartado). MATCH nos 10 esperados.
- JSON do run re-lido: 0/0/0/0, `selected []`, `errors []`.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; py_compile OK; 10 casos sintéticos do classificador OK; Gmail 2h com 55 threads e 0 resposta comercial; os 4 fios de handoff verificados.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e ausência de detecção explícita de inbound mantêm o no-op por construção. A correção de fundo é uma mudança revisada com `--dry-run`, leitura de Gmail (threads/mensagens) e gate de 7 dias completos — não patch em cron.
- Risco observado: `reply_signals_found=0` não significa "sem oportunidades"; significa "nada na fonte de ledgers". O inverso também é verdade: respostas reais passam batida porque a fonte é Gmail. Os fios Systemsí/Vanessa/Edna/Timberlake mostram o caso concreto.
- Job concorrente: homepage sanity 1601Z (`fd091d4eef`, `f600e80c75`) já commitado/pushado antes deste run; base `f600e80c75` inclui esses commits. Sem amend/force; `git add` por caminho explícito. `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc` (gerado pelo py_compile) e `M outreach-send-log.jsonl` (608 linhas novas de 2026-12-21, job de outreach — pré-existente, fora do escopo) intactos/não commitados; untracked pré-existentes intactos/não commitados.

## Gap check

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12/16; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M automation/scripts/__pycache__/...pyc` gerado pelo py_compile — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `f600e80c7599b4e2e43dc1efddecfd3f97b63346` == `ls-remote` antes de commitar (inclui os commits concorrentes do homepage 1601Z `fd091d4eef`/`f600e80c75`).
- Commits: A = `71780f3a94f12ab5a05650a2e69ad45d5f79a4c9` (relatório), B = `12a22fd22bdad1801fe376903c306238387c5186` (sync do tracker), C = `62e3dd69fd80e9ffacd3444889a1cae513fed054` (verificação final), D = correção de escopo (este commit).
- Push fast-forward `f600e80c75..D` (após D).
- Verificação four-way em `D` (este commit): local == origin == ls-remote == GitHub API = `D` (este commit); `git show HEAD:.cron_last_commit_tracker` termina em `71780f3a94f12ab5a05650a2e69ad45d5f79a4c9` (commit do relatório A); a sincronização do tracker é `12a22fd22bdad1801fe376903c306238387c5186` (B); a verificação final é `62e3dd69fd80e9ffacd3444889a1cae513fed054` (C); nenhum commit estrangeiro no tip (só commits deste run), preservados os commits concorrentes do homepage 1601Z. Sem amend/force; `git add` por caminho explícito. `M automation/scripts/__pycache__/...pyc` (py_compile) e `M outreach-send-log.jsonl` (608 linhas de 2026-12-21, job de outreach — pré-existente) intactos/não commitados; untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em `D` (este commit); o commit que a atualiza é este (D), seguido de novo push + four-way em D.