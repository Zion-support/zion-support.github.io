# Reply-followup loop — 2026-12-23T2201Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T22:00:55.486934+00:00", "run_id": "20261223-220055", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).
- Cap de 3 envios/run: 0 selecionados, 0 tentativas, 0 erros.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers e é cego ao Gmail:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; sem `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 17 linhas antes da varredura, todas `sent`/manuais, última `2026-12-23T21:04:53Z` (ack do G.I); sem `trigger: inbound_reply` novo até o append manual posterior. Depois do append do BTX: 18 linhas / SHA `6eb1ffca1bf6017f5305b49c6310a29dde2a59418d079d180583e4758260e2b4`.
- `grep -c followup_sent` = 0 nos três (o loop não enviou; o envio manual está com `status: sent`).

Os três ledgers ficaram byte-idênticos ao estado antes da execução, exceto o append manual do BTX depois:

- `hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `ceo_outreach_ledger.jsonl`: 17 linhas / SHA `5a39d9157f4d7c5ff831991d46ba747c1c4d1d87d30058e863da03771f711615` antes; 18 linhas / SHA `6eb1ffca1bf6017f5305b49c6310a29dde2a59418d079d180583e4758260e2b4` depois do append manual.

Portanto, 0 no ledger **não** prova ausência de respostas. A varredura independente abaixo foi obrigatória.

## 3. Varredura independente do Gmail (somente leitura)

```
gog gmail messages list -j --all --max 400 -a kleber@ziontechgroup.com "newer_than:24h"
```

- 1223 mensagens em 24h, 1 página, `nextPageToken` vazio ao final (`--all` evitou o corte silencioso de 400).
- Filtros: remetente próprio (`*@ziontechgroup.com`), `SENT`, notificações/automatizados (`noreply@`, `notifications@`, `github.com`, `mailer-daemon`, listas, newsletters, "resposta automática", avisos de portal/reserva/calendário, promoções, bounces). Domínios de empresas reais não foram excluídos apenas pelo domínio (regra do G.I/gisoltec).
- Resultado: **46 threads com última mensagem externa** (após filtro grosseiro de automáticos e promoções). A maioria é newsletter/promoção/resposta automática/fechamento; a triagem humana deixou **um item novo** e **dois itens carregados**.

### Novo após o relatório 2101Z (21:01:03Z)

| Thread | Última externa (UTC) | Remetente | O que é | Ação |
|---|---|---|---|---|
| `1a264691f3666abc` | 22:02:05 | BTX Systems / Henrique Montanha | Minuta revisada de contrato de prestação de serviço, com esclarecimentos sobre vigência, encerramento, aceite técnico e cobrança proporcional de horas adicionais; condições comerciais mantidas | **Enviado** — ack de recebimento + aviso de análise e próximo passo; sem aprovação, aceite, reserva ou autorização |

- Kleber já havia respondido às 21:54:21Z (`1a2a4e61d4ffe09b`) pedindo a versão revisada. A BTX entregou o documento às 22:02:05Z. O ack manual foi enviado às 22:08:33Z.
- A mensagem de Kleber de 21:54:21Z existe no fio, mas **não está em `lead-crm/ceo_outreach_ledger.jsonl`** — gap pré-existente (envio pessoal/manual, não registrado pelo loop). Registrar/conciliar se for de autoria do fluxo automatizado.

### Demais threads (sem ação nova)

- **Backlog carregado, sem nova mensagem:** Nadya/Sensitive `1a267699c4065787` (aguardando dados mínimos do Kleber; última 15:45Z) e Pamella/ScanSource `1a2a3248d995b771` (cotação de R$ 128.542,72, válida até 31/12, aguardando revisão/pricing do Kleber; última 14:44Z).
- **Fechados por saída do Kleber/Carlos, só cortesia externa:** HLTI `1a22b2c2ec87e007` (Carlos, 19:15Z), AmbarTec `1a21f0e4e2feb3a9` (Kleber, 19:30Z + cortesia 19:40Z), Nicodemos/CLS `1a2239c0dc35e8d9` (Carlos, 16:31Z + cortesia 17:56Z), Primex `1a255a1ccef449d8` (Carlos, 12:26Z + cortesia 12:32Z), ScBrasil `1a2a04fe93613f4e` (Kleber, 20:04:53Z), G.I `1a2a3d4abd42b6af` (Kleber, 21:04:53Z), FUNTEC `1a2a21a56782baa4` (Carlos, 11:18Z).
- **Resposta clara, sem pergunta aberta:** André Malige/Mans Network `1a2a29838a5872fb` — "leider nicht verfügbar" (não disponível) para 4 x Brocade G610; encerra-se sem ação.
- **Ação fora do e-mail:** Hemmersbach `1a2a2b498e353de8` (lembrete de assinatura/background check, expira 08/01/2027; completar no Zoho Sign) e `falecom` `1a2a2ed849329692` (esclarecimento/impugnação automática para PE 17/2026, "não responda"; responder no portal + revisão jurídica/compras).
- **Status atualização, sem resposta necessária:** HCL/Shriparna `1a2652de1144f688` (aguardando feedback do cliente, esperado 1ª/2ª semana de jan/2027).
- **Sem ação (marketing/promo/notificação/espúrio):** Vodanet, Baccarelli/Ingram, Kenlo, EMSD, Itaú, Meta, Bradesco, Samsung, Waiken, TikTok Shop, Alexandre/Outmarketing, HeyGen, Alex do Homer, Semrush, Hugo via ALL, Geekflare, Restaurante Jangada (2), EngCabling, marbella (ack automático), Dhravya/Supermemory, Exa, ByteSize, MonetizeMore, Thoms/v2jets (follow-up não solicitado), Marcelo Pinto/Positivo (prospecção fria), Airbnb (review/reserva/confirmation code), além das notificações de portal AGIS e bounces de `mailer-daemon`.
- **Fio do Carlos, não da conta Kleber:** HLTI, AGIS, MPE, CEJAM, FIEMG, QNAP, BRA — Kleber é CC; não responder da conta `kleber@`.

## 4. Ação manual

**1 envio** via `gog gmail send` (conta `kleber@ziontechgroup.com`, `--thread-id`, `--cc commercial@ziontechgroup.com`), verificado com `threads get -j`:

1. **BTX Systems / Henrique Montanha** — thread `1a264691f3666abc`, message id `1a2a4f2ecefe0884`, `2026-12-23T22:08:33Z`. Ack de recebimento da minuta revisada de contrato (`1a2a4ed4c49159bc`, 22:02:05Z), aviso de análise dos pontos de vigência, encerramento, aceite técnico e cobrança proporcional das horas adicionais, e retorno com parecer/ajustes; confirmação de que as condições comerciais negociadas permanecem as registradas (R$ 260 até 2h, R$ 110/hora adicional, deslocamento urbano, tributos e NF, relatório em até 48h úteis, pagamento em 15 dias corridos após aceite escrito e NF, sem adiantamento); por ora apenas cadastral/análise, sem aprovação cadastral definitiva, aceite contratual, assinatura, reserva ou autorização de atendimento. Incluiu commercial@ na cópia, preservando o destinatário do inbound.

Verificação: thread passou de 11→12 mensagens; último id `1a2a4f2ecefe0884`; `To` = systemsbtx@gmail.com; `Cc` = commercial@ziontechgroup.com; `In-Reply-To` e `References` presentes; label `SENT`.

Append no ledger `lead-crm/ceo_outreach_ledger.jsonl` em binário com `b'\r\n'`: 1 linha, `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`, `purpose: reply_btx_contract_draft_ack`, `note` com o documento, a revisão pendente e as condições comerciais. `git diff` mostra exatamente `1 insertion(+)`, CRLF preservado; SHA local `6eb1ffca...` (antes `5a39d915...`).

Neste ciclo não houve outros envios. O fio BTX segue aguardando o parecer de Kleber sobre a minuta; sem PO/reserva.

## 5. Backlog

**Novo neste ciclo:** nenhum item novo além do BTX, que foi acked; o BTX continua aguardando o parecer de Kleber sobre a minuta e o retorno com ajustes, se houver. Sem PO/reserva.

**Carregado de ciclos anteriores, com reconciliação:**

- `1a267699c4065787` — Nadya / Sensitive: aguardando dados mínimos do Kleber (dimensões, pesos embalados, valor declarado, condições fiscais, continuidade e janela) para a Sensitive encaminhar a proposta. Última 15:45Z. Próximo passo: Kleber/Carlos enviar os dados; depois Nadya envia a proposta. Sem autorização de coleta/reserva.
- `1a2a3248d995b771` — Pamella / ScanSource: cotação de 4 packs SQL Server 2025 Standard core (R$ 128.542,72, válida até 31/12, restrição de repasse). Última 14:44Z. Próximo passo: Kleber revisar preço/condições e responder; sem PO/reserva.
- `1a2a29838a5872fb` — André / Mans Network: "leider nicht verfügbar" (não disponível) para 4 x Brocade G610. Última 12:27Z. Resposta clara, sem pergunta aberta; opcional agradecimento, sem envio automático.
- `1a2a2b498e353de8` — Hemmersbach: lembrete de assinatura/background check para engenheiros, expira 08/01/2027. Ação no Zoho Sign, não por e-mail.
- `1a2a2ed849329692` — `falecom` / Portal de Compras Públicas: esclarecimento/impugnação automática para PE 17/2026 (SSD SATA), "não responda"; responder no portal + revisão jurídica/compras.
- `1a2652de1144f688` — HCL/Shriparna: status (aguardando feedback do cliente, esperado 1ª/2ª semana de jan/2027). Sem resposta necessária; monitorar.
- `1a2a409b3c86dd55` — Marcelo Pinto/Positivo: prospecção fria. Sem ação.
- `1a25c4b97cee0252` — Thomas/v2jets: follow-up não solicitado de aviação particular. Sem ação.
- `1a264691f3666abc` — BTX / Henrique Montanha: ack enviado às 22:08:33Z; Kleber a analisar a minuta revisada e retornar com parecer/ajustes. Sem aprovação/aceite/reserva.

**Fechados por saída do Kleber/Carlos:** HLTI (`1a22b2c2ec87e007`, Carlos 19:15Z), AmbarTec (`1a21f0e4e2feb3a9`, Kleber 19:30Z + cortesia 19:40Z), Nicodemos/CLS (`1a2239c0dc35e8d9`, Carlos 16:31Z + cortesia 17:56Z), Primex (`1a255a1ccef449d8`, Carlos 12:26Z + cortesia 12:32Z), ScBrasil (`1a2a04fe93613f4e`, Kleber 20:04:53Z), G.I (`1a2a3d4abd42b6af`, Kleber 21:04:53Z), FUNTEC (`1a2a21a56782baa4`, Carlos 11:18Z).

**Marketing/promo/notificação/espúrio (sem ação):** listadas na seção 3, além das notificações de portal AGIS e bounces.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers: 11/1/18 linhas; SHAs `21872e53...`, `78633093...`, `6eb1ffca...`; `grep -c followup_sent` = 0 nos três (o loop não enviou; o envio manual está com `status: sent`).
- `git diff -- lead-crm/ceo_outreach_ledger.jsonl` = `1 insertion(+)`, CRLF preservado.
- Thread BTX enviada: 12 mensagens; último id `1a2a4f2ecefe0884`; `To`/`Cc` e `In-Reply-To`/`References` conferidos; label `SENT`.
- Git: branch `deliver-homepage-sanity-20261114`; relatório commitado por caminho explícito; append do SHA em `.cron_last_commit_tracker` (raiz do repo); commit de sync; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default, que aponta para outro ramo); dirty/untracked pré-existentes intactos.

## 7. Post-mortem

- O que funcionou: `--all` evitou o falso zero de 400 mensagens; a ordenação por `internalDate`/`Date` em UTC evitou tratar como "última" uma mensagem anterior a uma resposta do Kleber/Carlos; a checagem de participante separou os fios do Carlos; o ack do BTX foi claro e sem compromisso; o append manual em binário preservou CRLF e o diff ficou em 1 inserção.
- O que pode ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail, então `reply_signals_found=0` é fácil de confundir com "sem respostas"; um adapter somente leitura de Gmail (listar threads, comparar última mensagem com outbound e emitir sinais) tornaria o loop auto-verificável. O template genérico da conta `kleber@` não serve para fios comerciais do Carlos; e os relatórios acumulam sem poda (há centenas de `reply_followup_loop_report_*.md` untracked). Ficou o gap do ack de Kleber às 21:54Z do BTX fora do ledger — vale padronizar o registro de envios manuais pessoais ou deixar explícito que o ledger só cobre o fluxo.
- Gaps:
  - `[GAP] reply_followup_loop.py não consulta o Gmail — 0 sinais não é prova de ausência de replies`.
  - `[GAP] Kleber respondeu ao BTX às 21:54Z sem linha no ledger; registrar se for do fluxo`.
  - `[GAP] Nadya e Pamella ficaram backlogged por dado/decisão interna; requer ação de Kleber/Carlos`.
  - `[GAP] Hemmersbach e falecom exigem ação fora do e-mail (Zoho Sign/portal + jurídico/compras)`.
  - `[GAP] relatórios por ciclo acumulam sem poda`.
- Regras:
  - `[loop reports 0 signals] → sempre rodar varredura Gmail independente com --all antes de tratar 0 como "sem respostas"` (observado 2026-12-23: 1223 mensagens, 46 threads com última externa, 1 novo — BTX).
  - `[documento/minuta revisada entregue após pedido] → ack de recebimento e próximo passo, sem aprovação/aceite/reserva` (BTX).
  - `[quote/proposta de parceiro com decisão comercial pendente] → backlog para o dono do fio, sem envio automático` (Pamella: Kleber; Nadya: Kleber/Carlos).
  - `[thread do Carlos com Kleber em CC] → não responder da conta kleber@; backlog para o Carlos` (HLTI, AGIS, MPE, CEJAM, FIEMG, QNAP, BRA).
  - `[manual send ledger] → status: sent, not followup_sent; grep -c followup_sent permanece 0 by design` (este ciclo: 1 envio manual).
  - `[pedido administrativo explícito de remoção de CC] → responder confirmando a mudança ao destinatário que deve permanecer, sem CC na remetente removida` (ScBrasil/Lailla, ciclo anterior).

## 8. Entrega

- Commit do relatório + ledger: `chore(reply-followup): report 20261223T2201Z — exit 0, 0 ledger signals, 1 manual send (BTX contract draft ack), Nadya/Pamella backlogged, BTX Kleber review pending`.
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T2201Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.