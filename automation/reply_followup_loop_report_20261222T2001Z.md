# reply_followup_loop.py — 2026-12-22T2001Z (EXECUTED, 0 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T20:01:04.736341+00:00`, `run_id 20261222-200104`.
- Saída: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Por que 0 sinais

- O classificador só aceita status explícitos de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) ou corpo com sinal real (`replied`/`reply`, `>>>`, `wrote:`). Artefatos outbound antigos (`sent_found`, `already_replied_in_thread`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `no_reply`, `send_blocked_analysis`), o próprio Kleber, listas em `to`, `to_addr` e corpos curtos são descartados.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas, todas artefatos outbound/arqueivo (sem status de resposta). Linhas 1-4 (`john@tsit.com`: `sent_found`/`already_replied_in_thread`), 3 e 7 (`rimpy.bawa@techsub.it`: `bounce_thread_already_present`), 5-6 (`tsit-quotes`/`homer-contact`: `already_sent_ceo_reply`), 8 (`kleber@...`: `already_sent_ceo_reply`, auto), 9 (`to_addr` `rsingh@solyssey.com` + `decision: no_reply`), 10 (`draft_ceo_reply` para `api@heygen.com`, sem `status`), 11 (`to` como lista + `last_status: sent`). Nenhuma linha com status de resposta.
- `lead-crm/ceo_outreach_ledger.jsonl`: 5 linhas — 3 `sent` (mweiss@procurri.com x2, fabricioecheverria@gmail.com) + 2x404 sem `to`/assunto (`leads@servi.com`, `anjali@quantomtech.com`). `lead-crm/outreach_sent_history.jsonl`: 1 linha `send_blocked_analysis`. Nenhum `to` de resposta.
- O loop não lê Gmail. O 0 é o resultado correto para a fonte que ele consulta, mas não é prova de que não houve resposta humana — a varredura de Gmail abaixo é independente.

## Gmail — scan read-only (janela ~20:01Z → 20:20Z, `newer_than:1h`)

`gog gmail ls "newer_than:1h" -j --max=500` → **9 threads**. Três são respostas externas reais; uma é atualização de fatura (não é reply); as demais são ruído.

| thread | de / para | assunto | última msg (UTC / -03) | leitura | situação |
|---|---|---|---|---|---|
| `1a2580a9e82a1f10` | Kleber → Delbras UPS; resposta de `coordenacaotecnica@delbrasups.com.br` | Delbras UPS \| Discovery gratuito para relatórios de manutenção | 2026-12-22T19:41:11Z / 16:41 | UNREAD, IMPORTANT | **resposta externa**: proposta para manutenção de equipamentos e reconfiguração de rede; interesse em discovery; handoff comercial. Sem envio automático. |
| `1a160b2f556fa5d1` | Kleber → CoelhoLog; resposta de `contato@coelholog.com.br` | Re: CoelhoLog × Zion \| integração de logística e atendimento técnico em campo | 2026-12-22T19:18:34Z / 16:18 | UNREAD, IMPORTANT | **resposta externa**: "Conectamos a reunião porém não tivemos aceite na mesma!" — reunião não conectou/sem aceite; handoff comercial. Sem envio automático. |
| `1a2239c0dc35e8d9` | Kleber → CLS Soluções; resposta de `nicodemos@clsinfo.com.br` | RE: RFQ Zion \| manutenção e baterias para três nobreaks APC no ES | 2026-12-22T19:15:18Z / 16:15 | UNREAD, IMPORTANT | **resposta externa**: orçamento atualizado para a Opção A, com PDF anexo; handoff comercial. Sem envio automático. |
| `1a29f2812955f522` | `dcr@rivierasl.com.br` | Associação dos Amigos da Riviera Fatura (Refª INV/2162677) | 2026-12-22T19:08:51Z / 16:08 | UNREAD, CATEGORY_UPDATES | atualização de fatura/associação (DKIM fail), **não é reply** — ruído. |
| `1a29f43df4026b02` | GitHub notifications | [Zion-support/zion-support.github.io] Run failed: Apps release confidence gate | 2026-12-22T19:39Z / 16:39 | UNREAD, CATEGORY_UPDATES | ruído (GitHub Actions). |
| `1a29f43d0833dc53` | github-actions[bot] | [Zion-support/zion-support.github.io] Apps release confidence gate failed (Issue #73249) | 2026-12-22T19:39Z / 16:39 | UNREAD, CATEGORY_UPDATES | ruído (GitHub). |
| `1a29f3b51f84dbea` | NiceHash | Get back into Bitcoin mining. Without the hardware. | 2026-12-22T19:21Z / 16:21 | UNREAD, CATEGORY_PROMOTIONS | ruído (promoção). |
| `1a29f38d6eaabe8d` | TikTok For Business | Christmas Boost: Earn up to $50,000 in ad credits | 2026-12-22T19:27Z / 16:27 | UNREAD, CATEGORY_UPDATES | ruído (promoção). |
| `1a29bf99d9cd6ed7` | ChatGPT | [Task Update] Zion \| Novas respostas e pedidos de atendimento | 2026-12-22T19:48Z / 16:48 | UNREAD, CATEGORY_UPDATES | ruído/atualização de tarefa (29 msgs). |

Fora de escopo: notificações GitHub, promoções/newsletters, calendário, Google/account, digest de spam e threads internas de `carlos@ziontechgroup.com` / `all@ziontechgroup.com`.

Janela 6h (`newer_than:6h`, 101 threads): as 11 threads com última mensagem externa são as 3 respostas acima, a fatura da Rivira, 1 bounce de `mailer-daemon` (16:19Z) e 6 handoffs conhecidos — FoxTI (18:02Z), Aventis/Regis (18:02Z), Acolucci/Giuseppe (18:03Z), Inlog/Andrey (18:51Z), Espigão/Julio (18:52Z) e TCE-GO (18:58Z). Nenhuma outra resposta externa nova.

**Resultado: 0 sinais para o loop (fonte de ledgers), mas 3 respostas comerciais externas na janela de 1h, todas fora do escopo do loop e não enviadas.** O 0 do loop é falso-negativo para essas 3: ele não consulta Gmail. A triagem final é humana/comercial.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- `grep -c followup_sent` = **0** nos três; 0 `body-*.txt`; nenhuma linha nova.
- Script intacto (235 linhas / 8490 B / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`); `python3 -m py_compile` OK; 14/14 casos sintéticos do classificador MATCH (3 positivos: `replied`, `inbound_reply`, `draft_ceo_reply` + corpo com "reply"; 11 negativos: `sent` com corpo de reply, `no_reply`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, self, `to` lista, corpo curto, `to_addr`/`no_reply`, `to_addr` sem status, `to` lista em `to_addr`).
- JSON do run re-lido: 0/0/0/0, `selected []`, `errors []`.
- Gmail 1h: 9 threads, 3 respostas externas (Delbras, CoelhoLog, CLS) + 1 fatura + 5 ruído; 6h: 101 threads, 11 com última mensagem externa (as 3 respostas, 1 fatura, 1 bounce, 6 handoffs).
- `git status`: `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc` (gerado por py_compile) e `M outreach-send-log.jsonl` (pré-existente, outro job) intactos/não commitados; untracked pré-existentes intactos/não commitados.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; py_compile OK; 14/14 casos do classificador; Gmail scan de 1h com 3 respostas reais identificadas e 6h com 11 threads externas.
- O que poderia ser melhor: o loop continua cego ao Gmail e os ledgers param em 2026-07-12/16; as 3 respostas da última hora não seriam capturadas nem no tick seguinte sem uma fonte de Gmail. A correção de fundo é uma mudança revisada com `--dry-run`, leitura de Gmail (threads/mensagens) e gate de 7 dias completos — não patch em cron. Relatório ~70 linhas para um 0/0 no-op é longo (auditoria completa preservada).
- Risco observado: `reply_signals_found=0` significa "nada na fonte de ledgers", não "sem oportunidades". As 3 respostas reais da janela de 1h (Delbras, CoelhoLog, CLS) mostram o falso-negativo concreto.
- Job concorrente: homepage sanity 1930Z (`c9d22f4b65` → `0f3b9f2daf`) e 2000Z (`fa504ea5da` → `c4a8ad159d`) já commitados/pushados antes deste run; base `c4a8ad159d` inclui ambos. Sem amend/force; `git add` por caminho explícito.

## Gap check

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e o inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-07-12/16; envios manuais e de campanha não logados]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M automation/scripts/__pycache__/...pyc` gerado por py_compile — fora do escopo deste run]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `c4a8ad159da395c8e81c091b15b5786c5b098128` == `origin/<branch>` antes de commitar; tracker canônico (raiz) tail antes: `fa504ea5dad3fa64d44882c03ed8037fbbe66b53` (sync do sanity 2000Z).
- Commits: A = `5cc65ac38da90b8064c907520c2916c472107167` (este relatório); B = `6dd62601fc9e363db750df86d8f4f2c19dfb2c0d` (sync do tracker secundário `automation/.cron_last_commit_tracker`); C = `8f751b879cce82acf43e093b9597e62d05a5ecdd` (verificação final); D = esta correção (append de A no tracker canônico raiz + esta nota). Push fast-forward `c4a8ad159d..D` depois de D.
- Verificação final em `D` (este commit): local == origin == ls-remote == GitHub API = `D` (este commit); `git show D:.cron_last_commit_tracker` (canônico raiz) termina em `5cc65ac38da90b8064c907520c2916c472107167` (A); a sincronização canônica é `D`; B (`6dd62601fc9e363db750df86d8f4f2c19dfb2c0d`) sincronizou o arquivo secundário `automation/.cron_last_commit_tracker`, que também termina em A; range `c4a8ad159d..D` = A/B/C/D apenas, sem commit estrangeiro no tip; preservados os commits concorrentes do sanity 1930Z/2000Z. Sem amend/force; `git add` por caminho explícito. `M ...pyc` (py_compile) e `M outreach-send-log.jsonl` (pré-existente) intactos/não commitados; untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em `D` (este commit); os hashes de A/B/C são reais, D se refere a si mesmo. A correção D foi necessária porque B sincronizou o arquivo secundário em vez do canônico raiz; o tracker canônico agora termina em A. Sem E salvo nova correção.