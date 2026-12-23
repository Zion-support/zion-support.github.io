# Reply-followup loop — 2026-12-23T2101Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T21:01:20.474535+00:00", "run_id": "20261223-210120", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).
- Cap de 3 envios/run: 0 selecionados, 0 tentativas, 0 erros.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers e é cego ao Gmail:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; sem `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 16 linhas antes da varredura, todas `sent`/manuais, última `2026-12-23T20:04:53Z`; sem `trigger: inbound_reply` novo até o append manual posterior.

Os três ledgers ficaram byte-idênticos ao estado antes da execução, exceto o append manual do G.I depois:

- `hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `ceo_outreach_ledger.jsonl`: 16 linhas / SHA `05c0cff394f0320271644b81659284265eefbc92236f2ab70bda615756e32525` antes; 17 linhas / SHA `5a39d9157f4d7c5ff831991d46ba747c1c4d1d87d30058e863da03771f711615` depois do append manual.
- `grep -c followup_sent` = 0 nos três (o loop não enviou; o envio manual está com `status: sent`).

Portanto, 0 no ledger **não** prova ausência de respostas. A varredura independente abaixo foi obrigatória.

## 3. Varredura independente do Gmail (somente leitura)

```
gog gmail messages list -j --max 400 --all -a kleber@ziontechgroup.com "newer_than:24h"
```

- 1228 mensagens em 24h, 1 página, `nextPageToken` vazio ao final (`--all` evitou o corte silencioso de 400).
- Filtros: remetente próprio (`*@ziontechgroup.com`), `SENT`, notificações/automatizados (`noreply@`, `notifications@`, `marketing@`, listas, newsletters, "resposta automática", avisos de portal/reserva/calendário, promoções).
- Resultado: **80 candidatos de entrada** / **56 threads** / **37 threads com última mensagem externa** / **3 threads de participante Kleber com última externa não respondida**.

### As 3 threads de Kleber com última externa não respondida

| Thread | Última externa (UTC) | Remetente | O que é | Ação |
|---|---|---|---|---|
| `1a2a3d4abd42b6af` | 20:09:03 | G.I SOLUÇÕES / Gabriel | Entrega dos dois atestados pedidos, com anexos PDF, e observação de que o e-mail das 15:53 foi para Carlos e commercial@ sem Kleber em cópia | **Enviado** — ack de recebimento dos atestados + aviso de revisão e próximo passo; sem reserva/compromisso |
| `1a21f0e4e2feb3a9` | 19:40:18 | AmbarTec / Livonio | Reconhecimento de cortesia após a saída do Kleber em 19:30Z | Nenhuma — thread fechada por cortesia; próximo passo continua a validação documental/xFusion do Kleber, sem reserva |
| `1a2a29838a5872fb` | 12:27:00 | André Malige / Mans Network | "leider nicht verfügbar" (não disponível) para 4 x Brocade G610 | Nenhuma — resposta clara, sem pergunta aberta; opcional agradecimento, sem envio automático (backlog do ciclo anterior) |

### Outras threads (sem ação de Kleber)

- **Fios do Carlos, não da conta Kleber:** HPE Aruba `1a27b15afe9084b4` (Carlos ativo; últimas saídas 20:41Z/20:52Z), AGIS `1a2a2dcf3935b1ca`, `1a2a2ce19c72ee2d`, `1a2a25a8d9aa0269`, `1a2a179a0cb8b5ea` (notificações de portal, 18:10–18:18Z), MPE `1a2a2e5d2723b855` (Carlos encerrou), CEJAM `1a2a23f0808d6c89` (Carlos ativo), FIEMG `1a2a22d215524546` (Carlos ativo), QNAP `1a2a296763ccf1bd` (Carlos enviou os dados), BRA Customer Support `1a2a414b636033fd` (atualização de caso para o Carlos). Não responder da conta `kleber@`.
- **Backlog carregado, sem nova mensagem:** Nadya/Sensitive `1a267699c4065787` (aguardando dados mínimos do Kleber; última 15:45Z) e Pamella/ScanSource `1a2a3248d995b771` (cotação de R$ 128.542,72, válida até 31/12, aguardando revisão/pricing do Kleber; última 14:44Z).
- **Fechados por saída do Kleber/Carlos, só cortesia externa:** HLTI `1a22b2c2ec87e007` (Carlos, 19:15Z), AmbarTec `1a21f0e4e2feb3a9` (Kleber, 19:30Z + cortesia 19:40Z), Nicodemos/CLS `1a2239c0dc35e8d9` (Carlos, 16:31Z + cortesia 17:56Z), Primex `1a255a1ccef449d8` (Carlos, 12:26Z + cortesia 12:32Z).
- **Sem ação (marketing/promo/notificação/espúrio):** Vodanet, Baccarelli/Ingram, Kenlo, EMSD, Itaú, Meta, Bradesco, Samsung, Waiken, TikTok Shop, Alexandre/Outmarketing, HeyGen, Alex do Homer, Semrush, Hugo via ALL, Geekflare, Restaurante Jangada (2), marbella (ack automático), Dhravya/Supermemory, Exa, ByteSize, MonetizeMore, Thoms/v2jets (follow-up não solicitado), Marcelo Pinto/Positivo (prospecção fria), Airbnb (review/reserva), além das notificações de portal AGIS.
- **Ação fora do e-mail:** Hemmersbach `1a2a2b498e353de8` (lembrete de assinatura/background check, expira 08/01/2027; completar no Zoho Sign) e `falecom` `1a2a2ed849329692` (esclarecimento/impugnação automática para PE 17/2026, "não responda"; responder no portal + revisão jurídica/compras).
- **Status atualização, sem resposta necessária:** HCL/Shriparna `1a2652de1144f688` (aguardando feedback do cliente, esperado 1ª/2ª semana de jan/2027).

## 4. Ação manual

**1 envio** via `gog gmail send` (conta `kleber@ziontechgroup.com`, `--thread-id`, `--cc commercial@ziontechgroup.com,carlos@ziontechgroup.com`), verificado com `threads get -j`:

1. **G.I SOLUÇÕES** — thread `1a2a3d4abd42b6af`, message id `1a2a4b8a51b145ef`, `2026-12-23T21:04:53Z`. Ack de recebimento dos dois atestados (`Atestado_UnB_Latitude_Servidores_Dell_dados_ocultados.pdf` e `Atestado_Prefeitura_Goiania_Dell_M1000e.pdf`), aviso de revisão e próximo passo; por ora em validação, sem reserva ou compromisso de compra. Incluiu Carlos e commercial@ na cópia, preservando os participantes do inbound.

Verificação: thread passou de 6→7 mensagens; último id `1a2a4b8a51b145ef`; `To` = licitacoes@gisoltec.com; `Cc` = commercial@ziontechgroup.com, carlos@ziontechgroup.com; `In-Reply-To` e `References` presentes; label `SENT`.

Append no ledger `lead-crm/ceo_outreach_ledger.jsonl` em binário com `b'\r\n'`: 1 linha, `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`, `purpose: reply_gi_atestados_received_ack`, `note` com os dois atestados e o próximo passo. `git diff` mostra exatamente `1 insertion(+)`, CRLF preservado.

Não houve outros envios neste ciclo.

## 5. Backlog

**Novo neste ciclo:** nenhum item novo além do G.I, que foi acked. O G.I continua aguardando revisão dos atestados pelo Kleber e retorno com o próximo passo; sem PO/reserva.

**Carregado de ciclos anteriores, com reconciliação:**

- `1a267699c4065787` — Nadya / Sensitive: aguardando dados mínimos do Kleber (dimensões, pesos embalados, valor declarado, condições fiscais, continuidade e janela) para a Sensitive encaminhar a proposta. Última 15:45Z. Próximo passo: Kleber/Carlos enviar os dados; depois Nadya envia a proposta. Sem autorização de coleta/reserva.
- `1a2a3248d995b771` — Pamella / ScanSource: cotação de 4 packs SQL Server 2025 Standard core (R$ 128.542,72, válida até 31/12, restrição de repasse). Última 14:44Z. Próximo passo: Kleber revisar preço/condições e responder; sem PO/reserva.
- `1a2a29838a5872fb` — André / Mans Network: "leider nicht verfügbar" (não disponível) para 4 x Brocade G610. Última 12:27Z. Resposta clara, sem pergunta aberta; opcional agradecimento, sem envio automático.
- `1a2a2b498e353de8` — Hemmersbach: lembrete de assinatura/background check para engenheiros, expira 08/01/2027. Ação no Zoho Sign, não por e-mail.
- `1a2a2ed849329692` — `falecom` / Portal de Compras Públicas: esclarecimento/impugnação automática para PE 17/2026 (SSD SATA), "não responda"; responder no portal + revisão jurídica/compras.
- `1a2652de1144f688` — HCL/Shriparna: status (aguardando feedback do cliente, esperado 1ª/2ª semana de jan/2027). Sem resposta necessária; monitorar.
- `1a2a409b3c86dd55` — Marcelo Pinto/Positivo: prospecção fria. Sem ação.
- `1a25c4b97cee0252` — Thomas/v2jets: follow-up não solicitado de aviação particular. Sem ação.

**Fechados por saída do Kleber/Carlos:** HLTI (`1a22b2c2ec87e007`, Carlos 19:15Z), AmbarTec (`1a21f0e4e2feb3a9`, Kleber 19:30Z + cortesia 19:40Z), Nicodemos/CLS (`1a2239c0dc35e8d9`, Carlos 16:31Z + cortesia 17:56Z), Primex (`1a255a1ccef449d8`, Carlos 12:26Z + cortesia 12:32Z).

**Marketing/promo/notificação/espúrio (sem ação):** listadas na seção 3, além das notificações de portal AGIS.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers: 11/1/17 linhas; SHAs `21872e53...`, `78633093...`, `5a39d915...`; `grep -c followup_sent` = 0 nos três (o loop não enviou; o envio manual está com `status: sent`).
- `git diff -- lead-crm/ceo_outreach_ledger.jsonl` = `1 insertion(+)`, CRLF preservado.
- Thread enviada: 7 mensagens; último id `1a2a4b8a51b145ef`; `To`/`Cc` e `In-Reply-To`/`References` conferidos; label `SENT`.
- Git: branch `deliver-homepage-sanity-20261114`; relatório commitado por caminho explícito; append do SHA em `.cron_last_commit_tracker` (raiz do repo); commit de sync; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default, que aponta para outro ramo); dirty/untracked pré-existentes intactos.

## 7. Post-mortem

- O que funcionou: `--all` evitou o falso zero de 400 mensagens; a ordenação por `Date`/`internalDate` em UTC evitou tratar como "última" uma mensagem anterior a uma resposta do Kleber/Carlos; a checagem de participante Kleber + última saída do Kleber separou os 3 casos de Kleber dos fios do Carlos; o ack do G.I foi claro e sem compromisso; o append manual em binário preservou CRLF e o diff ficou em 1 inserção.
- O que pode ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail, então `reply_signals_found=0` é fácil de confundir com "sem respostas"; um adapter somente leitura de Gmail (listar threads, comparar última mensagem com outbound e emitir sinais) tornaria o loop auto-verificável. O template genérico da conta `kleber@` não serve para fios comerciais do Carlos; e os relatórios acumulam sem poda (há centenas de `reply_followup_loop_report_*.md` untracked).
- Gaps:
  - `[GAP] reply_followup_loop.py não consulta o Gmail — 0 sinais não é prova de ausência de replies`.
  - `[GAP] Nadya e Pamella ficaram backlogged por dado/decisão interna; requer ação de Kleber/Carlos`.
  - `[GAP] Hemmersbach e falecom exigem ação fora do e-mail (Zoho Sign/portal + jurídico/compras)`.
  - `[GAP] relatórios por ciclo acumulam sem poda`.
  - `[GAP] filtro grosseiro de automáticos deve excluir domínios de empresas reais (ex.: gisoltec.com), senão fios reais são descartados` (observado: a primeira varredura de 44 threads omitiu o G.I por incluir `gisoltec.com` na lista de automáticos).
- Regras:
  - `[loop reports 0 signals] → sempre rodar varredura Gmail independente com --all antes de tratar 0 como "sem respostas"` (observado 2026-12-23: 1228 mensagens, 80 candidatos, 56 threads, 37 com última externa, 3 de Kleber não respondidas).
  - `[domínio de empresa real] → não classificar como automático apenas pelo domínio; usar remetente/automação/assunto` (evitar falso negativo do G.I).
  - `[thread do Carlos com Kleber em CC] → não responder da conta kleber@; backlog para o Carlos` (HLTI, AGIS, MPE, CEJAM, FIEMG, QNAP, BRA).
  - `[entrega de documentos/atestados solicitados] → ack de recebimento e próximo passo, sem reserva/compromisso` (G.I).
  - `[quote/proposta de parceiro com decisão comercial pendente] → backlog para o dono do fio, sem envio automático` (Pamella: Kleber; Nadya: Kleber/Carlos).
  - `[pedido administrativo explícito de remoção de CC] → responder confirmando a mudança ao destinatário que deve permanecer, sem CC na remetente removida` (ScBrasil/Lailla, ciclo anterior).
  - `[manual send ledger] → status: sent, not followup_sent; grep -c followup_sent permanece 0 by design` (este ciclo: 1 envio manual).

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T2101Z — exit 0, 0 ledger signals, 1 manual send (G.I atestados ack), AmbarTec/André backlog/closed, Nadya/Pamella carried, Carlos-owned threads not Kleber's`.
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T2101Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.