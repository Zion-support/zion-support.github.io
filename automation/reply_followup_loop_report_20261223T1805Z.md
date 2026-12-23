# Reply-followup loop — 2026-12-23T1805Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T18:01:11.424006+00:00", "run_id": "20261223-180111",
 "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0,
 "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).
- Cap de 3 envios/run: 0 selecionados, 0 tentativas, 0 erros.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers e é cego ao Gmail:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, últimas de 2026-07-12/16, sem status de reply inbound.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 14 linhas, última `2026-12-23T11:06:00Z`, apenas `sent`/manual; sem reply inbound.

Os três ledgers ficaram byte-idênticos ao estado antes da execução:

- `hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c`.
- `grep -c followup_sent` = 0 nos três.

Portanto, 0 no ledger **não** prova ausência de respostas. A varredura independente abaixo foi obrigatória.

## 3. Varredura independente do Gmail (somente leitura)

```
gog gmail messages list -j --max 400 --all -a kleber@ziontechgroup.com "newer_than:24h"
```

- 1145 mensagens em 24h, `nextPageToken` vazio ao final (paginação completa; `--all` evitou o corte silencioso de 400).
- Filtros: remetente próprio (`*@ziontechgroup.com`), `SENT`, notificações/automatizados (`noreply@`, `notifications@`, `github.com`, `tm.openai.com`, `mailer-daemon`, listas, newsletters, avisos de reserva/calendário, "resposta automática").
- Resultado: **91 mensagens externas não-automáticas / 75 threads**.
- Janela nova desde o relatório 1701Z (17:01Z / 14:01 local): **6 mensagens inbound não-automáticas**, em 6 threads. Classificação por thread, com o último mensagem determinado pelo header `Date` no offset próprio convertido para UTC (não pela ordem de lista).

| Thread | Último inbound (UTC) | Remetente | O que é | Ação |
|---|---|---|---|---|
| `1a2239c0dc35e8d9` | 17:56:06 | Nicodemos / CLS | "Certo Carlos, seguimos à disposição" — reconhecimento de cortesia depois do encerramento de Carlos em 13:31 | Nenhuma; thread fechada por Carlos |
| `1a22b2c2ec87e007` | 17:55:51 | Heberline / HLTI | Responde à pergunta de Carlos (13:57) sobre 7 servidores xFusion 5288 V8; oferece R$ 690,00 por "switch" | Backlog Carlos (fio dele; Kleber só CC) |
| `1a21f0e4e2feb3a9` | 17:51:44 | AmbarTec / Livonio | Estimativa preliminar B2B completa para 7 xFusion 5288 V8: R$ 6.000,00 (R$ 5.700,00 com 5% até 31/01/2027), 2 profissionais, 2 dias/16h, validade 31/03/2027, pagamento 15–30 dias | Backlog Kleber (decisão comercial de aceite/negociação) |
| `1a2a3e951ccb59f5` | 17:18:00 | Bradesco Principal | Marketing "seu patrimônio..." | Nenhuma |
| `1a2a36132160f138` | 17:16:00 | Airbnb | Confirmação de reserva | Nenhuma |
| `1a2875b345c21321` | 17:09:00 | Josiane / BM Eletro | Proposta atualizada de 23/12, R$ 57.554,14, validade 7 dias (anexo) | Carlos respondeu em 17:11 com ajuste cadastral e pendências de 2027; fio do Carlos |

Threads anteriores (última externa antes de 14:01 local) não têm mensagem nova desde 17:01Z; os itens carregados do ciclo 1701Z foram reconferidos. O item `1a29db47114307fe` (Edna/Controle Net) já estava fora da janela de 24h e permanece carregado.

Verificação de headers nas três threads novas relevantes: último mensagem, `To`/`Cc`, `In-Reply-To`/`References` e labels conferidos no payload (`UNREAD`, `IMPORTANT`/`CATEGORY_FORUMS`, `INBOX` conforme o caso). Nenhum envio foi feito, então não há thread de saída para verificar.

## 4. Ação manual

**0 envios.** Não houve `gog gmail send`, não houve append em ledger e não houve arquivo `body-*.txt`.

Motivos por caso:

- **AmbarTec (`1a21f0e4e2feb3a9`):** Kleber é o destinatário direto e o dono do fio, e a estimativa é clara e completa. Porém o próximo passo é decisão comercial (aceitar R$ 6.000, negociar, ou pedir proposta formal após pré-site/acesso vertical) — há decisão comercial pendente. Backlog para Kleber, sem envio automático.
- **HLTI (`1a22b2c2ec87e007`):** o fio é do Carlos; Kleber é apenas CC. Heberline responde à pergunta do Carlos sobre 7 servidores, mas cita R$ 690,00 por "switch", o que precisa de esclarecimento e avaliação comercial. Backlog para Carlos.
- **CLS (`1a2239c0dc35e8d9`):** Carlos encerrou por escrito em 13:31 (sem demanda ativa confirmada; valores como referência). Nicodemos apenas reconheceu por cortesia. Sem ação.
- **BM Eletro (`1a2875b345c21321`):** Josiane enviou proposta atualizada em 14:09; Carlos respondeu em 14:11 corrigindo o cadastro (Zion Comércio e Serviços de Informática Ltda., CNPJ 08.933.804/0001-55) e restando pendências de tributos/prazo de 2027. Fio do Carlos; sem novo inbound após 14:11.
- **Bradesco/Airbnb:** marketing/notificação; sem ação.

As respostas anteriores do ciclo (SYSTEMSI e Átomo, 11:06 -03) permanecem enviadas e fechadas; não houve duplicidade.

## 5. Backlog

**Novo neste ciclo (2):**

- `1a21f0e4e2feb3a9` — AmbarTec / Livonio: estimativa B2B para 7 xFusion 5288 V8 em Brasília (R$ 6.000,00; R$ 5.700,00 com 5% até 31/01/2027; 2 profissionais, 2 dias/16h; validade 31/03/2027; pagamento 15–30 dias; pré-site R$ 300; elevador R$ 950; nocturno +30%; visita improdutiva R$ 400). Próximo passo: Kleber revisar e aceitar/negociar ou pedir proposta formal após pré-site; sem reserva/PO. Fio dono: Kleber.
- `1a22b2c2ec87e007` — Heberline / HLTI: resposta ao Carlos sobre 7 xFusion 5288 V8; oferece R$ 690,00 por "switch" (referência a esclarecer), capacidade e equipe. Próximo passo: Carlos validar escopo/valor e responder; sem reserva. Fio dono: Carlos.

**Carregado de ciclos anteriores (sem novo inbound):**

- `1a2a3248d995b771` — ScanSource / Pamella: cotação de 4 packs SQL Server 2025 Standard core (R$ 128.542,72, válida até 31/12, restrição de repasse). Última 11:44.
- `1a2a35ca8768175a` — Waiken / SKY: comunicado de Reforma Tributária (CBS a partir de 01/03/2027) e pedido de revisão de preços. Última 11:44.
- `1a2a04fe93613f4e` — Sc Brasil / Ingrid: cotação de 2 ribbons HID Fargo YMCKO 75458; Carlos pediu cidade/UF, disponibilidade, preço, tributos e garantia; sem PO. Última saída de Carlos 09:16.
- `1a29db47114307fe` — Edna Silva / Controle Net: orçamento 116407-1 para revisão interna; fora da janela de 24h.
- `1a2a28f2063071b5` — EngCabling: agradecimento; sem ação. Última 08:00.
- `1a1888364fd1470a` — J&T / DEYSE: saída de Carlos em 09:58; thread encerrada. Sem ação.
- `1a292e164c698427` — Edna / Controle Net: Kleber respondeu em 09:53; thread encerrada. Sem ação.
- `1a281404f5120205` — Polyana / SND: saída de Carlos em 09:53; thread encerrada. Sem ação.
- `1a2a2ca1e0fca795` — Restaurante Jangada: promoção de Natal. Última 09:04.
- `1a2a235b62d8e91f` — 2M Digital / Elvis: Carlos encerrou a consulta em 10:04 local (13:04Z) e Elvis enviou cumprimento em 10:07 local; thread encerrada. Sem ação.
- `1a2a31d7813914c8` — Semrush: atualização de position tracking. Última 10:35.
- `1a2a3d41da710f39` — Carlos Calriz / xFusion: Carlos Coelho respondeu todas as perguntas (04/01, entrega ~60 dias/abril 2027, SAS–IBICT, CEP 70070-914, racks/trilhos do cliente, firmware, testes básicos, acesso/horário a confirmar). Carlos respondeu em 14:05 e vai dimensionar custos. Próximo passo: cotação comercial; sem reserva/PO. Fio dono: Carlos.
- `1a267699c4065787` — Nadya / Sensitive: aguardando dados mínimos (dimensões, pesos, valor declarado, condições fiscais, continuidade/janela) para encaminhar a proposta. Última 12:45. Próximo passo: Kleber/Carlos enviar dados; depois Nadya envia a proposta. Sem autorização de coleta/reserva.

**Encerrado neste ciclo:** CLS por Carlos (13:31), com reconhecimento de cortesia de Nicodemos em 14:56. BM Eletro permanece aberto para o Carlos (pendências de 2027), não como novo inbound.

**Marketing/promo/notificação (sem ação):** GitHub (notificações de PR/run/CI), Bradesco (marketing), Airbnb (reserva), além das listas/notificações de calendário e task update.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers: 11/1/14 linhas; SHAs acima; inalterados; `grep -c followup_sent` = 0 nos três.
- Sem `gog gmail send`; nenhum `body-*.txt` residual.
- Threads novas: último id `1a2a407ef3ed249d` (AmbarTec), `1a2a40bbcd330a75` (HLTI), `1a2a40be7590595d` (CLS), `1a2a3e2e2e117da0` (BM Eletro, saída de Carlos); `To`/`Cc` e `In-Reply-To`/`References` presentes; labels conforme o caso.
- Git: branch `deliver-homepage-sanity-20261114`; relatório commitado por caminho explícito; append do SHA em `.cron_last_commit_tracker` (raiz); commit de sync; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default, que aponta para outro ramo); dirty/untracked pré-existentes intactos.

## 7. Post-mortem

- O que funcionou: `--all` evitou o falso zero de 400 mensagens; a ordenação por header `Date` (com offset local -03 convertido para UTC) evitou tratar como "última" uma mensagem anterior a uma resposta do Kleber/Carlos; a reconciliação com saídas do Carlos fechou CLS e o BM Eletro sem falso backlog.
- O que pode ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail, então `reply_signals_found=0` é fácil de confundir com "sem respostas"; um adapter somente leitura de Gmail (listar threads, comparar última mensagem com outbound e emitir sinais) tornaria o loop auto-verificável. O template genérico da conta `kleber@` não serve para fios comerciais do Carlos; e os relatórios acumulam sem poda.
- Gaps:
  - `[GAP] reply_followup_loop.py não consulta o Gmail — 0 sinais não é prova de ausência de replies`.
  - `[GAP] 2 novas replies (AmbarTec/Kleber e HLTI/Carlos) ficaram backlogged por decisão comercial/dono do fio`.
  - `[GAP] ledgers param em 2026-12-23T11:06:00Z e não mudaram neste ciclo`.
  - `[GAP] relatórios por ciclo acumulam sem poda`.
- Regras:
  - `[loop reports 0 signals] → sempre rodar varredura Gmail independente com --all antes de tratar 0 como "sem respostas"` (observado 2026-12-23: 1145 mensagens, 91 externas não-automáticas, 6 inbound novos após 17:01Z).
  - `[estimate/quote de parceiro com decisão comercial pendente] → backlog para o dono do fio, sem envio automático` (AmbarTec: Kleber; HLTI: Carlos).
  - `[thread do Carlos com Kleber em CC] → não responder da conta kleber@; backlog para o Carlos` (HLTI, BM Eletro, Calriz, Nadya).

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T1805Z — exit 0, 0 ledger signals, 2 new replies backlogged (AmbarTec/Kleber, HLTI/Carlos), CLS courtesy ack, BM Eletro closed by Carlos, ledgers unchanged`.
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T1805Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.