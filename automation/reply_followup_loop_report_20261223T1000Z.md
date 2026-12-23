# Reply-followup loop — 2026-12-23T10:00Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T10:00:45.106206+00:00", "run_id": "20261223-100045", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado (mtime 2026-12-23T07:00:45-03) com os mesmos campos.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam. Nenhum registro nas três fontes tinha esse status, e o mapa de envios já cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado do ciclo 09:01Z:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (mtime 2026-11-06T12:34:31Z).
- `lead-crm/ceo_outreach_ledger.jsonl`: 11 linhas / SHA `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef` (mtime 2026-12-23T01:04:30Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (mtime 2026-09-20T09:50:13Z).
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --all` (paginação completa, `nextPageToken` vazio ao final) → **826 mensagens / 560 threads** (2026-12-22 07:07 -03 → 2026-12-23 07:00 -03).
- Diferença contra o ciclo 09:01Z (janela 06:05→06:05 -03, 794 msgs / 535 threads): **54 mensagens novas** desde 06:05 -03.
- Das 54 novas: **0 humano externo**. Composição: mensagens internas do Carlos (Zion), envios de Kleber (SENT), notificações de bots do GitHub (github-actions, kilo-code, bolt-new, cloudflare), atualizações automáticas da ChatGPT, 1 newsletter (Channel Insider) e 1 notify de bounce final (FC-TEC).
- Classificação por thread (última mensagem por header `Date`, convertida para o offset de cada mensagem; a ordem da list não é cronológica): **88 threads com remetente não-Zion** no conjunto escaneado, das quais **71 com última mensagem externa** e **17 com marcadores automáticos fortes** (bounce, auto-resposta, recesso/ferias, notificação de calendário/Google). Dos **54 restantes**, a revisão manual dos ciclos anteriores identificou **5 humanas/externas** (detalhadas abaixo) e **49 de ruído** (promoções, newsletters, notificações, faturas/boletos, alertas de segurança, outreach a frio e ack automático).
- **17 threads** têm mensagem externa anterior e última mensagem de Kleber/Carlos — já respondidas, sem pendência.
- As 55 threads com candidato externo foram baixadas com `gog gmail threads get -a kleber@ziontechgroup.com <threadId>` (55/55 OK, 0 erros) e o corpo foi lido no offset de cada mensagem.

### As 5 threads humanas/externas (ciclo anterior, agora reconciliadas)

1. `1a29ae9104cbcb00` — Aventis Rental / Regis Casellato — última 2026-12-22 18:02Z — "RES: Consulta de disponibilidade | Locação HPE Aruba por seis meses na Bahia". Confirma os itens (imagem), pergunta se a Zion atende e informa entrega a partir de 04/jan/2027 com frete por conta do cliente. Kleber já ajustou o prazo para 12 meses na mensagem anterior (15:43Z). Decisão comercial/estoque pendente → backlog, sem reply automático. **Pendente.**
2. `1a29ea9691da646a` — Acolucci / Giuseppe Colucci — última 2026-12-22 18:03Z — "Re: Acolucci | triagem de pedidos de máquinas de embalagem". Kleber respondeu no mesmo fio em **2026-12-23 06:22 -03** ("Re: Acolucci | triagem de pedidos de máquinas de embalagem"). Item **resolvido por envio outbound de Kleber**; sem nova ação.
3. `1a2080e53e507106` — Vanessa Santos / LD Soluções — última 2026-12-22 12:19Z — "RE: NF 134/26 - (Zion)". Agradece a resposta de Kleber (12:17Z) e segue no aguardo da conciliação da NF 134/26 (R$ 1.400,00 / R$ 1.313,90, vencimento 19/12/2026). Conciliação financeira pendente; Kleber já respondeu → backlog, sem novo envio. **Pendente.**
4. `1a29db47114307fe` — Edna Silva / Controle Net — última 2026-12-22 12:22Z — "Orçamento 116407-1". Entrega a proposta com link "Visualizar Proposta: 116407-1"; é entrega de orçamento para revisão, não uma pergunta que exija reply automático → revisão interna, sem ação. **Sem ação.**
5. `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo — última 2026-12-23 01:05Z — "Re: Átomo e Zion | apoio presencial em redes de Maringá". "Ficamos à disposição para avaliar os próximos chamados em Maringá... confirmaremos por este fio o escopo, o valor e a disponibilidade antes do agendamento." Thread encerrada sem pendência → sem ação. **Sem ação.**

### Evento operacional (não é reply)

- `1a2924cf30d1467d` — FC-TEC / fctec@fctec.com.br — thread de 4 mensagens: envio de frio de 19/12, dois avisos de atraso (20/12 e 21/12) e **falha final** "Delivery Status Notification (Failure)" em 2026-12-23 01:44 -0800 (06:44 -03). Motivo: servidor do destinatário não aceita conexão (connect error 111). É retorno de envio outbound antigo, não resposta de lead. Registrar para checagem de entregabilidade/endereço, sem reenvio automático.

### Ruído (49), sem ação

- Promoções/newsletters: TikTok (3), Duolingo, Claro, newsletter Husky, sugestão do Instagram, Supermemory, LinkedIn (2), Exa, beehiiv, TikTok Ads, Samsung, knl.digital, Jangada, Bluehost, EA Sports FC, Aioseo, Microsoft Copilot, SP Chamber, WikiWalk, Canary, notificação do TikTok, alerta de vaga do LinkedIn, Yoast, Correios.
- Segurança/automação: alertas de pagamento/recuperação da Google, notificações de calendário (CoelhoLog, batch de conteúdo, checkpoint de CEO-ops), Airbnb (2).
- Faturas/boletos: Riviera (2 faturas + 1 informativo semanal).
- Ack automático: Marbella ("seu email foi recebido... resposta em até 2 dias úteis").
- Outreach a frio: Arbitech, noCRM, Ocean5.

## 4. Backlog

**Decisão pendente (2):**

- `1a29ae9104cbcb00` — Aventis / Regis Casellato (18:02Z 22/12): decisão comercial/estoque pendente (locação 12 meses, frete por conta do cliente, entrega a partir de 04/01/2027). Sem resposta automática.
- `1a2080e53e507106` — Vanessa Santos / LD Soluções (12:19Z 22/12): conciliação financeira da NF 134/26 pendente; Kleber já respondeu em 12:17Z que retorna após a baixa. Sem novo envio.

**Sem ação / só revisão (2):**

- `1a29db47114307fe` — Edna Silva / Controle Net (12:22Z 22/12): orçamento 116407-1 para revisão interna; não é reply.
- `1a2886a33b88d6fa` — Deivid Kutschenko / Átomo (01:05Z 23/12): ack final, thread concluída; sem ação.

**Resolvido neste ciclo:**

- `1a29ea9691da646a` — Acolucci / Giuseppe Colucci: Kleber respondeu em 06:22 -03 no mesmo fio; encerrado.

> Obs.: a janela nova (06:05→07:00 -03) trouxe 54 mensagens e **nenhuma** de humano externo. Os 49 de ruído não entram no backlog de ação.

## 5. Ação manual

Nenhum envio manual nesta execução. Nenhum candidato tinha inbound claro que dispensasse decisão comercial/telefônica/financeira pendente. Não houve linha nova em `lead-crm/ceo_outreach_ledger.jsonl`, nenhum `body-*.txt` e nenhum append em ledger.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `32ceb5657c763e9a9672dbb43cdb4ee4cf1969760711698870ee603d806784ef`, 11 linhas, 4438 bytes; inalterado (mtime 2026-12-23T01:04:30Z).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, 3547 bytes; `grep -c followup_sent` = 0 (mtime 2026-11-06T12:34:31Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha, 168 bytes, SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem novo envio (mtime 2026-09-20T09:50:13Z).
- Gmail: 826 mensagens / 560 threads; `nextPageToken` vazio; 54 novas desde 06:05 -03; 0 humano externo; 55 threads com candidato externo lidas (55/55, 0 erros); 0 envios; 61 mensagens em 06:01→07:00 -03, 0 humano externo.
- 0 `body-*.txt`; 0 appends; ledgers com mtime inalterada (hot 2026-11-06T12:34:31Z; ceo 2026-12-23T01:04:30Z; history 2026-09-20T09:50:13Z).

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa, não encontrou nenhuma resposta nova que precisasse de envio automático; as 5 threads externas humanas seguem como backlog de decisão (Aventis/Vanessa) ou revisão/encerrada (Edna/Átomo), e o Acolucci foi resolvido por envio outbound de Kleber. A checagem da última hora confirmou que as mensagens novas são internas, bots, newsletters, task updates e um bounce de envio antigo — não leads.
- O que pode ser melhor: o script só lê ledgers e não tem leitura do Gmail; o 0 é fácil de confundir com "sem respostas". O próximo passo natural é um job de triagem somente leitura do Gmail que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de "sem decisão comercial/telefônica/financeira pendente".
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1000Z — exit 0, 0 ledger signals, 0 sends, 0 new external inbound, 4 backlog`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1000Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.