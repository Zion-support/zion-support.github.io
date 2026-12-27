# Reply-followup loop — 2026-12-27T2200Z

Execução: `20261227-220056` · host Miami2-5.local · UTC 2026-12-27T22:00 (-03 19:00)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T22:00:56.202518+00:00", "run_id": "20261227-220056", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório do loop em `automation/reports/reply-followup-loop-latest.json` (233 bytes; sha256 `86a55f06e0ab8d824f9afd3ac07ba84498cb0b37fbf098ea839471a150a27b02`; diretório gitignored). Script intacto: 235 linhas / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`.

## 2. Por que 0 sinais nos ledgers

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, `None` 3; última atualização `2026-07-16T00:48:23Z`. Sem `replied`/`inbound_reply`. As linhas `already_sent_ceo_reply` são marcadores de envio anterior/duplicado, não respostas inbound. sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15T14:48:34Z). sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último `2026-12-26T11:14:40Z`), 2 `None`. Sem resposta inbound. sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada.

## 3. Varredura Gmail independente (somente leitura, conta kleber@ziontechgroup.com)

```
gog gmail messages list -j -a kleber@ziontechgroup.com --max 400 "newer_than:24h"   → 2 páginas / 596 mensagens / nextPageToken vazio (completa)
gog gmail threads get -j por fio (26 fios candidatos)                                → 0 erros, 0 warnings
```

- Janela: `2026-12-26T22:00Z` → `2026-12-27T22:00Z`.
- Distribuição por remetente: 383 `ziontechgroup.com` (Kleber/Carlos outbound/interno), 163 `github.com` (CI), 18 `airbnb.com` (reservas/avaliações/logística), 10 `tm.openai.com`, 8 `google.com`, 4 plataformas/marketing (metamail/samsung/tiktok/instagram) e 10 mensagens externas não-automáticas (1 por domínio: marvitel, cajamartec, mecat, dosiflow, tecnicaautomacao, jaguarci, hemmersbach, gmail/Telnorte, conceitotecnologia, wincher).
- 510 threads no total; 26 fios com mensagem externa não-`ziontechgroup`/`github`/`google`/plataforma, todos lidos por `threads get` e ordenados por `internalDate`/UTC.

### 8 fios substantivos (leitura completa)

| Fio | Última externa | Leitura | Veredito |
|---|---|---|---|
| `1a2b27876ef2bfe7` CajamarTec | cliente `2026-12-27T19:38:58Z` | Kleber `18:34:51Z` + ack do cliente `19:38:58Z` | ack pós-reply; fio fechado |
| `1a2b5b4ae49055fe` Telnorte | `11:17:07Z` | Carlos respondeu `11:19:14Z` | fechado por outbound do Carlos |
| `1a2b5d076639c953` Conceito Tecnologia | `04:44:26Z` | 1 mensagem, auto-ack de helpdesk, protocolo 40816, cita envio do Kleber `01:43Z` | backlog/monitor, sem reply |
| `1a2b8ce854162775` Mecat | `18:41:10Z` | 1 mensagem, férias 19/12–04/01/2027, retorno 05/01 | OOO/auto, sem reply |
| `1a2b8a8de3415ef4` Dosiflow | `18:00:02Z` | 1 mensagem, férias 18/12–03/01/2027, retorno 04/01 | OOO/auto, sem reply |
| `1a2b83737a0dbb08` Tecnica Automação | `15:55:54Z` | 1 mensagem, férias coletivas a partir de 21/12/2026, retorno 05/01/2027 | OOO/auto, sem reply |
| `1a2b7c94ff76f524` Jaguarci | `13:55:49Z` | 1 mensagem, férias coletivas 21/12–03/01/2027, retorno 04/01 | OOO/auto, sem reply |
| `1a2b74e09eb86b47` Hemmersbach | `11:41:11Z` | 1 mensagem, lembrete automatizado de assinatura do acordo BC 09.12/2026 | ação documental, não reply |

### Outros fios externos (18)

- `1a2b97eb1f207353` Marvitel — Kleber outbound `21:53:37Z` + auto-ack de formulário `21:53:39Z` ("em breve um colaborador entrará em contato"); 2 s depois do envio, sem pergunta. Backlog/monitor, não reply.
- `1a2b5646138945a0` Wincher — relatório diário de ranking `02:46:23Z`. Ruído/automático, sem reply.
- 16 fios Airbnb: 14 de notificação/logística (reservas Bianco/Hudson/Rafael/Jefferson, lembretes, avaliações e pedido de feedback) e 2 de ação de plataforma — `1a2b7d4a0ce92858` (pedido de reserva pendente de Rafael, aceitar/recusar) e `1a2b92b095230d85` (pedido de reserva pendente de Jefferson, aceitar/recusar), além de `1a2b94de86a86d21` (consulta de Isabel) e `1a2b97cb5fb0699f` (consulta de Tatiane), todas com prazo de 24 h. São gestão de imóveis/plataforma, não reply de Kleber.

- 0 perguntas humanas com pendência comercial/telefônica que exija reply de Kleber nesta janela.
- Reconciliação com o scan anterior (21:01Z): 570 → 596 mensagens e 8 → 26 fios candidatos por escopo de filtro (o escopo anterior contava só o externo não-automático; inclui agora Airbnb/plataforma). Os 8 fios substantivos anteriores seguem na janela; Marvitel (`21:53Z`) é o novo fio externo. Nenhum novo fio substantivo entre 21:01Z e 22:00Z.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 11/1/23 linhas, SHAs inalterados); nenhum `body-*.txt` criado.

Backlog acionável (não-e-mail / humano / plataforma / interno):

1. **CajamarTec `1a2b27876ef2bfe7`** — 10 mensagens; Kleber respondeu `2026-12-27T18:34:51Z`; cliente ack `19:38:58Z`; fio fechado. Sem ação.
2. **Telnorte `1a2b5b4ae49055fe`** — externo `11:17:07Z`; Carlos respondeu `11:19:14Z`; fio fechado por outbound do Carlos. Sem reply de Kleber.
3. **Conceito Tecnologia `1a2b5d076639c953`** — auto-ack de helpdesk, 1 mensagem, protocolo 40816; backlog/monitor, sem reply.
4. **Mecat / Dosiflow / Tecnica Automação / Jaguarci** — avisos de férias/auto-respostas; backlog até o retorno (04–05/01/2027).
5. **Hemmersbach `1a2b74e09eb86b47`** — lembrete automatizado de assinatura de acordo datado 09.12/2026; verificar no Partner Management Central; não é reply.
6. **Marvitel `1a2b97eb1f207353`** — auto-ack de formulário 2 s após o outbound do Kleber; sem resposta real; monitorar retorno.
7. **Wincher `1a2b5646138945a0`** — relatório diário; ignorar.
8. **Airbnb (16 fios)** — logística/plataforma; 2 pedidos de reserva pendentes e 2 consultas para gestão de imóveis (Rafael, Jefferson, Isabel, Tatiane); restante notificações/avaliações. Sem reply de Kleber.
9. **GitHub/CI (163), Google/noreply/bounces, OpenAI, marketing/TikTok/Wincher/Instagram** — operacional/higiene de lista, sem reply.

## 5. Verificação

- Loop: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `grep -c followup_sent` = 0 (exit 1) nos três.
- Gmail: janela completa em 2 páginas (596 mensagens, `nextPageToken` vazio); 26 fios externos lidos, 0 erros; 0 envios; nenhum body file.
- Branch `deliver-homepage-sanity-20261114`; HEAD antes do commit `ceb8a2a0d6041337fa0db30dba7298b3d3ac1ec8` (inclui commits concorrentes do sanity 22:00Z `d921a66297`/`ceb8a2a0d6`); re-checar remote antes do push.

## 6. Post-mortem

- Funcionou: loop exit 0 com 0 envios; paginação completa em 24h (2 páginas, token vazio); leitura dos 26 fios externos sem erro; classificação por remetente/assunto/corpo e por última mensagem em `internalDate`; reconciliação com o scan anterior por fios/ids; 0 envio sem resposta clara.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids/fios, não por contagem; 0 só conta com janela coberta e paginação completa` (2026-12-27T2200Z: 596/2 páginas/token vazio).
  - `[auto-ack, OOO, bounce ou lembrete automatizado] → backlog/higiene, nunca reply` (Conceito 40816, Mecat, Dosiflow, Tecnica, Jaguarci, Hemmersbach, Wincher).
  - `[auto-ack de formulário 2 s após o próprio outbound] → backlog/monitor, não reply` (Marvitel `21:53:37Z` → `21:53:39Z`).
  - `[fio do Carlos com Kleber apenas em Cc/Bcc e destinatário externo] → não é reply de Kleber; backlog interno` (Telnorte; fios de descoberta do Carlos).
  - `[última mensagem de agradecimento e sem pergunta] → fechar sem reply` (CajamarTec ack `19:38:58Z`).
  - `[outbound do Zion depois do externo] → fechar o fio, mesmo que a mensagem externa esteja na janela` (Telnorte: Carlos `11:19:14Z` após `11:17:07Z`).
  - `[janela deslizante de 24h] → reconciliar por ids/fios, não por contagem; mudanças de escopo de filtro explicam diferenças de fios` (570→596 mensagens; 8→26 fios por inclusão de Airbnb/plataforma).
  - `[commits concorrentes na branch compartilhada] → re-checar `git ls-remote` imediatamente antes do push; push FF só, nunca amend/force` (`ceb8a2a0d6`/`d921a66297` do sanity 22:00Z).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T2200Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do commit em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T2200Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).
