# Reply-followup loop — 2026-12-27T2000Z

Execução: `20261227-200131` · host Miami2-5.local · UTC 20:01 (-03 17:01)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T20:01:31.155577+00:00", "run_id": "20261227-200131", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório escrito em `automation/reports/reply-followup-loop-latest.json` (mesmo conteúdo, exit 0; 233 bytes; sha256 `23e9eadcd36bb07fb94b72b8f48c82396a700c2380b384112b2ad40ec70c880b`; gitignored).

## 2. Por que 0 sinais no ledger

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; últimos status `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, malformados/`None` 3; última atualização `2026-07-16T00:48:23Z`. Sem `replied`/`inbound_reply`. As linhas `already_sent_ceo_reply` são marcadores de envio anterior/duplicado, não respostas inbound.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15T14:48:34Z).
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último 2026-12-26T11:14:40Z), 2 malformados/`None`. Sem resposta inbound.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada.

## 3. Varredura Gmail independente (somente leitura, conta kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 "newer_than:24h"  → 546 mensagens / 258 fios com mensagem não-SENT / 2 páginas, nextPageToken vazio (completa)
gog gmail threads get -j por fio → 258 lidos, 0 erros, 0 warnings
```

- Janela: 2026-12-26T20:01Z → 2026-12-27T20:01Z.
- Triagem por última mensagem ordenada por `internalDate` → UTC: 139 candidatos (última mensagem externa), 118 fios só-Zion (inclui 2 rascunhos DRAFT do Kleber) e 1 fechado por outbound do Zion (Telnorte: externo `2026-12-27T11:17:07Z`, Carlos `11:19:14Z`).
- Categorias dos 139 candidatos: GitHub/CI 109; Airbnb 11; Google/noreply/bounces 6; auto-respostas de férias 4; marketing 2; OpenAI 1; ack do cliente CajamarTec 1; Instagram 1; Wincher 1; helpdesk Conceito 1; lembrete Hemmersbach 1; TikTok 1. Total 139.
- Reconciliação com o scan 12:02Z (`333 mensagens / 278 fios / 11 candidatos`): 5 dos 11 continuam como candidatos (Hemmersbach, CajamarTec, Instagram, Conceito, Airbnb Natalia); 6 não têm nenhuma mensagem não-SENT na janela (fora da janela de 24h). 0 replies humanos ações.
- Leitura dos 6 não-automáticos: **CajamarTec** `1a2b27876ef2bfe7` — ack do cliente ("Obrigado pelo retorno. Fico à disposição") em `19:38:58Z`, depois do envio do Kleber `18:34:51Z`; fio fechado. **Jaguarci** `1a2b7c94ff76f524` — auto-ack de férias 21/12–03/01/2027. **Tecnica Automação** `1a2b83737a0dbb08` — férias coletivas 21/12–05/01/2027. **Dosiflow** `1a2b8a8de3415ef4` — férias 18/12–03/01/2027, retorno 04/01. **Mecat** `1a2b8ce854162775` — férias 19/12–04/01/2027, retorno 05/01. **Instagram** `1a2b5133e7ba1107` — recado de atividade, não reply. Nenhuma é pergunta com pendência comercial/telefônica que exija reply de Kleber.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 11/1/23 linhas, SHAs inalterados). Nenhum body file criado.

Backlog acionável (não-e-mail / humano / plataforma / interno):

1. **CajamarTec `1a2b27876ef2bfe7`** — 10 mensagens; Kleber respondeu `2026-12-27T18:34:51Z`; cliente ack `19:38:58Z`; fio fechado. Sem ação.
2. **Telnorte `1a2b5b4ae49055fe`** — externo `11:17:07Z`, Carlos respondeu `11:19:14Z`; fio fechado por outbound do Carlos. Sem reply de Kleber.
3. **Conceito Tecnologia `1a2b5d076639c953`** — auto-ack de helpdesk, 1 mensagem, protocolo 40816; backlog/monitor, sem reply.
4. **Dosiflow / Tecnica Automação / Mecat / Jaguarci** — avisos de férias/auto-respostas; backlog até o retorno (04–05/01/2027).
5. **Hemmersbach `1a2b74e09eb86b47`** — lembrete automatizado de assinatura de acordo datado 09.12/2026; verificar no Partner Management Central; não é reply.
6. **Airbnb (11 fios)** — reservas/avaliações/logística; aceite/recusa e entrada no app (ex.: HMBNTHHAX2), sem e-mail.
7. **AMM `1a2ae004865ad391`** — última externa Armando `2026-12-26T12:33:13Z`, fora da janela atual; destinatária somente Carlos; backlog interno/comercial do Carlos, não reply de Kleber.
8. **Fios do Carlos** — outbound/interno; Kleber não é destinatário ou só em Cc; sem reply.
9. **Rascunhos do Kleber** — 2 DRAFT (`1a2b870148535e64`, `1a2b87014a6f6b08`, `2026-12-27T16:58:02Z`); não enviados; internos.
10. **GitHub/CI (109), bounces (4), calendar (2), Samsung/marketing (2), OpenAI (1), TikTok/Wincher/Instagram (3)** — operacional/higiene de lista, sem reply.

## 5. Verificação

- Loop: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `grep -c followup_sent` = 0 (exit 1) nos dois ledgers de reply.
- Gmail: 24h 546/258/2 páginas `nextPageToken` vazio; 258 fios lidos, 0 erros; reconciliação 11 → 5 presentes + 6 fora da janela; 0 envios; nenhum body file.
- Branch `deliver-homepage-sanity-20261114`; HEAD antes do commit `32f159a2aa` (remote branch igual na checagem inicial; crons concorrentes commitam a mesma branch — re-checar antes do push).

## 6. Post-mortem

- Funcionou: loop exit 0 com 0 envios; paginação completa em 24h (2 páginas, token vazio); leitura dos 258 fios sem erro; classificação por remetente/assunto/corpo; reconciliação com o scan anterior por ids/fios; 0 envio sem resposta clara.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids/fios, não por contagem; 0 só conta com janela coberta e paginação completa` (2026-12-27T2000Z: 546/258, 2 páginas, token vazio).
  - `[scan 24h anterior] → reconciliar por ids/fios, não contagem; diferença por janela é esperada` (12:02Z: 333/278/11 → 5 presentes, 6 fora da janela).
  - `[auto-ack, OOO, bounce ou lembrete automatizado] → backlog/higiene, nunca reply` (Conceito 40816, Dosiflow, Tecnica, Mecat, Jaguarci, Hemmersbach, 4 bounces).
  - `[fio do Carlos com Kleber apenas em Cc/Bcc e destinatário externo] → não é reply de Kleber; backlog interno` (AMM e fios de descoberta do Carlos).
  - `[última mensagem de agradecimento e sem pergunta] → fechar sem reply` (CajamarTec ack `19:38:58Z`).
  - `[outbound do Zion depois do externo] → fechar o fio, mesmo que a mensagem externa esteja na janela` (Telnorte: Carlos `11:19:14Z` após `11:17:07Z`).
  - `[rascunho DRAFT] → interno, não reply nem lead` (2 rascunhos do Kleber `16:58:02Z`).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T2000Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do relatório em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T2000Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).