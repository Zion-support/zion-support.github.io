# Reply-followup loop — 2026-12-27T1705Z

Execução: `20261227-170107` · host Miami2-5.local · UTC 17:01 (-03 14:01)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T17:01:07.170998+00:00", "run_id": "20261227-170107", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório escrito em `automation/reports/reply-followup-loop-latest.json` (mesmo conteúdo, exit 0, gitignored).

## 2. Por que 0 sinais no ledger

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; statuses: `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, malformado/`None` 3; última atualização `2026-07-16T00:48:23Z`. Sem `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15T14:48:34Z).
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último 2026-12-26T11:14:40Z), 2 malformados/`None`. Sem resposta inbound.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada.

## 3. Varredura Gmail independente (somente leitura, conta kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 "newer_than:2h"   → 108 mensagens / 102 fios, nextPageToken vazio (completa, sem truncamento)
gog gmail messages list -j --max 400 "newer_than:1h"   → 44 mensagens / 42 fios, nextPageToken vazio (completa)
```

- Janela 2h ≈ 15:01–17:01Z; janela 1h ≈ 16:01–17:01Z. A 1h é subconjunto estrito da 2h por ids (symmetric difference 64 = 108 − 44). A última marca d'água do ciclo 1605Z foi 16:02Z, então a sobreposição 15:01–16:02Z não deixa fresta.
- 42 fios candidatos (≥1 mensagem não-SENT); os 42/42 foram lidos com `threads get -j`, ordenados por `internalDate` → UTC. 0 erros, 0 warnings. Fios com header `Date` ausente (Airbnb/bounce/Samsung) foram ordenados por `internalDate`; nenhum thread ficou sem data.
- 25 fios com última mensagem externa não-SENT: GitHub 17, Airbnb 4, Luciano 1, Meta 1, bounce 1, Samsung 1. Os outros 17 fios são internos: 15 do Carlos (outbound para prospectos, cc `commercial@`/`sdm@`) + 2 rascunhos do Kleber (`DRAFT`, não enviados).

| Fio | Última mensagem externa | Classificação |
|---|---|---|
| `1a2b869d270158bb` … `1a2b807ea5e1417f` (17 fios GitHub) | 15:04:15Z–16:51:12Z | automação GitHub (reviews/kilo-code-bot/github-actions); 2 falhas de PR operacionais, sem reply |
| `1a2b8583b5be1541`, `1a2a90b77a475113`, `1a2b7d76292cd379`, `1a2b80e857adbdcd` (4 Airbnb) | 15:11:27Z–16:31:59Z | avisos/plataforma e conversas de reserva; ação no app, sem reply |
| `1a2b83737a0dbb08` | 15:55:54Z | Luciano — férias coletivas 21/12–05/01/2027; mensagem única, sem pergunta; backlog |
| `1a2b839cce7b9097` | 15:58:44Z | Meta — promoção; sem ação |
| `1a2b849a6d69d4ea` | 16:16:08Z | bounce duro 550 para contato@metalbend.com.br; higiene de lista |
| `1a2b84d982b8712f` | 16:20:22Z | Samsung — promoção; sem ação |

Demais fios internos: 15 do Carlos (Maggioni, Transportadora Eduardo, Actual Informática, Sommax, Multflex, Grafmarques, Incomel, MGSYS, Bokos, Poli-Gyn, Cartonagem Anapolina, Prol, MGR, Moura Ramos, PrintJet Digital) e 2 rascunhos do Kleber (`1a2b870148535e64`, `1a2b87014a6f6b08`, 16:58:02Z). Nenhum é reply externo de um prospect.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 23 linhas).

Backlog acionável (não-e-mail / humano / plataforma):

1. **Airbnb — BIANCO, mansão 29 dez–5 jan** (`1a2a90b77a475113`, última 16:18:51Z): hóspede pediu 24/12 antecipar a entrada às 16:00; concordou 25/12; última mensagem "Tranquilo. Obrigado" 27/12. Sem pergunta pendente; verificar reserva/entrada no app. Sem e-mail.
2. **Airbnb — Rafael, 30 abr–2 mai** (`1a2b7d76292cd379`, 15:46:08Z): agradecimento; reserva pendente de aceite/recusa no app (HMBNTHHAX2), janela de 24h. Ação de plataforma, sem e-mail.
3. **Airbnb automatizado** (`1a2b80e857adbdcd` 15:11:27Z; `1a2b8583b5be1541` 16:31:59Z): avisos de plataforma (reserva confirmada; pedido de avaliação). Sem ação.
4. **Luciano Stafford / Tecnica Automação** (`1a2b83737a0dbb08`, 15:55:54Z): férias coletivas 21/12–05/01/2027; mensagem única, sem `In-Reply-To`/`References` e sem pergunta. Backlog; retomar só depois de 05/01 se ainda aberto.
5. **Bounce — Metal Bend** (`1a2b849a6d69d4ea`, 16:16:08Z): envio do Kleber 16:16:04Z para contato@metalbend.com.br retornou 550 No Such User Here 4s depois. Bounce duro; suprimir endereço, sem retry/reply; higiene de lista.
6. **CI do site** (17 fios GitHub): 2 falhas de PR — "Autonomous Custom ESLint Rules" 15:52:57Z (`1a2b834ce4404ace`) e 16:35:20Z (`1a2b85ba2325a290`); backlog operacional. 15 comentários de review (kilo-code-bot/github-actions, incl. fio de 100 mensagens `1a292f426c7a493f`) são automação, sem reply.
7. **Descobertas do Carlos** (15 fios, 15:12:27Z–16:55:20Z): Carlos envia prospectos (Maggioni, Transportadora Eduardo, Actual Informática, Sommax, Multflex, Grafmarques, Incomel, MGSYS, Bokos, Poli-Gyn, Cartonagem Anapolina, Prol, MGR, Moura Ramos, PrintJet Digital) com cc `commercial@`/`sdm@`; fio owned by Carlos e Kleber não é destinatário — não é reply de Kleber; pipeline interno.
8. **Rascunhos do Kleber** (`1a2b870148535e64`, `1a2b87014a6f6b08`, 16:58:02Z): `DRAFT` não enviados, internos (etiqueta adesiva); não são replies nem leads.
9. **Marketing** (Samsung `1a2b84d982b8712f` 16:20:22Z; Meta `1a2b839cce7b9097` 15:58:44Z): promotões; sem ação.

## 5. Verificação

- Loop: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `grep -c followup_sent` = 0 (exit 1).
- 108/102 e 44/42 mensagens/fios, ambas com `nextPageToken` vazio; 1h subconjunto da 2h; 42/42 fios candidatos lidos, 0 erros/warnings; 25 fios externos classificados; 0 envios; nenhum body file criado.
- Branch `deliver-homepage-sanity-20261114`; HEAD `38bd059e59` == origin == ls-remote antes do commit (crons concorrentes commitam a mesma branch).

## 6. Post-mortem

- Funcionou: paginação completa em 2h/1h, leitura dos 42/42 fios, ordenação por `internalDate` em UTC, fallback para `Date` ausente, classificação por remetente/assunto/corpo, 0 envio sem resposta clara.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids, não por contagem; 0 só conta com janela coberta e paginação completa` (2026-12-27T1705Z: 108/102 e 44/42, nextPageToken vazio; 1h subconjunto da 2h).
  - `[bounce 550 No Such User Here em envio próprio] → higiene de lista/suprimir endereço, nunca reply; registrar no backlog` (Metal Bend 16:16:08Z).
  - `[thread de reserva com última mensagem de agradecimento e sem pergunta] → fechar sem reply; ação de plataforma (aceitar/recusar/verificar) se pendente` (Airbnb BIANCO/Rafael).
  - `[fio do Carlos com Kleber apenas em Cc/Bcc e destinatário externo] → não é reply de Kleber; backlog interno` (15 fios de descoberta).
  - `[header Date ausente] → usar internalDate em UTC para ordenar; não declarar thread sem data` (Airbnb/bounce/Samsung).
  - `[rascunho DRAFT não enviado] → não é reply nem lead; não contar em sinais` (2 rascunhos do Kleber 16:58:02Z).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T1705Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do relatório em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T1705Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).