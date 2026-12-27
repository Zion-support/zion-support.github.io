# Reply-followup loop — 2026-12-27T1901Z

Execução: `20261227-190104` · host Miami2-5.local · UTC 19:01 (-03 16:01)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T19:01:04.968127+00:00", "run_id": "20261227-190104", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório escrito em `automation/reports/reply-followup-loop-latest.json` (mesmo conteúdo, exit 0, gitignored).

## 2. Por que 0 sinais no ledger

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; statuses: `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, malformado/`None` 3; última atualização `2026-07-16T00:48:23Z`. Sem `replied`/`inbound_reply`. As 3 linhas `already_sent_ceo_reply` são marcadores de envio anterior/duplicado, não respostas inbound.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15T14:48:34Z).
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último 2026-12-26T11:14:40Z), 2 malformados/`None`. Sem resposta inbound.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada.

## 3. Varredura Gmail independente (somente leitura, conta kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 "newer_than:24h" → 499 mensagens / 441 fios / 2 páginas, nextPageToken vazio (completa)
gog gmail messages list -j --max 400 "newer_than:2h"  →  99 mensagens /  86 fios, nextPageToken vazio (completa)
gog gmail messages list -j --max 400 "newer_than:1h"  →  50 mensagens /  43 fios, nextPageToken vazio (completa)
```

- Janela 24h: 2026-12-26T19:01:04Z → 2026-12-27T19:01:04Z. Janela 2h: 17:01–19:01Z. Janela 1h: 18:01–19:01Z.
- 1h é subconjunto estrito da 2h por ids (50/50) e fios (43/43); 2h é subconjunto da 24h por ids (99/99) e fios (86/86); 1h é subconjunto da 24h por ids (50/50) e fios (43/43). 0 ids/fios fora do conjunto maior.
- Scan 24h de referência 10:00Z (`.gmail_scan_20261227T1000Z_24h.json`): 348 mensagens / 295 fios / 9 candidatos. Reconciliação por ids/fios: 4 fios presentes na janela atual (`1a2b27876ef2bfe7`, `1a2b3df5d3755021`, `1a2b5133e7ba1107`, `1a2b5d076639c953`) e 5 mais antigos que a abertura (AMM `1a2ae004865ad391`, 2 fios de Calendar `1a2b2d46ad469a27`/`1a2b2d4a6dc91b7c`, Airbnb Denise `1a2a87ddd9b9d865`, Samsung `1a2b2e91a5a8e899`). Dos 4 presentes: CajamarTec fechado pelo envio do Kleber 18:34:51Z; Samsung/Instagram automação; Conceito auto-ack. 0 replies humanos.
- Classificação dos 441 fios por última mensagem: 302 outbound/internal (180 Kleber + 122 Carlos), 111 GitHub, 9 Airbnb, 4 bounce, 2 calendar, 2 Samsung, 1 OpenAI, 1 marketing, 1 TikTok, 1 Wincher, 1 Hemmersbach, 1 OOO Mecat, 1 OOO Dosiflow, 1 OOO Tecnica, 1 auto-ack Jaguar, 1 auto-ack Conceito, 1 Instagram. **0 fios externos não-automáticos** na última mensagem.
- Todos os fios com mensagem externa na última posição foram lidos com `threads get -j`, ordenados por `internalDate` → UTC. 0 erros, 0 warnings; fios sem header `Date` (Airbnb/bounce/Samsung) foram ordenados por `internalDate`; nenhum thread ficou sem data.
- As mensagens humanas externas são avisos de férias/auto-responder (Dosiflow, Tecnica, Mecat), auto-ack sem corpo (Jaguar) e auto-ack de helpdesk (Conceito, protocolo 40816), além do lembrete automatizado de assinatura da Hemmersbach. Nenhuma é pergunta com pendência comercial/telefônica que exija reply de Kleber.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 11/1/23 linhas, SHAs inalterados). Nenhum body file criado.

Backlog acionável (não-e-mail / humano / plataforma / interno):

1. **CajamarTec `1a2b27876ef2bfe7`** — 9 mensagens; último Kleber `2026-12-27T18:34:51Z`; fio fechado. A mensagem do cliente em `2026-12-26T19:01:26Z` foi a última do scan de 10:00Z, mas foi respondida por Kleber 23h depois. Sem ação.
2. **Conceito Tecnologia `1a2b5d076639c953`** — auto-ack de helpdesk, 1 mensagem, protocolo 40816; backlog/monitor, sem reply.
3. **Dosiflow `1a2b8a8de3415ef4`** — aviso de férias 18/12–03/01/2027, retorno 04/01/2027; auto-reply com `In-Reply-To`; backlog.
4. **Tecnica Automação `1a2b83737a0dbb08`** — férias coletivas 21/12–05/01/2027; backlog.
5. **Mecat `1a2b8ce854162775`** — férias 19/12–04/01/2027, retorno 05/01/2027; backlog.
6. **Jaguar Componentes `1a2b7c94ff76f524`** — auto-ack, 1 mensagem, sem body, com `In-Reply-To`; backlog.
7. **Hemmersbach `1a2b74e09eb86b47`** — lembrete automatizado para assinatura de acordo datado 09.12/2026; verificar no Partner Management Central; não é reply.
8. **Airbnb — reserva 30 abr–2 mai/2027** (`1a2b7d76292cd379`, `1a2b7d4a0ce92858`, `1a2b7f01b27b0d50`, `1a2b80e857adbdcd`): mensagens do hóspede/pedido/lembrete/confirmação; aceitar/recusar e verificar entrada no app (HMBNTHHAX2), sem e-mail.
9. **Airbnb — reserva 29 dez–5 jan** (`1a2a90b77a475113`): última mensagem "Tranquilo. Obrigado" `2026-12-27T16:18:51Z`; verificar reserva/entrada no app, sem e-mail.
10. **AMM `1a2ae004865ad391`** — última externa Armando `2026-12-26T12:33:13Z`, destinatária somente Carlos; backlog interno/comercial do Carlos, não reply de Kleber.
11. **Fios do Carlos** — 122 fios com última mensagem do Carlos; Kleber não é destinatário ou só em Cc; pipeline interno, sem reply.
12. **Rascunhos do Kleber** — 2 `DRAFT` (`1a2b870148535e64`, `1a2b87014a6f6b08`, 27/12 16:58Z / 13:58 -03), não enviados; internos, sem reply.
13. **GitHub/CI (111), bounces (4), calendar (2), Samsung (2), OpenAI (1), marketing (1), TikTok (1), Wincher (1), Instagram (1)** — operacional/higiene de lista, sem reply.

## 5. Verificação

- Loop: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `grep -c followup_sent` = 0 (exit 1) nos dois ledgers de reply (`hot_followup_reply_ledger.jsonl` e `ceo_outreach_ledger.jsonl`).
- Gmail: 24h 499/441/2 páginas `nextPageToken` vazio; 2h 99/86; 1h 50/43; 1h ⊂ 2h ⊂ 24h por ids e fios (0 ausentes); scan 10:00Z 348/295/9 reconciliado (4 presentes, 5 mais antigos); 0 erros/warnings na leitura dos fios; 0 envios; nenhum body file criado.
- Branch `deliver-homepage-sanity-20261114`; HEAD antes do commit `8bb2310885` (inclui commits concorrentes de sanity `26a4c1be88`/`8bb2310885`); crons concorrentes commitam a mesma branch.

## 6. Post-mortem

- Funcionou: paginação completa em 24h/2h/1h, reconciliação por conjuntos de ids/fios, leitura dos 9 candidatos do scan de 10:00Z, classificação por remetente/assunto/corpo, 0 envio sem resposta clara.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids/fios, não por contagem; 0 só conta com janela coberta e paginação completa` (2026-12-27T1901Z: 499/441 e 99/86 e 50/43, nextPageToken vazio; 1h ⊂ 2h ⊂ 24h).
  - `[scan 24h anterior] → reconciliar por ids/fios, não contagem; diferença por janela é esperada` (2026-12-27T1901Z: 348/295/9 → 499/441; 4 presentes, 5 mais antigos que a abertura).
  - `[auto-ack, OOO, bounce ou lembrete automatizado] → backlog/higiene, nunca reply` (Conceito 40816, Dosiflow, Tecnica, Mecat, Jaguar, Hemmersbach, 4 bounces).
  - `[fio do Carlos com Kleber apenas em Cc/Bcc e destinatário externo] → não é reply de Kleber; backlog interno` (AMM e 122 fios de descoberta do Carlos).
  - `[última mensagem de agradecimento e sem pergunta] → fechar sem reply; ação de plataforma se houver aceite/recusa pendente` (Airbnb Rafael/Bianco).
  - `[rascunho DRAFT] → interno, não reply nem lead` (2 rascunhos do Kleber).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T1901Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do relatório em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T1901Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).
