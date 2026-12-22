# reply_followup_loop.py — 2026-12-22T0202Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T02:02:01.947009+00:00`, `run_id 20261222-020201`.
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

## Gmail — scan read-only (janela 2026-12-21 17:00Z → 2026-12-22 02:02Z / 14:00→23:02 -03)

`gog gmail messages list "in:inbox newer_than:6h" -j --max=200` → **173 mensagens**, sem `nextPageToken`; 17 não são bot/ruído. Classificação das linhas humanas:

| fio / remetente | data (-03) | leitura | estado / ação |
|---|---|---|---|
| CoelhoLog — Bruno Silva <bruno@coelholog.com.br>, `Re: CoelhoLog × Zion \| integração de logística e atendimento técnico em campo` | 19:55 | Kleber respondeu 19:55:56 | **thread ativa, respondida** — Kleber confirmou terça 22/12, 14h–14h30 (Brasília), Meet `https://meet.google.com/jae-dpyw-edn`; último mensagem é SENT. Sem follow-up. |
| SST Informática — Wagner <contato@sstinformatica.com.br>, `Re: SST Informática e Zion \| visitas avulsas de rede em Passo Fundo` | 19:10 | Kleber respondeu 19:17 | **thread ativa, respondida** — Wagner pede desculpa pela demora, vai elaborar o orçamento e pergunta previsão de data; Kleber pediu preço fechado, validade e antecedência. Aguardando cotação do cliente. Sem envio automático. |
| AJA Tech — Jose Luiz da Rocha de Almeida Junior <comercial@ajatech.com.br>, `RES: RFQ Zion \| Locação HPE Aruba por seis meses \| Bahia` | 20:13 | Carlos respondeu 21:54 | **thread ativa, aguardando cliente/handoff** — Jose diz ter só portfólio Cisco e oferece Routerlink/Aventis Rental; Carlos pediu o contato da Aventis Rental. Sem envio automático; handoff para commercial/Carlos. |
| Metalique — Carina Mello <atendimento1@metalique.com.br>, `AVISO – FÉRIAS COLETIVAS \| METALIQUE` | 20:11 | aviso operacional | **sem resposta nova** — férias coletivas 17/12/2026–05/01/2027, retorno 06/01/2027; qualquer follow-up só após 06/01/2027. |
| Fahad Afzal <engineerfahadafzal@gmail.com>, `Network Engineer` | 17:05 | spam/recrutamento | **não é lead rastreado** — CCNA/CCNP, Riad; sem ação. |
| Cheyanne Boyce <cheyanne.boyce@energyandpoweradvisors.com>, `should I drop this` | 18/12 22:42 (fora da janela) | 1 mensagem UNREAD | **aguardando Kleber** — follow-up humano de CRM, não do loop; não enviado automaticamente. |
| Ruído: SAP CloudSupport Alerts (23:00), Google Workspace (22:29–22:18), Samsung (21:21), Honda (18:02), Alex do Homer (19:17), Nous Research (18:24–18:25) | — | marketing/fatura/alertas | sem ação. |

Fora da janela, pendências conhecidas inalteradas: Asmontec (recusa, 15:44) e Symmetry (recusa, 11:44) — sem follow-up; Timberlake (aguardando Kleber). Nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T02:02:01.947009+00:00`, 3/0/0/0, `selected []`, `errors []`, sha256 `30b6f2eee5045a67461a56c8697d2fdd74238955c12ca05d816120f45b33f3c0`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito, com `-f` porque `automation/reports/` está no .gitignore).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 6h com 173 mensagens e fios humanos classificados (CoelhoLog confirmada, SST aguardando cotação, AJA aguardando cliente, Metalique só aviso de férias, Fahad spam, Cheyanne ainda aguardando Kleber).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1–2h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage sanity 0201Z nesta execução)] → [Registrar base atual e `ls-remote` antes de commitar/push; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job; nunca amend/force-push.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; CoelhoLog/SST/AJA/Metalique/Cheyanne não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~225 dirty/untracked]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `36abdf1e77` == `ls-remote` antes de commitar (commit concorrente do job de homepage sanity em `36abdf1e77`, já em `origin`).
- Commits: relatório `608562604e795ab6f2de16346c2a476c0509bb6e` (`chore(report): reply-followup loop 20261222T0202Z — 3 sinais, 0 envios (no-op)`) e sync do tracker `5c62af157634500e4583e51f3b3afb9ddf811392` (`chore(sync): tracker sync for reply-followup 20261222T0202Z`).
- Push fast-forward `36abdf1e778d49feb18003d015b0f01d9026c958..5c62af157634500e4583e51f3b3afb9ddf811392`.
- Verificação four-way em HEAD `5c62af157634500e4583e51f3b3afb9ddf811392`: local == origin == ls-remote == GitHub API = `5c62af157634500e4583e51f3b3afb9ddf811392`; `git show HEAD:.cron_last_commit_tracker` termina em `608562604e795ab6f2de16346c2a476c0509bb6e`; nenhum commit estrangeiro no tip. Sem amend/force; `git add` por caminho explícito (`-f` no relatório por causa do `.gitignore`). `M outreach-send-log.jsonl` e ~225 untracked pré-existentes intactos/não commitados.
- Esta seção de verificação é adicionada em commit próprio, seguido de novo push + four-way.