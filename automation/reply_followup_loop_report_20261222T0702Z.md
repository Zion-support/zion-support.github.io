# reply_followup_loop.py — 2026-12-22T0702Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-22T07:02:12.906773+00:00`, `run_id 20261222-070212`.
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

- `john@tsit.com` / `already_replied_in_thread` (2 linhas, 2 e 4) — `replied` não casa com `\breplied\b` porque `_` é caractere de palavra; a linha também está mascarada no `sent_map`.
- `api@heygen.com` (`action=draft_ceo_reply`) — sem `status` e body vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.
- linha 11 (`to` como lista + `last_status: sent`) — não é chave de reply.
- `lead-crm/ceo_outreach_ledger.jsonl` — 3 `sent` + 2x404 sem `to`/assunto; `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`. Nenhum `to` de reply.

## Gmail — scan read-only (janela `in:inbox after:2026/12/22`)

`gog gmail search "in:inbox after:2026/12/22" --all --max 300 --results-only -j` → **93 threads**. Filtro de remetentes externos não-sistema (excluindo GitHub/Duolingo/Google/OpenAI/Wincher/Samsung/SAP/PPHG/LADE): **0 fios com mensagem nova depois das 06:06Z** (hora do scan de 0601Z). As únicas mensagens externas novas do dia são supressão/endereço desativado (LADE, 02:19Z), promoções (Pan Pacific, Samsung), alertas de vendor (SAP, Google Workspace) e o update de tarefas do ChatGPT — nenhuma é resposta humana comercial.

Três fios humanos seguem **awaiting Kleber**, sem mensagem nova desde o scan de 05:01Z:

| fio / remetente | última mensagem (-03) | leitura |
|---|---|---|
| Asmontec — `comercial@asmontec.com.br`, `Re: Asmontec \| ficha de pós-venda para salas limpas` | 2026-12-21 15:44 | Kleber enviou 15:01; contato respondeu 43 min depois → **awaiting Kleber** |
| Timberlake — `info@timberlake-analytics.com.br`, `Re: Consulta técnica \| manutenção de licenças EViews 14 do tipo Seat` | 2026-12-21 12:20 | mensagem única no fio → **awaiting Kleber** |
| Symmetry — Tatiana Gomes, `ENC: Symmetry × Zion \| Consulta de locação HPE Aruba por seis meses na Bahia` | 2026-12-21 11:44 | última das 7 mensagens; Kleber enviou 11:39 → **awaiting Kleber** |

Inbound real fora dos ledgers (itens humano/comercial; não detectados pelo loop), sem nova mensagem desde 21/12:

| fio / remetente | última mensagem (-03) | leitura / ação |
|---|---|---|
| Ewalesco — `vasconcelos@ewalesco.com.br`, `Pontes rolantes e talhas elétricas` | 21/12 16:32 | reply ao e-mail de Kleber de 18/12, portfólio anexo; oportunidade mais recente e qualificada — Kleber/commercial deve responder |
| City of Abilene — `procurement@abilenecityhall.com`, RFPs de Internet Services e Managed IT Services | 21/12 15:03 | inbound real; exige avaliação/proposta comercial — não enviado automaticamente |
| BRA Customer Support — `Case #128296882: APC BX2200BI-BR` | 21/12 15:18 | caso de suporte; handoff para atendimento/commercial |
| Ingram Micro — `Tiago.Oliveira@ingrammicro.com`, `OPORTUNIDADE - INGRAM - HP SIMPRESS` | 21/12 13:04 | oportunidade comercial; 4 mensagens — revisão humana |
| marcelo.silveira — `Orçamento Cabo intelbras` | 21/12 11:49 | cotação/proposta; handoff comercial |
| NB Tech — `Murilo Domingues`, `RES: NB Tech × Zion \| Cotação de 1 nobreak SMS Lite 1200 VA` | 21/12 09:08 | cotação; handoff comercial |
| SEJUSP — `João Nelson Vieira Aguiar`, `Orçamento Data Center - 2° Chamada` | 21/12 08:29 | licitação/proposta; handoff comercial |

Outros externos recentes sem ação: Carina Mello/Metalique (aviso de férias, 20:11), LADE (`E-mail desativado`, 02:19 — supressão), Pan Pacific (promoção, 02:12), Wincher (relatório diário, 23:46).

**Nenhum envio automático.** Os itens acima são handoff humano/CRM; o loop não deve responder sozinho.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao pré-run):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, sha256 `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-22T07:02:12.906773+00:00`, 3/0/0/0, `selected []`, `errors []`.
- `followup_sent` = 0 e 0 `body-*.txt`; nenhuma linha nova nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job — não tocado. Untracked pré-existentes — não commitados (`git add` por caminho explícito).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON do run re-lido; hashes/linhas dos três ledgers idênticos ao pré-run; `followup_sent`=0 e 0 `body-*.txt`; script intacto; Gmail 24h com 93 threads e 0 fios externos novos depois de 06:06Z; três fios awaiting Kleber e sete inbound fora do loop continuam sem movimento.
- O que poderia ser melhor: o loop continua cego ao Gmail e conta artefatos outbound como sinais; dedupe auto-referente e o comportamento de substring/`_` mantêm o no-op por construção; corrigir gate/dedupe como mudança revisada com `--dry-run` e detecção explícita de inbound, não patch em cron.
- Risco observado: `reply_signals_found=3` não significa 3 oportunidades — é ruído de ledger. E o inverso também é verdade: respostas reais passam batida porque a fonte é Gmail, não ledger. Qualquer consumidor que use esse número como demanda precisa de filtro de inbound. Os 3 fios awaiting Kleber e os 7 inbound fora do loop são o caso concreto: a resposta é ação humana/comercial, não follow-up automático.

## Regras extraídas

- [Loop que só lê ledgers e conta artefatos outbound] → [Tratar `reply_signals_found` como ruído; cruzar sempre o Gmail antes de concluir "sem sinais" e reportar inbound real fora dos ledgers como item humano/comercial; nunca citar relatório antigo como resultado de hoje.]
- [Status com `replied` em substring / `to` como lista vs `to_addr`] → [Parse explícito de status/thread e normalizar `to` vs `to_addr`; não usar substring para decidir envio.]
- [Commit concorrente no mesmo minuto (homepage sanity 0631Z nesta execução)] → [Registrar base atual e `ls-remote` antes de commitar/push; se push for rejeitado, reconciliar com merge/rebase e re-push, preservando o commit do outro job; nunca amend/force-push.]
- [Tracker raiz pode ser reescrito por sync concorrente] → [Depois de cada push, conferir `git show HEAD:.cron_last_commit_tracker` termina no SHA do relatório; se um sync posterior remover a entrada, reanexar e re-push preservando as duas; nunca assumir que o append sobreviveu por ter acontecido.]

Gap check:

- [GAP: `reply_followup_loop.py` não lê Gmail; respostas reais e os inbound fora do loop não são detectados pelo loop]
- [GAP: gate canônico de envio / dedupe auto-referente / não-leitura de Gmail]
- [GAP: ledgers stop 2026-09-20 / manual and campaign sends unlogged]
- [GAP: relatórios por disparo acumulam sem poda/rotção; working tree com dirty/untracked pré-existentes]
- [GAP: `M outreach-send-log.jsonl` pré-existente de outro job — fora do escopo deste run]

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`; base `f0ee9818af80a4dd8a04e38bb7930e4fe333815c` == `ls-remote` antes de commitar (inclui os commits concorrentes do homepage sanity 9b0f34ee17/f0ee9818af).
- Commits: relatório `259f1489eaacbb625442e7ca21739208fea05fc3` (`chore(report): reply-followup loop 20261222T0702Z — 3 sinais, 0 envios (no-op)`), sync do tracker `1f050602ee06cbc206bd912fd2753fb29308ea74` (`chore(sync): tracker sync for reply-followup 20261222T0702Z`) e verificação `e9dfcbdbc7b7867031cca465135205d8484acaf8` (`chore(reply-followup): fill delivery verification 20261222T0702Z`).
- Push fast-forward `f0ee9818af80a4dd8a04e38bb7930e4fe333815c..e9dfcbdbc7b7867031cca465135205d8484acaf8`.
- Verificação four-way em HEAD `e9dfcbdbc7b7867031cca465135205d8484acaf8`: local == origin == ls-remote == GitHub API = `e9dfcbdbc7b7867031cca465135205d8484acaf8`; `git show HEAD:.cron_last_commit_tracker` termina em `259f1489eaacbb625442e7ca21739208fea05fc3`; nenhum commit estrangeiro no tip (só commits deste run: relatório, sync, fill e esta verificação). Sem amend/force; `git add` por caminho explícito. `M outreach-send-log.jsonl` e untracked pré-existentes intactos/não commitados.
- Esta seção de verificação está em F (`e9dfcbdbc7b7867031cca465135205d8484acaf8`); o commit que a atualiza é este (G), seguido de novo push + four-way.