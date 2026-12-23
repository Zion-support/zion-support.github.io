# Reply-followup loop — 2026-12-23T1502Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T15:02:08.754847+00:00", "run_id": "20261223-150208", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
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
- `lead-crm/ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c` (última linha `2026-12-23T13:08:00Z`).
- `grep -c followup_sent` = 0 nos três.

## 3. Varredura independente do Gmail (somente leitura)

- Janela: `newer_than:24h --all` (paginação completa, `nextPageToken` vazio ao final) → **1088 mensagens / 747 threads** (2026-12-22T15:02Z → 2026-12-23T15:02Z).
- Filtro por remetente externo; por thread, a última mensagem foi determinada pelo header `Date` no offset próprio, convertido para UTC, não pela ordem de lista.
- **178 threads com última mensagem externa** após excluir spam/trash/chat/promo (inclui automáticos e listas).
- Depois do filtro de automatizados/promoções/listas: **5 threads com última mensagem externa não automática após 2026-12-23T14:00Z**; 11 após 13:00Z, incluindo 4 marketing/promo que não estavam no relatório anterior e a thread `1a2a235b62d8e91f` (2M Digital/Elvis), já encerrada por Carlos em 13:04Z.

Classificação das 5 após 14:00Z:

- `1a2239c0dc35e8d9` — CLS Soluções em TI / Nicodemos Guimaraes de Mello — 23/12 15:01:25Z — **reply claro ao RFQ de nobreaks APC**, com orçamento atualizado: Opção A R$ 6.034,00 inclui diagnóstico, preventiva/corretiva (com exclusões), troca, calibração, testes, laudo, tributos (CBS/IBS a partir de 01/03/2027) e retirada com comprovante de destinação; Opção B R$ 2.664,00 + frete R$ 350,00–550,00; prazo de 5 dias úteis; 5% no PIX sobre o total; validade aplicada à última atualização; baterias apenas novas; subtítulo corrigido; “fico no aguardo do seu retorno para atualizar e reenviar o orçamento”. **Pendente:** confirmação de CNPJ/CEP/endereço pelo Kleber para o orçamento e avaliação comercial interna; Carlos é o destinatário/responsável do fio. **Backlog, sem envio automático.**
- `1a2a3248d995b771` — ScanSource / Pamella Lopes — 23/12 14:44:59Z — cotação de revenda: SQL Server 2025 Standard core, pack de 2 cores, 4 unidades a R$ 32.135,68 = R$ 128.542,72, válida até 31/12; há restrição de repasse a órgãos/empresas estatais sem autorização escrita. **Pendente: revisão comercial interna.** Sem resposta automática.
- `1a2a35ca8768175a` — Compras Waiken / SKY — 23/12 14:44:03Z — comunicado sobre a Reforma Tributária: CBS a partir de 01/03/2027 (ou data efetiva), IBS entre 2029 e 2032, conclusão em 2033; fornecedores devem revisar a composição de preços, excluir PIS/COFINS e incluir CBS, com memória de cálculo; revisões só após avaliação/negociação/formalização; dúvidas para `compras.waiken@sky.com.br`. **Pendente: revisão financeira/ de compras antes de 01/03/2027.** Sem resposta automática. (Mensagem única, endereçada a si mesma — provavelmente notificação/encaminhamento.)
- `1a2a342719f23028` — Alexandre Tili / outmarketing.com.br — 23/12 14:16Z — e-mail de marketing (“📊 7 leituras de 2026 para quem vende B2B”). Não é reply; sem ação.
- `1a2a36c5302cfc3a` — Lineup — 23/12 15:01Z — promoção “Deixe Baleia — Canto Mágico”. Não é reply; sem ação.

Adicionais após 13:00Z que não estavam no relatório anterior (todas marketing/promo, sem ação):

- `1a2a302a90906302` — AmbarTec — 13:06Z — “Boas Festas e um 2027 de grandes conquistas”.
- `1a2a3042392ad8a6` — Geekflare — 13:08Z — “New: turn a whole website into one Markdown file”.
- `1a2a323f4bf7c85e` — Alex do Homer — 13:42:50Z — “Kleber, perdeu a live da Sophia Martins? Ela está gravada” (e-mail de marketing/SendGrid, sem `In-Reply-To`/`References`).
- `1a2a32750ba47497` — HeyGen — 13:46Z — “Introducing HeyGen Computer”.

Classificadas/encerradas antes desta varredura (já no relatório de 14:06Z):

- `1a2a235b62d8e91f` — 2M Digital / Elvis Martins — 13:07Z — Carlos encerrou a consulta de revenda em 13:04Z (“sem pedido ou reserva”); Elvis só cumprimenta. Sem ação.
- `1a2a31d7813914c8` — Semrush — 13:35Z — atualização de position tracking. Sem ação.

As 178 threads externas foram baixadas/verificadas por thread com `gog gmail threads get -j <threadId>` na varredura da janela; a ordenação final usa o header `Date` em UTC. A thread CLS foi lida integralmente: 7 mensagens, última `1a2a36bffde27c03`, de `nicodemos@clsinfo.com.br` para `carlos@ziontechgroup.com`, CC `kleber@ziontechgroup.com`, `commercial@ziontechgroup.com`, `eliezer.martins@nobreakes.com.br`, `mamed.assem@nobreakes.com.br` e `cristiano@clsinfo.com.br`, com `In-Reply-To` e `References` presentes e labels `UNREAD`, `IMPORTANT`, `CATEGORY_PERSONAL`, `INBOX`.

## 4. Ação manual

**Nenhum envio neste ciclo.** Não houve `gog gmail send`, não houve append em ledger e não houve `body-*.txt` residual.

Motivos por caso:

- **CLS/Nicodemos:** reply claro e completo, mas há decisão/pendência comercial (avaliar orçamento) e dado pendente (CNPJ/CEP/endereço para atualizar a proposta). O fio está endereçado a Carlos, não a Kleber. Enviado automaticamente criaria risco de comprometer prazo/valor antes da avaliação interna. Backlog para Carlos/Kleber.
- **ScanSource/Pamella:** cotação de R$ 128.542,72 para 4 licenças, válida até 31/12, com restrições de revenda. Exige revisão comercial/financeira interna; não é resposta a cliente. Backlog.
- **Waiken/SKY:** comunicado de reforma tributária com prazo regulatório (01/03/2027) e pedido de revisão de preços. Exige revisão de financeiro/compras; não é reply a cliente. Backlog.
- **Alexandre Tili / Lineup / AmbarTec / Geekflare / Alex do Homer / HeyGen:** marketing, promoção ou notícia de produto; não são replies. Sem ação.

As respostas anteriores do ciclo (SYSTEMSI e Átomo, 11:06 -03) permanecem enviadas e fechadas; não houve duplicidade.

## 5. Backlog

**Novo neste ciclo (3):**

- `1a2239c0dc35e8d9` — CLS / Nicodemos — orçamento atualizado da Opção A (R$ 6.034,00) e Opção B (R$ 2.664,00 + frete R$ 350–550); pendentes: CNPJ/CEP/endereço para reenvio e avaliação comercial. Próximo passo: Carlos revisar e, se aprovado, Kleber confirmar dados e reencaminhar; sem reserva/autorização de compra.
- `1a2a3248d995b771` — ScanSource / Pamella — cotação de 4 packs SQL Server 2025 Standard core (2 cores) a R$ 32.135,68 = R$ 128.542,72, válida até 31/12; restrição de repasse. Próximo passo: revisão comercial interna e decisão de revenda/repasse.
- `1a2a35ca8768175a` — Waiken / SKY — comunicado de Reforma Tributária com CBS a partir de 01/03/2027 e pedido de revisão de composição de preços. Próximo passo: financeiro/compras revisar antes de 01/03/2027; sem resposta automática.

**Marketing/promo (6, sem ação):**

- `1a2a342719f23028` — Alexandre Tili / outmarketing — “7 leituras de 2026...”.
- `1a2a36c5302cfc3a` — Lineup — “Deixe Baleia”.
- `1a2a302a90906302` — AmbarTec — “Boas Festas...”.
- `1a2a3042392ad8a6` — Geekflare — “New: turn a whole website into one Markdown file”.
- `1a2a323f4bf7c85e` — Alex do Homer — live da Sophia Martins.
- `1a2a32750ba47497` — HeyGen — “Introducing HeyGen Computer”.

**Carregado de ciclos anteriores (sem novo inbound):**

- `1a2a235b62d8e91f` — 2M Digital / Elvis — thread encerrada por Carlos em 13:04Z; só cumprimento. Sem ação.
- `1a2a31d7813914c8` — Semrush — atualização de position tracking. Sem ação.
- `1a2a04fe93613f4e` — Sc Brasil / Ingrid — cotação de 2 ribbons HID Fargo YMCKO 75458; Carlos pediu cidade/UF, disponibilidade, preço, tributos e garantia; sem PO; aguardando.
- `1a29db47114307fe` — Edna Silva / Controle Net — orçamento 116407-1 para revisão interna; não é reply.
- `1a2a28f2063071b5` — EngCabling — agradecimento; sem ação.
- `1a1888364fd1470a` — J&T / DEYSE — resposta de Carlos em 12:58Z; thread encerrada. Sem ação.
- `1a292e164c698427` — Edna / Controle Net — Kleber respondeu em 12:53Z; thread encerrada. Sem ação.
- `1a281404f5120205` — Polyana / SND — Carlos respondeu em 12:53Z; thread encerrada. Sem ação.
- `1a2a2ca1e0fca795` — Restaurante Jangada — promoção de Natal. Sem ação.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- `lead-crm/ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c`; inalterado; `grep -c followup_sent` = 0.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; inalterado; `grep -c followup_sent` = 0.
- `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; inalterado; `grep -c followup_sent` = 0.
- Gmail: 1088 mensagens / 747 threads em 24h; 178 threads com última mensagem externa após excluir spam/trash/chat/promo (inclui automáticos e listas); 5 não automáticas após 14:00Z; 11 após 13:00Z; 1 reply de cliente, 2 comunicações de fornecedor e 6 marketing/promo novas; 2M Digital e Semrush já classificados/encerrados no ciclo anterior.
- Thread CLS: 7 mensagens, última `1a2a36bffde27c03` (2026-12-23T15:01:25Z), de `nicodemos@clsinfo.com.br` para `carlos@ziontechgroup.com`, CC correto, `In-Reply-To`/`References` presentes, labels `UNREAD`/`IMPORTANT`/`CATEGORY_PERSONAL`/`INBOX`.
- Sem envio: não há verificação de thread de saída, não há linha de ledger e não há `body-*.txt` residual.
- Git: branch `deliver-homepage-sanity-20261114`; relatório, ledger (sem alteração) e tracker commitados por caminho explícito; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API; dirty/untracked pré-existentes intactos.

## 7. Post-mortem

- O que funcionou: loop saiu saudável (exit 0, 0 erro) e a triagem manual do Gmail, com paginação completa e ordenação por header `Date`, capturou uma resposta real nova (CLS/Nicodemos) e duas comunicações de fornecedor que exigem triagem humana. A regra de não enviar quando há decisão comercial/dado pendente evitou comprometer proposta antes da avaliação interna. Ledgers intactos.
- O que pode ser melhor: o script ainda não lê Gmail; o 0 é fácil de confundir com “sem respostas”. O próximo passo natural é um job de triagem somente leitura que gere candidatos e backlog, sem enviar; qualquer envio automático deve passar por allowlist e por regra de “sem decisão comercial/financeira/telefone pendente”. A thread de CLS é o exemplo de reply claro que ainda precisa de dado do cliente e avaliação comercial antes de qualquer resposta.
- Gap: `[GAP] reply_followup_loop.py não consulta o Gmail — 0 signals não é prova de ausência de replies`; `[GAP] 9 threads externas novas (1 cliente, 2 fornecedor, 6 marketing) precisam de atribuição/próxima ação`; `[GAP] ledgers param em 2026-12-23T13:08:00Z e não mudaram neste ciclo`; `[GAP] relatórios por ciclo acumulam sem poda`.

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1502Z — exit 0, 0 ledger signals, 1 client reply backlogged (CLS/Nicodemos), 2 supplier backlogged, 6 marketing/closed, ledgers unchanged`
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1502Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.
