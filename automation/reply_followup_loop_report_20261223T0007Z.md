# reply_followup_loop.py — 2026-12-23T0007Z (EXECUTED, 0 sinais de ledger / 3 respostas manuais de Gmail)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-23T00:01:21.299734+00:00`, `run_id 20261223-000121`.
- Saída do loop: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.
- Script intacto: `automation/scripts/reply_followup_loop.py`, 8490 B, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` (mesmo sha do run anterior — sem drift).

## Por que 0 sinais no loop

O classificador corrigido só aceita status explícito de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) e endereços válidos; `sent`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, `draft_ceo_reply` e `last_status: sent` não são resposta.

- `hot_followup_reply_ledger.jsonl` — 11 linhas, todas de saída/draft de 2026-07-12 (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `decision: no_reply`, `action: draft_ceo_reply`) ou `last_status: sent`. Nenhuma linha com status de reply. `to` em lista e self são descartados por `_is_valid_recipient()`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 6 linhas antes desta execução (3 `sent`, 2x404 sem `to`/assunto, 1 `reply_veritas` `sent`) + 3 linhas novas desta execução (ver abaixo). Nenhum destino novo no `sent_map` auto-referencial.

**Gap conhecido (repetido):** o loop lê apenas os três ledgers e não lê Gmail. `reply_signals_found=0` é ausência de detecção no ledger, não prova de que não existe resposta real. Por isso este run incluiu scan de Gmail em read-only.

## Gmail — scan read-only (janela 24h, 400 mensagens)

- **0 novas respostas não respondidas desde o último run** (2026-12-22T23:03Z): as duas do fim da janela anterior — Deivid Kutschenko (Átomo, 19:10 -03) e Contato Veritas (19:55 -03) — já estavam respondidas no fio (Kleber 19:13 e 20:04 -03).
- **11 fios com mensagem externa após a última resposta da Zion** (varredura de 24h): 3 respondidos nesta execução (abaixo) e 8 em backlog, listados no fim.

### Ações fora do loop (3 envios manuais necessários porque o loop não lê Gmail)

1. **Espigão Informática** — Julio Cesar Batista de Oliveira (`contato@espigaoinformatica.com.br`), thread `1a29e8171206905c`, msg `1a29f1964a8ac6e3` (15:52 -03). Ele confirmou o valor de R$ 650,00 até 2h (deslocamento, tributos, NF e relatório inclusos) e R$ 150,00/h adicional, e disse que não reservaria/não deslocaria até confirmação formal. Resposta de Kleber (`1a2a037da7529f86`, 20:05:44 -03): confirma orçamento e reserva da janela de 23/12 condicionada a endereço do ponto de rede e horário; promete ordem de serviço. CC `commercial@ziontechgroup.com`.
2. **Grupo InLog** — Andrey Alves (`andrey.alves@grupoinlog.com.br`), thread `1a28b7a4512f4f35`, msg `1a29f18a26fbf219` (15:51 -03). Confirmou 19 embalagens lacradas com 100 conectores cada (1.900 unidades), proposta em anexo, frete incluso, retirada em Rua Jaraguá, 901 — Bairro América, Joinville/SC, CEP 89204-650, e que a cotação não implica reserva. Resposta (`1a2a037f00be9cfd`, 20:05:52 -03): anotou os dados e pediu confirmação de reserva/ordem e prazo, com proposta formal em seguida. CC `commercial@ziontechgroup.com`.
3. **FoxTI Informática** — (`atendimento@foxti.com.br`), thread `1a29d0e5b57f5bce`, msg `1a29ea55828647ea` (13:45 -03). Enviou proposta: 20x Switch NETGEAR GS324-200EUS (rev. GS324v2) a R$ 3.914,00 cada = R$ 78.280,00, tributos e frete até Novo Itacolomi/PR inclusos, NF-e e garantia inclusas. Resposta (`1a2a037f72df3d60`, 20:05:52 -03): reconheceu a proposta e prometeu confirmação e próximos passos (prazo, pagamento, entrega). CC `commercial@ziontechgroup.com`.

- Os três envios estão no mesmo fio, com `In-Reply-To`/`References` preenchidos e `Cc: commercial@ziontechgroup.com` verificados via `threads get -j`.
- Registrados em `lead-crm/ceo_outreach_ledger.jsonl` (linhas novas, `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`, `purpose` específico).

## Backlog de 8 fios (não respondidos neste run — ação recomendada)

- **SystemSI** (`contato@systemsi.com.br`, thread `1a23c063b4511908`) — confirmou condições: visita até 2h R$ 350,00; hora adicional R$ 150,00; antecedência mínima 24h úteis; validade 90 dias; pagamento até 15 dias após NF; PIX/transferência. Falta data/horário da visita em Caruaru para agendar.
- **Agis** (`keilla.gama@agis.com.br`, thread `1a29d527382378db`) — enviou lista de preços CSP e item destacado; validade 30/12/2026. Falta revisão e retorno antes do prazo.
- **SND** (`polyana.leite@snd.com.br`, thread `1a281404f5120205`) — detalhou etapas de habilitação como parceira Huawei (cadastro no portal, cadastro da empresa, associar usuários). Falta decisão/início do cadastro.
- **TCE-GO** (`licitacoes@tce.go.gov.br`, thread `1a29b48ab82cca7b`) — informou certame em 14/12 e atualização no site. Resposta informativa curta.
- **Aventis Rental** (`regis.casellato@aventisrental.com.br`, thread `1a29ae9104cbcb00`) — lista itens disponíveis (anexo imagem), entrega a partir de 04/01/2027, frete por conta do cliente; pergunta se Zion atende. Falta confirmar quantidades/modelos.
- **Controle Net** (`edna@controle.net`, thread `1a292e164c698427`) — esclarece que o item da proposta vai para especificações técnicas e linka TS-216G Pro; troca de modelo/escopo ambígua, precisa clarificar antes de cotar.
- **Acolucci** (`giuseppe@acolucci.com.br`, thread `1a29ea9691da646a`) — não entendeu a proposta e pede contato por celular 41988213118. Necessita ligação, não e-mail genérico.
- **LDSistemas** (`vanessa.santos@ldsistemas.com.br`, thread `1a2080e53e507106`) — apenas agradece após NF/orçamento; não requer resposta.

## Verificação pós-execução

- Fios: Espigão 2→3 mensagens (última = `1a2a037da7529f86`), InLog 9→10 (`1a2a037f00be9cfd`), FoxTI 2→3 (`1a2a037f72df3d60`); todos com To correto, Cc `commercial@ziontechgroup.com`, In-Reply-To/References presentes.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas (inalterado, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`); `outreach_sent_history.jsonl` 1 linha (inalterado); `ceo_outreach_ledger.jsonl` 9 linhas, sha256 `dff45fbe190c93bdc36137edc3547d31cbb946df69f853cfa043c2c31d84d11e` (6 anteriores + 3 novos).
- `grep -c followup_sent` = **0** nos três ledgers; 0 `body-*.txt` gerados pelo loop; nenhuma linha `followup_sent`.
- `python3 -m py_compile` OK sobre o script (sem alteração).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON re-lido; varredura de 24h identificou 11 fios reais com entrada depois da última resposta da Zion; 3 envios manuais no fio certo, com CC e headers de reply; log gravado e verificado.
- O que poderia ser melhor: o loop continua cego ao Gmail e limitado a 3 envios/run; 8 fios aguardam decisão (agendamento, ligação, escopo) e dependem de triagem humana ou de uma etapa de Gmail no loop. Recomendação: incorporar scan read-only de Gmail (janela deslizante de 24h) ao loop, com fila de backlog e regra de "não responder o que exige decisão comercial/telefone".
- Risco observado: `reply_signals_found=0` sozinho não prova ausência de resposta; o scan Gmail é o contraponto. Neste run, ele encontrou 11 fios — 3 respondidos, 8 em backlog.

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commits: relatório + ledger das 3 respostas + sync do tracker (os SHAs ficam no `.cron_last_commit_tracker`, não neste corpo, para não criar cadeia de commits de preenchimento). Push fast-forward, sem amend/force; `git add` por caminho explícito.
- `M outreach-send-log.jsonl` e untracked pré-existentes permanecem intactos/não commitados.