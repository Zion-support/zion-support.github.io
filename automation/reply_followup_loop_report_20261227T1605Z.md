# Reply-followup loop — 2026-12-27T1605Z

Execução: `20261227-160040` · host Miami2-5.local · UTC 16:00 (-03 13:00)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T16:00:41.004824+00:00", "run_id": "20261227-160040", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório escrito em `automation/reports/reply-followup-loop-latest.json` (mesmo conteúdo, exit 0, gitignored).

## 2. Por que 0 sinais no ledger

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; statuses: `already_sent_ceo_reply` 3, malformado/`None` 3, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `sent_found` 1; último 2026-07-16. Sem `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último 2026-12-26T11:14:40Z), 2 malformados/`None`. Sem resposta inbound.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada.

## 3. Varredura Gmail independente (somente leitura, conta kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 "newer_than:1h"   → 65 mensagens / 61 fios, nextPageToken vazio (completa, sem truncamento)
gog gmail messages list -j --max 400 "newer_than:2h"   → 97 mensagens / 90 fios, nextPageToken vazio (completa)
```

- Janela 2h ≈ 14:02–16:02Z; a parte 14:02–15:03Z estava coberta pelo scan de 24h do ciclo 1503Z (363/304), então a sobreposição não deixa fresta. A 1h é subconjunto da 2h por ids.
- 21 fios com última mensagem externa: 13 automação GitHub, 4 Airbnb, 1 Meta marketing, 1 Luciano (férias), 1 Google Calendar (checkpoint), 1 TikTok. Todos os 21 re-lidos com `threads get -j`, ordenados por `internalDate` → UTC; corpos vazios inspecionados (partes text/plain/HTML e anexos).
- 13 fios com última mensagem externa após 15:03Z: 9 automação GitHub, 2 Airbnb, 1 Luciano, 1 Meta marketing.
- Nenhuma entrada humana nova exige resposta por e-mail.

| Fio | Última mensagem externa | Classificação |
|---|---|---|
| `1a2b83737a0dbb08` | Luciano Stafford (Tecnica Automação), 27/12 15:55:54Z — "Férias Coletivas", mensagem única, sem In-Reply-To/References | Aviso de férias coletivas (21/12–05/01/2027); sem pergunta; backlog, sem reply |
| `1a2b7d76292cd379` | Airbnb express@, 27/12 15:46:08Z — Rafael: "Muito obrigado!" (reserva 30 abr–2 mai 2027, 16 adultos, 5 casais + família) | Reserva ainda pendente de aceite/recusa no app (isPending=true); ação de plataforma, sem e-mail |
| `1a2b80e857adbdcd` | Airbnb automated@, 27/12 15:11:27Z — "NOVA RESERVA CONFIRMADA - Rafael Salvador chega em 30 de abr." | Aviso de plataforma (link isPending=true); ação de plataforma, sem e-mail |

Demais fios após 15:03Z: 9 de automação GitHub (kilo-code-bot/github-actions, incluindo falha de PR 87bcee5), 1 marketing Meta.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 23 linhas).

Backlog acionável (não-e-mail / humano / plataforma):

1. **Airbnb — Rafael** (`1a2b7d76292cd379`, `1a2b80e857adbdcd`, `1a2b7d4a0ce92858`, `1a2b7f01b27b0d50`): aceitar/recusar a reserva pendente HMBNTHHAX2 (30 abr–2 mai 2027, 16 adultos) no app do host; janela de 24h. O convidado confirmou 5 casais com filhos e agradeceu; não há pergunta.
2. **Luciano Stafford / Tecnica Automação** (`1a2b83737a0dbb08`): férias coletivas 21/12–05/01/2027; mensagem única e avulsa. Retomar o tema TI/documentação só depois de 05/01 se ainda aberto.
3. **CI do site** (`1a2b834ce4404ace`): PR 87bcee5 falhou no workflow "Autonomous Custom ESLint Rules" (4 anotações) — operacional, não reply de cliente.
4. Backlog anterior do ciclo 1503Z permanece (Hemmersbach assinatura de contrato, CajamarTec de propriedade do Carlos, Jaguar auto-ack de férias, Conceito auto-ack protocolo 40816, pedido de avaliação Airbnb) — nada novo.

## 5. Verificação

- `automation/reports/reply-followup-loop-latest.json`: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, `grep -c followup_sent` = 0 (exit 1); `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas, sha `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha, sha `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- 97/90 mensagens/fios na janela 2h e 65/61 na 1h, ambas com `nextPageToken` vazio; 13 fios externos com última mensagem após 15:03Z; 0 envios; nenhum body file criado.
- Branch `deliver-homepage-sanity-20261114`; HEAD re-checado antes do push (crons concorrentes commitam a mesma branch).

## 6. Post-mortem

- Funcionou: paginação completa em 2h (sem truncamento de 400), ordenação por `internalDate`, extração de text/plain em mensagens Airbnb com corpo "vazio" no top-level, inspeção de 13/13 fios externos, reconciliação de janela com o scan 1503Z.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids, não por contagem; 0 só conta como "sem replies" com janela coberta e paginação completa` (2026-12-27T1605Z: 65/61 e 97/90, nextPageToken vazio; 13 externos após 15:03Z).
  - `[mensagem de aviso de férias, sem In-Reply-To/References e sem pergunta] → backlog, sem reply; retomar só depois do retorno` (Luciano 15:55:54Z).
  - `[reserva Airbnb pendente com link isPending=true] → ação de plataforma (aceitar/recusar no app), não e-mail; agradecimento do hóspede não abre reply` (Rafael 15:46:08Z).
  - `[fio de automação GitHub com corpo longo/100 mensagens] → classificar como automação, não reply; falha de PR vai para backlog operacional` (`1a292f426c7a493f`, `1a2b834ce4404ace`).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T1605Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do relatório em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T1605Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).