# Reply-followup loop — 20261223T0302Z

## Comando / exito / JSON

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: **0**
- JSON (`automation/reports/reply-followup-loop-latest.json`, ts `2026-12-23T03:02:09Z`, run_id `20261223-030209`):
  `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`

## Por que 0 sinais no ledger

- O loop lê três ledgers e não lê Gmail. `reply_signals_found=0` é ausência de detecção nos ledgers, **não** prova de que não existe resposta real.
- `hot_followup_reply_ledger.jsonl` tem 11 linhas; as 3 linhas com "reply" no status são `already_sent_ceo_reply`, que está em `_NOT_REPLY_STATUS` (já respondidas / thread artefacto). Não há linha com status `replied`/`inbound_reply`.
- `outreach_sent_history.jsonl` 1 linha e `ceo_outreach_ledger.jsonl` 10 linhas, sem status de reply.
- Nenhum recebido no fio que o loop não conheça passou por ele: o scan de Gmail abaixo é o contraponto.

## Gmail — scan read-only

- Janela 24h (`newer_than:24h`, `--max 500`): 500 mensagens / 360 fios. O teto de 500 corta mensagens mais antigas, não as recentes; para a última hora usei janela separada.
- Janela 2h (`newer_than:2h`): 38 mensagens, **1 externa não-ruído** — Átomo (Deivid Kutschenko, `deivid@atomo.net.br`, thread `1a2886a33b88d6fa`, msg `1a2a06ecef1b5f5c`, `2026-12-23T01:05:40Z`). É o encerramento cordial "ficamos à disposição... confirmaremos escopo, valor e disponibilidade antes do agendamento", sem pergunta e sem decisão comercial/telefone pendente → **sem resposta necessária** (conclusão mantida do run 0201Z).
- Filtros aplicados: remetentes internos (`@ziontechgroup.com`, incluindo Carlos Alcatrão e "via Commercial Department"), GitHub/OpenAI/Google/LinkedIn/TikTok/Airbnb/Notion, newsletters, no-reply, mailer-daemon, calendário e bounces.
- 9 fios de negócio examinados com `threads get -j` (headers, `internalDate`, `In-Reply-To`/`References`, corpo):
  - **SND** — Polyana Leite, `11:00:00Z`, thread `1a281404f5120205` (14 msgs): detalhou as etapas de habilitação como parceira Huawei e deixou explícito que cadastro/aceite é decisão da Zion.
  - **SystemSI** — Davison Torres, `11:56:45Z`, thread `1a23c063b4511908` (7 msgs): confirmou condições comerciais por escrito.
  - **LDSistemas** — Vanessa Santos, `12:19:07Z`, thread `1a2080e53e507106` (4 msgs): agradecimento após a conciliação interna da NF 134/26.
  - **Controle Net — orçamento 116407-1** — Edna Silva, `12:22:57Z`, thread `1a29db47114307fe` (1 msg): aviso com link para visualizar a proposta.
  - **Agis** — Keilla Gama, `12:53:34Z`, thread `1a29d527382378db` (2 msgs): lista de preços CSP, validade 30/12/2026.
  - **Controle Net — Synology** — Edna, `13:04:26Z`, thread `1a292e164c698427` (9 msgs): esclareceu que o item vai para especificações técnicas e linkou `TS-216G-PRO`.
  - **Aventis Rental** — Regis Casellato, `18:02:23Z`, thread `1a29ae9104cbcb00` (4 msgs): lista itens (anexo imagem), entrega a partir de 04/01/2027, frete por conta do cliente, pergunta se Zion atende.
  - **Acolucci** — Giuseppe Colucci, `18:03:11Z`, thread `1a29ea9691da646a` (2 msgs): não entendeu a proposta e pede contato por celular 41988213118.
  - **Átomo** — Deivid Kutschenko, `01:05:40Z`, thread `1a2886a33b88d6fa` (6 msgs): encerramento, sem ação.

## Ações fora do loop

- **0 envios.** Não houve inbound claro que dispensasse decisão comercial/telefone/agendamento; o loop não lê Gmail e não deve receber fila genérica sobre os fios abaixo.
- Nenhuma linha `followup_sent`, nenhum `body-*.txt` gerado, nenhum append nos três ledgers.

## Backlog (inalterado, 7 fios)

1. **SND** — decisão de adesão ao programa Huawei (termos/custos) pendente; não responder em nome da empresa sem decisão.
2. **SystemSI** — condições confirmadas, mas falta data/horário da visita e a parceria local ainda está em qualificação (Carlos, 17/12); agendamento não inventado.
3. **LDSistemas** — agradecimento; só acompanhamento interno de conciliação da NF 134/26 (R$ 1.400,00).
4. **Controle Net / 116407-1** — aviso de proposta já tratado no fio Synology (`12:25:56Z`, "Recebi o aviso do orçamento 116407-1").
5. **Agis** — revisão de preço/margem (markup mínimo 40%) e retorno antes de 30/12/2026; decisão comercial.
6. **Controle Net / Synology** — avaliação técnica em andamento (compatibilidade SHR/RAID1, USB 3.2, tributos/frete/garantia); Kleber já pediu ficha e códigos.
7. **Aventis Rental** — quantidades/modelos e confirmação de estoque/atendimento (prazo de 12 meses, não 6); entrega a partir de 04/01/2027 com frete por conta do cliente.
8. **Acolucci** — necessita ligação (41988213118), não e-mail genérico.
9. **Átomo** — encerramento sem ação (ver acima).

## Verificação pós-execução

- Ledgers inalterados vs run 0201Z:
  - `hot_followup_reply_ledger.jsonl` — 11 linhas, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
  - `outreach_sent_history.jsonl` — 1 linha, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - `ceo_outreach_ledger.jsonl` — 10 linhas, sha256 `7f278422ae21bb45cfd964d58fde9de0de6764f4a91de35d4be35918c6a9fbe4`
- `grep -c followup_sent` = **0** nos três ledgers; 0 `body-*.txt` em `automation/reports/`.
- Threads re-verificadas: Átomo 6 msgs (última externa `01:05:40Z`), SND 14 (`11:00:00Z`), SystemSI 7 (`11:56:45Z`), LDSistemas 4 (`12:19:07Z`), Controle Net/116407-1 1 (`12:22:57Z`), Agis 2 (`12:53:34Z`), Controle Net/Synology 9 (`13:04:26Z`), Aventis 4 (`18:02:23Z`), Acolucci 2 (`18:03:11Z`).
- Sem novo envio: nenhuma mensagem saiu de `kleber@ziontechgroup.com` neste run.

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON re-lido; varredura de 2h confirmou que a única entrada externa nova (Átomo, 01:05:40Z) é encerramento sem ação e que os 7 fios do backlog continuam os mesmos, sem mensagem nova.
- O que poderia ser melhor: o loop continua cego ao Gmail e limitado a 3 envios/run; o backlog de 7 fios aguarda triagem humana/decisão comercial e não deve ser respondido em massa. Recomendação: incorporar scan read-only de Gmail (janela deslizante) ao loop, com fila de backlog e regra explícita de "não responder o que exige decisão comercial/telefone/agendamento".
- Risco observado: `reply_signals_found=0` sozinho não prova ausência de resposta; o scan Gmail é o contraponto. Neste run, ele encontrou 1 entrada nova (encerramento) e os mesmos 7 fios em backlog.

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commits: relatório + sync do tracker (os SHAs ficam no `.cron_last_commit_tracker`, não neste corpo, para não criar cadeia de commits de preenchimento). Push fast-forward, sem amend/force; `git add` por caminho explícito.
- `M automation/lead_forge.py`, `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc`, `M outreach-send-log.jsonl` e untracked pré-existentes permanecem intactos/não commitados.