# Reply-followup loop — 2026-12-23T1701Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T17:01:25.903370+00:00", "run_id": "20261223-170125", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).
- Loop capado em 3 envios/run; 0 selecionados, 0 tentativas, 0 erros.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`
- `lead-crm/outreach_sent_history.jsonl`
- `lead-crm/ceo_outreach_ledger.jsonl`

Ele trata `sent`, `sent_found`, `avoid_duplicate`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce`, `bounce_thread_already_present`, `error`, `analysis_only` e `send_blocked_analysis` como **não-reply**. Só status `replied`, `reply`, `inbound_reply`, `replied_inbound` ou `inbound` contam.

Statuses efetivamente presentes neste ciclo:

- `hot_followup_reply_ledger.jsonl` (11 linhas): `already_sent_ceo_reply` 3, `<none>` 3, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `sent_found` 1.
- `outreach_sent_history.jsonl` (1 linha): `send_blocked_analysis` 1.
- `ceo_outreach_ledger.jsonl` (14 linhas): `sent` 12, `<none>` 2.

Nenhum registro tinha status de reply inbound, e o mapa de envios cobria todos os `to` válidos. Além disso, o script é **cego ao Gmail**: um resultado 0 não prova que não houve respostas reais. Por isso a varredura independente abaixo foi obrigatória.

Os três ledgers ficaram **byte-idênticos** ao estado antes desta execução:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` (mtime 2026-11-06T12:34:31Z).
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` (mtime 2026-09-20T09:50:13Z).
- `lead-crm/ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c` (última linha `2026-12-23T11:06:06Z`, as respostas manuais SYSTEMSI e Átomo).
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela 3h: `newer_than:3h --all` (paginação completa, `nextPageToken` vazio ao final) → **172 mensagens / 138 threads** (2026-12-23 11:05 → 14:00 local; 14:05 → 17:00Z).
- Janela nova desde o relatório 1502Z (15:02Z / 12:02 local): **104 mensagens / 87 threads**; **21 threads com última mensagem externa** (14 GitHub + 7 não-GitHub).
- Filtro por remetente externo; por thread, a última mensagem foi determinada pelo header `Date` no offset próprio, convertido para UTC, não pela ordem de lista.
- **34 threads com última mensagem externa** na janela 3h: 19 GitHub + 15 não-GitHub.
- Depois do filtro de automatizados/promoções/listas, as 7 não-GitHub após 12:02 local foram:
  - `1a2a3d41da710f39` — Carlos Calriz / xFusion 7 servidores — 14:00:56Z — **reply claro ao RFQ de instalação**, com todas as respostas (janela 04/01, entrega ~60 dias/abril 2027, SAS–IBICT Brasília, CEP 70070-914, racks do cliente, trilhos com o servidor, firmware última versão, testes básicos, acesso/horário a confirmar). **Backlog para Carlos/Kleber (cotação comercial).**
  - `1a267699c4065787` — Nadya Toledo / Sensitive Transportes — 15:45:24Z — segundo retorno pedindo os dados mínimos (dimensões, pesos, valor declarado, condições fiscais, continuidade/janela) para encaminhar a proposta. **Backlog para Kleber/Carlos (dados pendentes).**
  - `1a2a3b913a874e7d` — LinkedIn (jobs-noreply) — 13:25Z — vaga de AI Co-Founder/CEO. Não é reply; sem ação.
  - `1a29bf99d9cd6ed7` — OpenAI (noreply@tm.openai.com) — 13:15Z — atualização de task/automação. Notificação; sem ação.
  - `1a2a3afc7be70688` — Airbnb — 13:15Z — confirmação de reserva. Notificação; sem ação.
  - `1a2a3985c0d0a3de` — Google Calendar — 12:50Z — lembrete de cadência de conteúdo. Notificação; sem ação.
  - `1a2a384ca545ea7f` — Samsung — 12:28Z — promoção de renovação 2027. Promoção; sem ação.

- Anteriores 11:05–12:02 local que não estavam no relatório 1502Z (todas promoção/notificação/lista, sem ação):
  - `1a2a339e8d36a5cf` — Veloe — 11:06Z — aviso de mensagens falsas/phishing. Notificação; sem ação.
  - `1a2a3429920a0cd4` — TikTok Shop — 11:16Z — promoção para 2027. Promoção; sem ação.
  - `1a2a342719f23028` — Alexandre Tili / outmarketing — 11:16Z — e-mail de marketing. Sem ação.
  - `1a2a3248d995b771` — ScanSource / Pamella — 11:44Z — cotação de revenda SQL Server 2025 (R$ 128.542,72 por 4 packs, válida até 31/12, restrição de repasse). **Backlog carregado, sem nova mensagem.**
  - `1a2a35ca8768175a` — Waiken / SKY — 11:44Z — comunicado de Reforma Tributária (CBS a partir de 01/03/2027, IBS 2029–2032, revisão de preços). **Backlog carregado, sem nova mensagem.**
  - `1a2a36132160f138` — Airbnb — 11:49Z — confirmação de reserva. Notificação; sem ação.
  - `1a2a3615d7e07cf5` — Google Calendar — 11:49Z — checkpoint diário. Notificação; sem ação.
  - `1a2a36c5302cfc3a` — Lineup — 12:01Z — promoção “Deixe Baleia”. Promoção; sem ação.

- Classificação das 19 threads GitHub: notificações de PR/run/CI, sem reply comercial; sem ação.

- Thread `1a2239c0dc35e8d9` — CLS / Nicodemos (nobreaks APC no ES): 9 mensagens. A última é saída de Carlos em `1a2a3be430dabe8f` (16:31:22Z / 13:31:22 local): validação interna concluiu que **não há demanda ativa confirmada** para os três nobreaks; não é necessário atualizar proposta, reservar baterias ou mobilizar equipe; os valores ficam como referência de qualificação para futuras oportunidades. **Fecha o backlog do ciclo 1502Z.** A saída anterior `1a2a386c2cb2011a` (15:30:44Z) pedia marca/modelo/capacidade/dimensões/garantia/validade da proposta e compatibilidade com os três APC.

- Thread `1a2a3d41da710f39` — Carlos Calriz: 2 mensagens. Saída de Carlos Alcatrão para `carlos@calriz.com` (CC `andreza.silva@calriz.com` e `commercial@ziontechgroup.com`) em `1a2a3d41da710f39` (16:55:14Z / 13:55:14 local). Reply de Carlos Coelho para `"Carlos Alcatrão" <carlos@ziontechgroup.com>` (CC `andreza.silva@calriz.com` e `commercial@ziontechgroup.com`) em `1a2a3d987843ffcb` (17:00:56Z / 14:00:56 local), com `In-Reply-To`/`References` e labels `UNREAD`, `IMPORTANT`, `CATEGORY_FORUMS`, `INBOX`. Conteúdo: sem data (processo em 04/01; entrega das máquinas ~60 dias, abril/2027); SAS – Setor de Autarquias Sul, quadra 5, lote 6, bloco H 7º andar – Edifício IBICT, Brasília/DF, CEP 70070-914; rack do cliente, trilhos vão com o servidor; firmware última versão do fabricante; sem roteiro de testes, mas testes básicos por servidor; pré-requisitos de acesso/horário a confirmar depois. Assinado Carlos Eugenio Coelho, Account Manager, +55 (85) 99723-9929 / +55 (11) 2394-7253.

- Thread `1a267699c4065787` — Nadya / Sensitive: 4 mensagens. Original de Kleber em 11/12; Nadya (`1a2a376d0e9299b2`, 15:13:15Z) pede nome dos equipamentos, dimensões, peso, valor, endereços completos, CNPJ pagador e melhor e-mail; Carlos (`1a2a386ce69dd52c`, 15:30:48Z) responde que são dois servidores HPE DL380, ainda validando medidas/pesos embalados, valor declarado, condições fiscais, continuidade e janela do projeto, e pede para enviar a proposta para este e-mail com Comercial em cópia, confirmando os demais dados antes da cotação definitiva e sem autorização de coleta/reserva. Nadya (`1a2a394345722d76`, 15:45:24Z) informa que não consegue encaminhar a proposta comercial sem as informações mínimas e pede retorno para seguir com o envio. Labels `UNREAD`, `CATEGORY_FORUMS`, `INBOX`.

## 4. Ação manual

**Nenhum envio neste ciclo.** Não houve `gog gmail send`, não houve append em ledger e não houve `body-*.txt` residual.

Motivos por caso:

- **Carlos Calriz:** reply claro e completo, mas o próximo passo é cotação comercial (dimensionamento de equipe/horas, preço, prazo) e avaliação interna; o fio é endereçado a Carlos Alcatrão, não a Kleber, e o Kleber não é destinatário. Envio automático da conta `kleber@ziontechgroup.com` seria mal direcionado e poderia comprometer prazo/valor antes da avaliação. Backlog para Carlos/Kleber.
- **Nadya / Sensitive:** o cliente está aguardando os dados mínimos que Kleber/Carlos ainda estão validando (dimensões, pesos, valor declarado, condições fiscais, continuidade/janela). Um reply sem esses dados não avançaria a proposta. Backlog para Kleber/Carlos; sem autorização de coleta/reserva.
- **CLS/Nicodemos:** encerrado pela saída de Carlos em 13:31 local (sem demanda ativa; valores como referência). Sem ação.
- **Demais externas:** GitHub, promoções, vagas, task update, reservas e notificações de calendário; não são replies. Sem ação.

As respostas anteriores do ciclo (SYSTEMSI e Átomo, 11:06 -03) permanecem enviadas e fechadas; não houve duplicidade.

## 5. Backlog

**Novo neste ciclo (2):**

- `1a2a3d41da710f39` — Carlos Calriz / xFusion 7 servidores 5288 v8 em Brasília — cliente respondeu a todas as perguntas: 04/01, entrega ~60 dias (abril/2027), SAS–IBICT, CEP 70070-914, racks do cliente/trilhos com o servidor, firmware última versão, testes básicos, acesso/horário a confirmar. Próximo passo: Carlos/Kleber avaliar comercialmente e preparar cotação; sem reserva/autorização de compra. Fio dono: Carlos.
- `1a267699c4065787` — Nadya Toledo / Sensitive Transportes — 2 servidores HPE DL380, Imperatriz/MA → Pinheiros/SP; Nadya precisa dos dados mínimos (dimensões, pesos, valor declarado, condições fiscais, continuidade/janela) para encaminhar a proposta comercial. Próximo passo: Kleber/Carlos enviar os dados pendentes; depois Nadya encaminha a proposta. Sem autorização de coleta/reserva.

**Carregado de ciclos anteriores (sem novo inbound):**

- `1a2a3248d995b771` — ScanSource / Pamella — cotação de 4 packs SQL Server 2025 Standard core (2 cores) a R$ 32.135,68 = R$ 128.542,72, válida até 31/12; restrição de repasse. Última mensagem 11:44 local. Próximo passo: revisão comercial/financeira e decisão de revenda/repasse.
- `1a2a35ca8768175a` — Waiken / SKY — comunicado de Reforma Tributária com CBS a partir de 01/03/2027 e pedido de revisão de composição de preços. Última mensagem 11:44 local. Próximo passo: financeiro/compras revisar antes de 01/03/2027.
- `1a2a04fe93613f4e` — Sc Brasil / Ingrid — cotação de 2 ribbons HID Fargo YMCKO 75458; Carlos pediu cidade/UF, disponibilidade, preço, tributos e garantia; sem PO; aguardando.
- `1a29db47114307fe` — Edna Silva / Controle Net — orçamento 116407-1 para revisão interna; não é reply.
- `1a2a28f2063071b5` — EngCabling — agradecimento; sem ação.
- `1a1888364fd1470a` — J&T / DEYSE — resposta de Carlos em 12:58Z; thread encerrada. Sem ação.
- `1a292e164c698427` — Edna / Controle Net — Kleber respondeu em 12:53Z; thread encerrada. Sem ação.
- `1a281404f5120205` — Polyana / SND — Carlos respondeu em 12:53Z; thread encerrada. Sem ação.
- `1a2a2ca1e0fca795` — Restaurante Jangada — promoção de Natal. Sem ação.
- `1a2a235b62d8e91f` — 2M Digital / Elvis — thread encerrada por Carlos em 13:04Z; só cumprimento. Sem ação.
- `1a2a31d7813914c8` — Semrush — atualização de position tracking. Sem ação.

**Encerrado neste ciclo:**

- `1a2239c0dc35e8d9` — CLS / Nicodemos — Carlos encerrou por escrito em 13:31 local: sem demanda ativa confirmada; valores/condições registrados como referência; nova consulta só com escopo formal confirmado. Fechado.

**Marketing/promo/notificação (sem ação):**

- GitHub: 19 notificações de PR/run/CI na janela 3h (14 após 12:02).
- Veloe (phishing), TikTok Shop (promo), Alexandre Tili (marketing), Lineup (promo), Samsung (promo), LinkedIn (vaga), OpenAI (task update), Airbnb (2 reservas), Google Calendar (2 lembretes). Nenhum é reply de cliente.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c`; inalterado; `grep -c followup_sent` = 0.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; inalterado; `grep -c followup_sent` = 0.
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; inalterado; `grep -c followup_sent` = 0.
- Gmail: 172 mensagens / 138 threads na janela 3h; 104 / 87 após 12:02 local; 21 threads com última externa após 12:02 (14 GitHub + 7 não-GitHub); 34 com última externa na janela 3h (19 GitHub + 15 não-GitHub).
- Thread Calriz: 2 mensagens; última inbound `1a2a3d987843ffcb` (17:00:56Z); To/Cc corretos; `In-Reply-To`/`References` presentes; labels `UNREAD`/`IMPORTANT`/`CATEGORY_FORUMS`/`INBOX`.
- Thread Nadya: 4 mensagens; última inbound `1a2a394345722d76` (15:45:24Z); headers corretos.
- Thread CLS: 9 mensagens; última outbound `1a2a3be430dabe8f` (16:31:22Z), fechando a oportunidade.
- Sem envio: não há verificação de thread de saída, não há linha de ledger e não há `body-*.txt` residual.
- Git: branch `deliver-homepage-sanity-20261114`; relatório commitado por caminho explícito; append do SHA no `.cron_last_commit_tracker` da raiz; commit de sync; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API; dirty/untracked pré-existentes intactos.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa e ordenação por header `Date`, capturou duas replies de cliente novas (Calriz e Nadya) e reconciliei o backlog anterior: a thread CLS foi encerrada por saída de Carlos em 13:31 local, sem que os ledgers registrassem. A regra de não enviar quando há decisão comercial/dado pendente e fio dono de Carlos evitou comprometer proposta ou direcionar resposta errada.
- O que pode ser melhor: o script ainda não lê Gmail; o 0 é fácil de confundir com “sem respostas”. O próximo passo natural é um job de triagem somente leitura que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de “sem decisão comercial/financeira/telefone pendente” e respeitar o dono do fio. O template genérico da conta `kleber@` não serve para threads comerciais de Carlos.
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`; `[GAP] 2 novas replies de cliente (Calriz/Nadya) ficaram backlogged por decisão comercial/dados pendentes`; `[GAP] ledgers param em 2026-12-23T11:06:00Z e não mudaram neste ciclo`; `[GAP] relatórios por ciclo acumulam sem poda`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1701Z — exit 0, 0 ledger signals, 2 new client replies backlogged (Calriz/Nadya), CLS closed by Carlos outbound, 14 GitHub notifications + 5 no-action, ledgers unchanged`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1701Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.
