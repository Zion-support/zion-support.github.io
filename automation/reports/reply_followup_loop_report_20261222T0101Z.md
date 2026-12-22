# reply_followup_loop.py — 2026-12-22T0101Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T01:01:39Z`, `run_id 20261222-010139`.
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

## Gmail — scan read-only (janela 2026-12-21 20:01Z → 2026-12-22 01:01Z / 17:01→22:01 -03)

`gog gmail messages list "in:inbox newer_than:2h" -j --max=200` → **74 mensagens**. A maioria é ruído: GitHub/kilo-code-bot/bolt-new/cloudflare (PR e CI), ChatGPT `[Task Update]`, Mail Delivery Subsystem. Só quatro fios humanos têm conteúdo comercial:

| fio / remetente | data (-03) | leitura | ação |
|---|---|---|---|
| Asmontec — Michele Cunha <comercial@asmontec.com.br>, `Re: Asmontec \| ficha de pós-venda para salas limpas` | 15:44:48 | Kleber enviou 15:01:53; o contato respondeu 43 min depois com recusa: "no momento não temos interesse nesse tipo de solução. Desejamos sucesso!" | **recusa** — sem follow-up; encerrar como no |
| Symmetry — Tatiana Gomes <tatiana.gomes@symmetry.com.br>, `ENC: Symmetry × Zion \| Consulta de locação...` | 11:44:36 | Kleber enviou 19/12 11:39:57; Tatiana responde "não será possível participarmos desta vez" | **recusa** — sem follow-up |
| AJA Tech / Jose Luiz da Rocha de Almeida Junior <comercial@ajatech.com.br>, `RES: RFQ Zion \| Locação HPE Aruba por seis meses \| Bahia` | 18:13:47 | Jose diz que só tem portfólio Cisco e oferece Routerlink e Aventis Rental; Carlos respondeu 21:54:27 pedindo o contato da Aventis Rental | **aguardando cliente** — handoff para Carlos/commercial; sem envio automático |
| Timberlake — Timberlake Analytics Brasil <info@timberlake-analytics.com.br>, `Re: Consulta técnica \| manutenção de licenças EViews 14 do tipo Seat` | 12:20:54 | única mensagem do fio, não respondida por Kleber | **aguardando Kleber** — follow-up humano de CRM (não do loop) |
| Metalique — Carina Mello <atendimento1@metalique.com.br>, `AVISO – FÉRIAS COLETIVAS | METALIQUE` | 17/12–05/01/2027, retorno 06/01/2027; novo horário de 16/12: seg–sex 07h36–17h | aviso operacional — qualquer follow-up só após 06/01/2027 |

Bounces no intervalo:

- `vendas@profami.com.br` — domínio `profami.com.br` não existe (NXDOMAIN); falha permanente, endereço morto a limpar.
- `fctec@fctec.com.br` — connection refused (51.222.80.219); atraso temporário, Gmail vai reentregar por 30h.

Fora da janela, pendências conhecidas inalteradas: AJA (agora aguardando o cliente, ver tabela) e Timberlake (aguardando Kleber). Nenhuma chamada 429/404 nesta execução; sem retry por regra.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T01:01:39Z`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito).

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `c3c15c2883` == `ls-remote` antes de commitar (há commit concorrente do job de homepage sanity em `c3c15c2883`).
- Commits: relatório `e2db9943699618b061891c9deb226e38af75db6e` (`chore(report): reply-followup loop 20261222T0101Z — 3 sinais, 0 envios (no-op)`) e sync do tracker `33f6e179e5296d92f858970355edb22289b3aa68` (`chore(sync): tracker sync for reply-followup 20261222T0101Z`).
- Push fast-forward `c3c15c288376c0179aff92c05b68b2d3954afaa8..33f6e179e5296d92f858970355edb22289b3aa68`.
- Verificação four-way em HEAD `33f6e179e5296d92f858970355edb22289b3aa68`: local == origin == ls-remote == GitHub API = `33f6e179e5296d92f858970355edb22289b3aa68`; `git show HEAD:.cron_last_commit_tracker` termina em `e2db9943699618b061891c9deb226e38af75db6e`; nenhum commit estrangeiro no tip. Sem amend/force; `git add` por caminho explícito (relatório + tracker). `M outreach-send-log.jsonl` e ~225 untracked pré-existentes intactos/não commitados.
- Esta seção de verificação é adicionada em commit próprio, seguido de novo push + four-way.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 2h com 74 mensagens e os fios humanos classificados (2 recusas, 1 aguardando cliente, 1 aguardando Kleber, 1 aviso de férias, 2 bounces).
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail 1–2h antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commits concorrentes no mesmo minuto (homepage sanity 0101Z nesta execução)] → [Registrar base atual e `ls-remote` antes de commitar/push; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job; nunca amend/force-push.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; Timberlake (aguardando Kleber) e respostas reais não detectadas pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com ~225 dirty/untracked]
- [GAP: dois bounces sem tratamento (profami domínio inexistente; fctec em retry)]