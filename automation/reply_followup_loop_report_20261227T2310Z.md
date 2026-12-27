# Reply-followup loop — 2026-12-27T2310Z

Execução: `20261227-230116` · host Miami2-5.local · UTC 2026-12-27T23:01 (-03 20:01)

## 1. Comando e resultado

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T23:01:16.493573+00:00", "run_id": "20261227-230116", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Relatório do loop em `automation/reports/reply-followup-loop-latest.json` (233 bytes; sha256 `ba9da22ec32e69b38801663add10c938118574343ce7dfc7fae4b52283f5f02c`; diretório gitignored). Script intacto: 235 linhas / 8.490 bytes / sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b`.

## 2. Por que 0 sinais nos ledgers

O loop lê apenas três ledgers e é cego ao Gmail. Nenhuma linha é resposta/entrada:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; `sent_found` 1, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `already_sent_ceo_reply` 3, `None` 3; última atualização `2026-07-16T00:48:23Z`. Sem `replied`/`inbound_reply`. As linhas `already_sent_ceo_reply` são marcadores de envio anterior/duplicado, não respostas inbound. sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15T14:48:34Z). sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 linhas; 21 `sent` (todos outbound, último `2026-12-26T11:14:40Z`), 2 `None`. Sem resposta inbound. sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`.

Portanto `reply_signals_found=0` descreve o vocabulário dos ledgers, **não** a caixa de entrada. Varredura Gmail independente executada (somente leitura).

## 3. Varredura Gmail independente (conta kleber@ziontechgroup.com)

```
gog gmail messages list -j -a kleber@ziontechgroup.com --max 400 "newer_than:24h"
  página 1: 400 mensagens, nextPageToken=05291113302189724551
  página 2: 222 mensagens, nextPageToken vazio
  total: 622 mensagens / 527 fios — coleta completa
gog gmail threads get -j por fio (527 fios) → 0 erros, 0 warnings
```

- Janela: `2026-12-26T23:10Z` → `2026-12-27T23:10Z` (24 h).
- Distribuição por domínio: 398 `ziontechgroup.com` (Kleber/Carlos outbound/interno), 171 `github.com` (CI), 19 `airbnb.com` (reservas/avaliações/logística), 10 `tm.openai.com`, 5 `google.com`, 3 `googlemail.com`, 2 `service.tiktok.com`, e 14 domínios externos pontuais (Duolingo, Marvitel, CajamarTec, MECAT, Dosiflow, Samsung, Metamail, Tecnica Automação, Jaguarci, Hemmersbach, Telnorte/gmail, Conceito Tecnologia, Wincher, Instagram).
- 164 fios com última mensagem externa; 152 classificados automáticos/notificação e 12 candidatos não-automáticos. Dos 152 automáticos, 17 são fios Airbnb inspecionados separadamente (não foram descartados só pelo domínio).
- 12 fios candidatos não-automáticos, todos lidos por `threads get` e ordenados por `internalDate`/UTC:

| Fio | Última externa | Leitura | Veredito |
|---|---|---|---|
| `1a2b9b5ed062d278` Duolingo | `22:53:57Z` | 1 mensagem, promoção "Terra chamando" | marketing, sem reply |
| `1a2b97eb1f207353` Marvitel | `21:53:39Z` | Kleber outbound `21:53:37Z` + auto-ack de formulário 2 s depois ("em breve um colaborador entrará em contato") | backlog/monitor, não reply |
| `1a2b27876ef2bfe7` CajamarTec | `19:38:58Z` | Kleber `18:34:51Z` + ack do cliente "Obrigado pelo retorno. Fico a disposição" | ack pós-reply; fio fechado |
| `1a2b8ce854162775` MECAT | `18:41:10Z` | 1 mensagem, férias 19/12–04/01/2027, retorno 05/01 | OOO/auto, sem reply |
| `1a2b8a8de3415ef4` Dosiflow | `18:00:02Z` | 1 mensagem, férias 18/12–03/01/2027, retorno 04/01 | OOO/auto, sem reply |
| `1a2b84d982b8712f` Samsung | `16:20:22Z` | 1 mensagem, promoção 2027 | marketing, sem reply |
| `1a2b839cce7b9097` Metamail | `15:58:44Z` | 1 mensagem, promoção de feriados | marketing, sem reply |
| `1a2b83737a0dbb08` Tecnica Automação | `15:55:54Z` | 1 mensagem, férias coletivas a partir de 21/12/2026, retorno 05/01/2027 | OOO/auto, sem reply |
| `1a2b7c94ff76f524` Jaguarci | `13:55:49Z` | 1 mensagem, férias coletivas 21/12–03/01/2027, retorno 04/01 (assunto "Resposta automática", corpo férias) | OOO/auto, sem reply |
| `1a2b74e09eb86b47` Hemmersbach | `11:41:11Z` | 1 mensagem, lembrete automatizado de assinatura do acordo BC 09.12/2026 (só HTML) | ação documental, não reply |
| `1a2b5d076639c953` Conceito Tecnologia | `04:44:26Z` | 1 mensagem, auto-ack de helpdesk, protocolo 40816, cita envio do Kleber `01:43Z` | backlog/monitor, não reply |
| `1a2b5133e7ba1107` Instagram | `01:17:46Z` | 1 mensagem, recap social | marketing, sem reply |

### 17 fios Airbnb (inspecionados separadamente; não são replies comerciais)

- **Pedidos/consultas pendentes de decisão de host** — 9 fios: `1a2b92b095230d85` Jefferson (`20:22:14Z`, aceitar/recusar, 27/02–02/03/2027) e `1a2b94de56faaba1` lembrete duplicado do Jefferson (`21:00:18Z`); `1a2b92dc805b971a` thread do Jefferson (`20:25:14Z`, "Boa tarde!") ainda pendente; `1a2b94de86a86d21` consulta de Isabel (`21:00:19Z`, negociação de 3 diárias + noite extra); `1a2b97cb5fb0699f` consulta de Tatiane (`21:51:26Z`, disponibilidade 10–15/04/2027); `1a2b8f38a53d094d` Bianco (`19:21:37Z`, pedido com mensagem de limpeza/refeições); `1a2b7d4a0ce92858` pedido pendente de Rafael (`14:08:13Z`) e `1a2b7f01b27b0d50` lembrete duplicado de Rafael (`14:38:14Z`); `1a2b992aec732baa` pré-aprovação de Tatiane (`22:15:25Z`, "Vou ver com o pessoal"). Ações na plataforma/Airbnb, não e-mail comercial.
- **Reservas confirmadas/fechadas** — `1a2b80e857adbdcd` Rafael confirmado (`15:11:27Z`, pago), `1a2b7d76292cd379` thread do Rafael (`14:11:14Z`/`15:46:08Z`, "Muito obrigado!") e `1a2a90b77a475113` Bianco 29/12–05/01 (`17:13:49Z`/`18:10:58Z`/`16:18:51Z`, "Tranquilo. Obrigado") — sem ação.
- **Ações operacionais** — `1a2b8ec1dfcd1a04` Hudson/Bertioga (`19:13:30Z`/`19:17:32Z`, mau cheiro/galinheiro, precisa de ajuda), `1a2b7c0dc8b212b9` 9 hóspedes aguardando comentário (`13:46:38Z`) e `1a2b8583b5be1541` avaliação pós-checkout (`16:31:59Z`).
- **Avaliações** — `1a2b8c210d3fbbea` Pietro 4 estrelas (`18:27:35Z`, cheiro/limpeza) e `1a2b74bf8007383d` Natalia 5 estrelas (`11:38:59Z`, opcional).

- **0 perguntas humanas com pendência comercial/telefônica que exija reply de Kleber nesta janela.** As 12 candidatas são acks, OOO, marketing ou lembrete documental; os 17 Airbnb são gestão de imóveis/plataforma, com decisões de host, não replies comerciais.
- Reconciliação com o scan anterior (22:00Z): 596 → 622 mensagens e 26 → 527 fios no escopo de varredura completa (o escopo anterior contava só candidatos não-automáticos; a varredura desta rodada leu todos os fios). Os fios substantivos anteriores seguem na janela; nenhum novo fio substantivo comercial entre 22:00Z e 23:10Z.

## 4. Ações manuais

**0 envios.** Nenhum `gog gmail send`; nenhum message id; nenhum append no ledger (fica em 11/1/23 linhas, SHAs inalterados); nenhum `body-*.txt` criado.

Backlog acionável (não-e-mail / humano / plataforma / interno):

1. **CajamarTec `1a2b27876ef2bfe7`** — 10 mensagens; Kleber respondeu `2026-12-27T18:34:51Z`; cliente ack `19:38:58Z`; fio fechado. Sem ação.
2. **Marvitel `1a2b97eb1f207353`** — auto-ack de formulário 2 s após o outbound do Kleber; sem resposta real; monitorar retorno.
3. **Conceito Tecnologia `1a2b5d076639c953`** — auto-ack de helpdesk, protocolo 40816; backlog/monitor, sem reply.
4. **MECAT / Dosiflow / Tecnica Automação / Jaguarci** — avisos de férias/auto-respostas; backlog até o retorno (04–05/01/2027).
5. **Hemmersbach `1a2b74e09eb86b47`** — lembrete automatizado de assinatura de acordo datado 09.12/2026; verificar no Partner Management Central; não é reply.
6. **Duolingo / Samsung / Metamail / Instagram** — marketing/ruído; ignorar.
7. **Airbnb** — 17 fios: 9 pendentes de decisão/host (Jefferson, Isabel, Tatiane, Bianco, Rafael/lembretes e pré-aprovação Tatiane), 3 confirmadas/fechadas (Rafael, Bianco 29/12), 3 operacionais (Hudson/odor, 9 avaliações, pós-checkout), 2 avaliações (Pietro 4*, Natalia 5*). Sem reply de Kleber; responder na plataforma/Airbnb.
8. **GitHub/CI (171 mensagens), OpenAI (10), Google/Googlemail (8), TikTok (2), bounces/Wincher** — operacional/higiene de lista, sem reply.

## 5. Verificação

- Loop: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers inalterados (nada enviado): `lead-crm/ceo_outreach_ledger.jsonl` 23 linhas / 13.033 bytes, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 linhas / 3.547 bytes, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 linha / 168 bytes, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; `grep -c followup_sent` = 0 (exit 1) no ledger de CEO.
- Gmail: 2 páginas / 622 mensagens / `nextPageToken` vazio; 527 fios lidos, 0 erros; 0 envios; nenhum body file.
- Branch `deliver-homepage-sanity-20261114`; HEAD antes do commit `361ee802c3cb7ce27259a209fc76b5799d7cfb9f` (remote `ls-remote` no mesmo SHA); re-checar remote imediatamente antes do push.

## 6. Post-mortem

- Funcionou: loop exit 0 com 0 envios; paginação completa em 24 h (400 + 222, token vazio); leitura dos 527 fios sem erro; classificação por remetente/assunto/corpo e por última mensagem em `internalDate`; inspeção separada dos 17 fios Airbnb (não descartados só por domínio); 0 envio sem resposta clara.
- Melhor: o loop continua sem leitura de Gmail; 0 é só vocabulário de ledger. Um adaptador read-only (listar threads, comparar última mensagem com outbound, emitir `inbound_reply`) deixaria o loop autoconsistente e dispensaria a varredura de 24 h a cada execução.
- Regras:
  - `[loop reporta 0 sinais] → sempre rodar varredura Gmail independente e reconciliar janelas por conjunto de ids/fios, não por contagem; 0 só conta com janela coberta e paginação completa` (2026-12-27T2310Z: 622/2 páginas/token vazio).
  - `[auto-ack, OOO, bounce ou lembrete automatizado] → backlog/higiene, nunca reply` (Conceito 40816, Mecat, Dosiflow, Tecnica, Jaguarci, Hemmersbach, Wincher).
  - `[auto-ack de formulário 2 s após o próprio outbound] → backlog/monitor, não reply` (Marvitel `21:53:37Z` → `21:53:39Z`).
  - `[última mensagem de agradecimento e sem pergunta] → fechar sem reply` (CajamarTec ack `19:38:58Z`).
  - `[domínio de empresa real não é filtro automático] → inspecionar assunto/corpo; Airbnb tem consultas e reservas reais` (17 fios Airbnb, 5 pendentes de decisão de host).
  - `[fio do Carlos com Kleber apenas em Cc/Bcc e destinatário externo] → não é reply de Kleber; backlog interno` (fios de descoberta do Carlos).
  - `[janela deslizante de 24h] → reconciliar por ids/fios, não por contagem; mudanças de escopo de filtro explicam diferenças de fios` (596→622 mensagens; 26→527 fios na varredura completa).
  - `[commits concorrentes na branch compartilhada] → re-checar git ls-remote imediatamente antes do push; push FF só, nunca amend/force` (remote `361ee802c3`).

## 7. Entrega

Commit `chore(reply-followup): report 20261227T2310Z` (este relatório, caminho explícito — arquivos sujos/pré-existentes intactos), depois append do SHA do commit em `.cron_last_commit_tracker` (raiz e `automation/`) e commit `chore(sync): tracker sync reply-followup 20261227T2310Z`, push FF, e re-verificar local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default).
