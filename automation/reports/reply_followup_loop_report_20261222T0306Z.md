# reply_followup_loop.py — 2026-12-22T0306Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T03:06:18.861340+00:00`, `run_id 20261222-030618`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto | linha |
|---|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow | 5 |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement | 6 |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee | 8 |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** em todos; 0 `body-*.txt`.

Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é caractere de palavra; o status também está mascarado no `sent_map`.
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela 2026-12-21 15:03Z → 2026-12-22 03:06Z / 12:03→00:06 -03)

`gog gmail search "in:inbox after:2026/12/21" --all --max 500 --results-only -j` → **239 threads** desde 21/12; **21** humanas depois de 15:03Z. A maioria é `kleber@ziontechgroup.com` em `SENT` (envios de campanha/fichas). Fios externos relevantes:

| fio / remetente | data (-03) | leitura | estado / ação |
|---|---|---|---|
| City of Abilene — Procurement <procurement@abilenecityhall.com>, `City of Abilene – Internet Services and Managed IT Services RFPs` | 15:03 | 1 mensagem, RFPs de Internet Services e Managed IT Services | **inbound real, fora do loop** — exige avaliação/proposta comercial; não enviado automaticamente. |
| BRA Customer Support via Commercial Department, `Case #128296882: APC BX2200BI-BR | autonomia a 500 W e documentação` | 15:18 | 1 mensagem, caso de suporte | **inbound real, fora do loop** — handoff para atendimento/commercial. |
| Ewalesco — vasconcelos@ewalesco.com.br, `Pontes rolantes e talhas elétricas` (reply ao e-mail de Kleber de 18/12 14:07, CC commercial@) | 16:32 | 1 mensagem externa + citação do e-mail anterior; portfólio anexo | **inbound real, fora do loop** — Kleber/commercial deve responder; é a oportunidade mais recente e qualificada. |
| Fahad Afzal <engineerfahadafzal@gmail.com>, `Network Engineer` | 17:05 | 1 mensagem | spam/recrutamento (CCNA/CCNP, Riad) — sem ação. |
| Alex do Homer <ajuda@homer.com.br>, promoção de cursos | 19:17 | 1 mensagem | marketing — sem ação. |
| Metalique — Carina Mello, `AVISO – FÉRIAS COLETIVAS` | 20:11 | 1 mensagem | aviso operacional — férias 17/12/2026–05/01/2027, retorno 06/01/2027; sem follow-up antes. |
| SST Informática — thread com contato@sstinformatica.com.br (5 msgs) | última Kleber 19:17 | cliente respondeu 19:10; Kleber respondeu 19:17 | **thread ativa, respondida** — sem follow-up. |
| Santana 062-0045 — thread com grupoinlog.com.br (4 msgs) | última Kleber 19:24 | clientes Eluisa/Andrey responderam; Kleber respondeu 19:24 | **thread ativa, respondida** — sem follow-up. |
| RFQ Aruba Bahia — thread com Jose (commercial@) + Carlos (3 msgs) | última Carlos 21:54 | Jose respondiu 21:13; Carlos respondeu 21:54 | **thread ativa, respondida** — sem follow-up. |
| SYSTEM Caruaru — thread com contato via commercial@ + Kleber (4 msgs) | última Kleber 21:57 | cliente respondeu 09:11; Kleber respondeu 21:57 | **thread ativa, respondida** — sem follow-up. |
| CoelhoLog — Bruno (20 msgs) | última Kleber 19:55 | thread ativa; Kleber confirmou terça 22/12, 14h–14h30 + Meet | **respondida** — sem follow-up. |

Fora da janela, pendências conhecidas inalteradas:

- **Cheyanne Boyce** <cheyanne.boyce@energyandpoweradvisors.com>, `should I drop this` — 18/12 22:42, 1 mensagem UNREAD; aguardando decisão/resposta do Kleber (CRM/humano, não o loop).
- **Laura Almeida / CM Comandos** — thread `#390696`, última mensagem externa 18/12 11:32; aguardando Kleber (handoff Kleber/Carlos).
- Nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T03:06:18.861340+00:00`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito, com `-f` porque `automation/reports/` está no .gitignore).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 12h com 239 threads e fios humanos classificados (Abilene, BRA, Ewalesco, Fahad, SST/Santana/RFQ/SYSTEM respondidos; Cheyanne/Laura pendentes).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound. O Ewalesco é o exemplo mais claro: resposta real recente que o loop não vê.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1–2h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage sanity 0302Z nesta execução)] → [Registrar base atual e `ls-remote` antes de commitar/push; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job; nunca amend/force-push.]
- [Resposta inbound real fora dos ledgers] → [Reportar fio + direção do último remetente + handoff humano; não enviar follow-up genérico no lugar da decisão; o loop não lê Gmail.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Ewalesco/Abilene/BRA/Cheyanne/Laura não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `9eccf4080c742b2711f9159279826fd0905a3a03` == `ls-remote` antes de commitar.
- Commits: relatório `313d85b974707d51b23ec48c671882ee37f69bc7` (`chore(report): reply-followup loop 20261222T0306Z — 3 sinais, 0 envios (no-op)`) e sync do tracker `50921746bd57e2ee20608c037a0b5cc8dbc75580` (`chore(sync): tracker sync for reply-followup 20261222T0306Z`).
- Push fast-forward `9eccf4080c742b2711f9159279826fd0905a3a03..50921746bd57e2ee20608c037a0b5cc8dbc75580`.
- Verificação four-way em HEAD `50921746bd57e2ee20608c037a0b5cc8dbc75580`: local == origin == ls-remote == GitHub API = `50921746bd57e2ee20608c037a0b5cc8dbc75580`; `git show HEAD:.cron_last_commit_tracker` termina em `313d85b974707d51b23ec48c671882ee37f69bc7`; nenhum commit estrangeiro no tip (só commits deste run: relatório, sync e esta verificação). Sem amend/force; `git add` por caminho explícito (`-f` no relatório por causa do `.gitignore`). `M outreach-send-log.jsonl` e untracked pré-existentes intactos/não commitados.
- Esta seção de verificação é adicionada em commit próprio, seguido de novo push + four-way.