# Loop de reply-followup — 2026-12-27T14:00Z

## Comando / saída / JSON

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Saída: 0
- JSON (`automation/reports/reply-followup-loop-latest.json`, run_id `20261227-140040`, ts `2026-12-27T14:00:40.823956+00:00`):

```json
{"ts": "2026-12-27T14:00:40.823956+00:00", "run_id": "20261227-140040", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Por que o ledger mostra 0 (e por que isso não é prova)

O script só lê três ledgers e não tem leitura de Gmail:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, sem status de resposta/inbound na janela (última linha 2026-07-12).
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, análise de 2026-07-07.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas: envios manuais `status: sent` (mais recente 2026-12-26T11:14:40Z, SimTax) e linhas antigas/sem status. Nenhuma linha com `replied`, `inbound_reply` ou similar.

Logo, `reply_signals_found=0` é um resultado de rótulo do ledger, não evidência de que não há respostas. A varredura independente abaixo cobre a janela.

## Varredura independente do Gmail (somente leitura)

Comando base: `gog gmail messages list -j --max 400 "<janela>"`, paginado até `nextPageToken` vazio; depois `gog gmail threads get -a kleber@ziontechgroup.com <threadId> -j` para cada fio, ordenado por `internalDate` (não pela ordem da lista nem pelo header `Date`).

| Janela | Mensagens | Fios | Candidatos com último externo |
|---|---|---:|---:|
| `newer_than:24h` (26/12 14:00Z → 27/12 14:00Z) | 336 | 279 | 12 |
| `newer_than:6h` (08:00Z → 14:00Z) | 107 | 91 | 4 |
| `newer_than:24h` anterior (12:02Z) | 333 | 278 | 11 |

Reconciliação por ids de mensagem, não por contagem: entre o scan de 12:02Z e o de 14:00Z entraram 2 mensagens novas — Airbnb "9 hóspedes estão aguardando seu comentário" (13:46:38Z) e resposta automática da Jaguar (13:55:49Z). O fio da AMM caiu da janela de 24h nova porque seu último externo é 12:33:13Z de 26/12, mas ele já estava classificado no scan de 13:00Z e não alterou. O scan de 13:00Z termina em 13:01:09Z; entre 13:01Z e 14:00Z só as duas notificações acima novas.

## Classificação dos candidatos

### Scan de 24h — 12 fios

**Marketing/notificação (7) — sem resposta:**
1. `1a2b2e91a5a8e899` — Samsung, 26/12 15:12:30Z, promo "Comece 2027 cuidando mais de você".
2. `1a2b3df5d3755021` — Samsung, 26/12 19:41:28Z, promo "Papai Noel te deu só mais essa chance".
3. `1a2b2d46ad469a27` — Google Calendar, 26/12 14:49:54Z, lembrete do radar de mercado/competidores.
4. `1a2b2d4a6dc91b7c` — Google Calendar, 26/12 14:50:09Z, lembrete do checkpoint diário de CEO-ops.
5. `1a2b5133e7ba1107` — Instagram, 27/12 01:17:46Z, recap de posts.
6. `1a2b74bf8007383d` — Airbnb, 27/12 11:38:59Z, avaliação de 5 estrelas.
7. `1a2b7c0dc8b212b9` — Airbnb, 27/12 13:46:38Z, lembrete de 9 hóspedes aguardando comentário (host).

**Ação administrativa de Kleber (1) — não é reply comercial:**
8. `1a2b74e09eb86b47` — Hemmersbach Partner Management, 27/12 11:41:11Z, lembrete de revisar/assinar "Zion Comercio E Servicos De Informatica Ltda BC 09.12.2026". Kleber deve abrir/assinar; não há resposta automática.

**Auto-ack (1) — não é reply:**
9. `1a2b5d076639c953` — Conceito Tecnologia, 27/12 04:44:26Z, auto-ack do helpdesk, protocolo Nº 40816, cita o envio anterior de Kleber. Sem pendência comercial/telefônica.

**Fios de Carlos (2) — não são de Kleber responder:**
10. `1a2ae004865ad391` — AMM Solutions, último externo 26/12 12:33:13Z (fora da janela de 24h nova); Kleber só em Cc, fio de Carlos. Reclassificado no scan de 13:00Z, inalterado.
11. `1a2b27876ef2bfe7` — CajamarTec, 26/12 19:01:26Z; Kleber não participa, fio de Carlos. A última mensagem responde ao email de Carlos às 18:49:36Z.

**Resposta automática de férias (1) — sem reply agora:**
12. `1a2b7c94ff76f524` — Jaguar Componentes Industriais, 27/12 13:55:49Z, "Resposta automática": férias coletivas de 21/12/2026 a 03/01/2027, retorno em 04/01/2027. Sem resposta até o retorno.

Total: 12 candidatos no scan novo. Somando o fio AMM já classificado no scan de 13:00Z, 13 fios no backlog. Nenhum exige resposta de Kleber.

## Ações manuais

Nenhuma. Nenhum email foi enviado neste ciclo e nenhuma linha de ledger foi anexada.

## Backlog

- **Hemmersbach Partner Management** (`1a2b74e09eb86b47`, 27/12 11:41:11Z) — lembrete de assinatura do documento "Zion Comercio E Servicos De Informatica Ltda BC 09.12.2026". Única ação de Kleber: revisar/assinar. Sem reply automático.
- **Conceito Tecnologia** (`1a2b5d076639c953`, 27/12 04:44:26Z) — auto-ack, protocolo Nº 40816. Sem reply.
- **AMM Solutions** (`1a2ae004865ad391`, último externo 26/12 12:33:13Z) — fio de Carlos, Kleber CC-only. Sem ação de Kleber.
- **CajamarTec** (`1a2b27876ef2bfe7`, 26/12 19:01:26Z) — fio de Carlos, Kleber não participa. Sem ação de Kleber.
- **Jaguar Componentes Industriais** (`1a2b7c94ff76f524`, 27/12 13:55:49Z) — auto-reply de férias até 03/01/2027, retorno 04/01/2027. Sem reply agora.
- **Airbnb "9 hóspedes..."** (`1a2b7c0dc8b212b9`, 27/12 13:46:38Z) — lembrete de host; revisão opcional pelo próprio Airbnb.
- **Marketing/notificações:** Samsung (2), Google Calendar (2), Instagram, Airbnb avaliação — sem ação.

## Verificação

- JSON do loop parseado, saída 0, contadores 0 e `errors: []`.
- Ledgers inalterados (sha256 / linhas antes = depois):
  - `lead-crm/ceo_outreach_ledger.jsonl` — `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` / 23
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` / 11
  - `lead-crm/outreach_sent_history.jsonl` — `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` / 1
- `grep -c followup_sent` nos três ledgers: 0 / 0 / 0 (por design; envios manuais usam `status: sent`).
- Script: sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` em disco e igual a `git show HEAD:automation/scripts/reply_followup_loop.py`.
- Branch `deliver-homepage-sanity-20261114`; HEAD e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` em `52a5b4c007453e1a61d9a3d5419b4c80884e7ce9` antes do commit.
- Janelas paginadas até `nextPageToken` vazio; cada candidato re-baixado e ordenado por `internalDate`; nenhuma mensagem externa nova em 13:01Z→14:00Z além das duas notificações.
- Arquivos sujos/untracked pré-existentes não tocados; apenas o relatório e os dois trackers entram no stage por caminho explícito.

## Post-mortem

- O que funcionou: a varredura de 24h (336 mensagens / 279 fios) e a de 6h (107 / 91) cobrem a janela; a de 24h traz 12 candidatos, todos não-reply, e a de 6h confirma as 4 notificações recentes. O diff por ids de mensagem separa mudança de janela de mensagem nova.
- O que pode melhorar: o loop continua sem leitura de Gmail, então `reply_signals_found` segue sendo contagem de rótulo; a lógica de janela incremental continua duplicada entre o script e os scans de raspagem. Próximo passo: triage Gmail com watermark e classificação por autor/`References` antes de qualquer envio.
- Gap: nenhum novo — o cego do script está documentado aqui e na skill.

## Entrega

- Relatório em `automation/reply_followup_loop_report_20261227T1400Z.md`, commitado por caminho explícito na branch `deliver-homepage-sanity-20261114`.
- O SHA deste relatório é appended aos dois trackers (`.cron_last_commit_tracker` na raiz e `automation/.cron_last_commit_tracker`), seguido de commit `chore(sync): tracker sync reply-followup ...`.
- Push fast-forward apenas após reler `git ls-remote` imediatamente antes; sem amend/force.
- Four-way check após o push: local == branch == `git ls-remote` == API GitHub.
