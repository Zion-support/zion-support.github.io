# reply_followup_loop.py — 2026-12-23T0101Z (EXECUTED, 0 sinais de ledger / 1 resposta manual — TCE-GO)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json`, `ts 2026-12-23T01:01:08Z`, `run_id 20261223-010108`.
- Saída do loop: `reply_signals_found 0`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.
- Script intacto: `automation/scripts/reply_followup_loop.py`, 8490 B, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` (mesmo sha dos runs 0007Z e 0101Z — sem drift).

## Por que 0 sinais no loop

O classificador só aceita status explícito de resposta (`replied`, `reply`, `inbound_reply`, `replied_inbound`, `inbound`) e endereços válidos. `sent`, `already_sent_ceo_reply`, `already_replied_in_thread`, `no_reply`, `bounce_thread_already_present`, `send_blocked_analysis`, `draft_ceo_reply` e `last_status: sent` não são resposta.

- `hot_followup_reply_ledger.jsonl` — 11 linhas, todas de saída/draft de 2026-07-12 (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `decision: no_reply`, `action: draft_ceo_reply`) ou `last_status: sent`. Nenhuma linha com status de reply. `to` em lista e self são descartados.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`.
- `lead-crm/ceo_outreach_ledger.jsonl` — 9 linhas antes desta execução (6 anteriores + 3 envios manuais do run 0005Z: Espigão, InLog, FoxTI) + 1 linha nova (TCE-GO, abaixo). Nenhum destino novo no `sent_map` auto-referencial.

**Gap conhecido (repetido):** o loop lê apenas os três ledgers e não lê Gmail. `reply_signals_found=0` é ausência de detecção no ledger, não prova de que não existe resposta real. Por isso este run incluiu scan de Gmail em read-only.

## Gmail — scan read-only (janela 24h, 400 mensagens)

- **0 novas respostas externas não respondidas desde o último run (2026-12-23T00:01Z)**: os 11 fios com entrada externa identificados no run 0007Z continuam os mesmos; 3 (Espigão, InLog, FoxTI) já estavam respondidos e TCE-GO agora foi respondido nesta execução.
- **11 fios com mensagem externa após a última resposta da Zion**: 4 respondidos no total (3 no run 0007Z + 1 neste), 7 em backlog abaixo.

### Ação fora do loop (1 envio manual necessário porque o loop não lê Gmail)

1. **TCE-GO — Serviço de Licitações** (`licitacoes@tce.go.gov.br`), thread `1a29b48ab82cca7b`, msg anterior `1a29f1eda313e6e8` (18:58Z). Mensagem apenas informativa: certame PE 61/2026 (Proc. 202600047004126) previsto para 14/12, com atualização de versão/local no site em breve. Nenhuma decisão comercial ou telefônica pendente.
   - Resposta de Kleber (`1a2a06fd48adade8`, 01:07Z): confirma recebimento, registra o dia 14 e que a versão/local serão acompanhados no site; pede nada adicional no momento.
   - Verificação: thread 2→3 mensagens, última = `1a2a06fd48adade8`; To `licitacoes@tce.go.gov.br`; Cc `commercial@ziontechgroup.com`; `In-Reply-To`/`References` presentes.
   - Registrado em `lead-crm/ceo_outreach_ledger.jsonl` (linha 10, `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`).

## Backlog de 7 fios (não respondidos — ação recomendada)

- **SystemSI** (`contato@systemsi.com.br`, thread `1a23c063b4511908`) — confirmou condições: visita até 2h R$ 350,00; hora adicional R$ 150,00; antecedência mínima 24h úteis; validade 90 dias; pagamento até 15 dias após NF; PIX/transferência. Falta data/horário da visita em Caruaru para agendar. Última: 11:56:45Z externa.
- **Agis** (`keilla.gama@agis.com.br`, thread `1a29d527382378db`) — enviou lista de preços CSP e item destacado; validade 30/12/2026. Falta revisão e retorno antes do prazo. Última: 12:53:34Z externa.
- **SND** (`polyana.leite@snd.com.br`, thread `1a281404f5120205`) — detalhou etapas de habilitação como parceira Huawei. Falta decisão/início do cadastro. Última: 11:00:00Z externa.
- **Aventis Rental** (`regis.casellato@aventisrental.com.br`, thread `1a29ae9104cbcb00`) — lista itens disponíveis (anexo imagem), entrega a partir de 04/01/2027, frete por conta do cliente; pergunta se Zion atende. Falta confirmar quantidades/modelos. Última: 18:02:23Z externa.
- **Controle Net** (`edna@controle.net`, thread `1a292e164c698427`) — esclarece que o item da proposta vai para especificações técnicas e linka TS-216G Pro; troca de modelo/escopo ambígua, precisa clarificar antes de cotar. Última: 13:04:26Z externa.
- **Acolucci** (`giuseppe@acolucci.com.br`, thread `1a29ea9691da646a`) — não entendeu a proposta e pede contato por celular 41988213118. Necessita ligação, não e-mail genérico. Última: 18:03:11Z externa.
- **LDSistemas** (`vanessa.santos@ldsistemas.com.br`, thread `1a2080e53e507106`) — apenas agradece após NF/orçamento; não requer resposta. Última: 12:19:07Z externa.

## Verificação pós-execução

- Fios: TCE-GO 2→3 mensagens (última = `1a2a06fd48adade8`), com To/Cc e headers de reply verificados via `threads get -j`; Espigão/InLog/FoxTI permanecem com as respostas do run 0005Z.
- Ledgers: `hot_followup_reply_ledger.jsonl` 11 linhas (inalterado, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`); `outreach_sent_history.jsonl` 1 linha (inalterado, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`); `ceo_outreach_ledger.jsonl` 10 linhas, sha256 `7f278422ae21bb45cfd964d58fde9de0de6764f4a91de35d4be35918c6a9fbe4` (9 anteriores + 1 novo), diff 1 inserção.
- `grep -c followup_sent` = **0** nos três ledgers; 0 `body-*.txt` gerados pelo loop; nenhuma linha `followup_sent`.
- `python3 -m py_compile` OK sobre o script (sem alteração).

## Post-mortem

- O que funcionou: comando exato com exit 0; JSON re-lido; varredura de 24h confirmou que não houve entrada externa nova entre 00:01Z e 01:07Z e que o TCE-GO ainda estava sem resposta; envio manual no fio certo, com CC e headers de reply; log gravado e verificado.
- O que poderia ser melhor: o loop continua cego ao Gmail e limitado a 3 envios/run; 7 fios aguardam decisão (agendamento, revisão de preço, ligação, quantidades) e dependem de triagem humana ou de uma etapa de Gmail no loop. Recomendação: incorporar scan read-only de Gmail (janela deslizante de 24h) ao loop, com fila de backlog e regra de "não responder o que exige decisão comercial/telefone".
- Risco observado: `reply_signals_found=0` sozinho não prova ausência de resposta; o scan Gmail é o contraponto. Neste run, ele encontrou 0 entradas novas e 1 respondeu (TCE-GO).

## Entrega

- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commits: relatório + ledger do TCE-GO + sync do tracker (os SHAs ficam no `.cron_last_commit_tracker`, não neste corpo, para não criar cadeia de commits de preenchimento). Push fast-forward, sem amend/force; `git add` por caminho explícito.
- `M automation/scripts/__pycache__/reply_followup_loop.cpython-314.pyc`, `M outreach-send-log.jsonl` e untracked pré-existentes permanecem intactos/não commitados.