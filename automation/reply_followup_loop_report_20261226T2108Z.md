# Reply-followup loop — 2026-12-26T2108Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 24h/2h/1h em 21:08Z; 0 envios manuais; ledgers inalterados.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T21:01:04.969022+00:00",
  "run_id": "20261226-210104",
  "mode": "reply_followup",
  "reply_signals_found": 0,
  "send_attempted": 0,
  "send_succeeded": 0,
  "send_failed": 0,
  "selected": [],
  "errors": []
}
```

## Por que 0 sinais no ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e é cego ao Gmail. Portanto `reply_signals_found=0` é o resultado do ledger, **não** prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

| Ledger | Linhas | SHA-256 | Último ts / status |
|---|---:|---|---|
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z (`sent`) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z (`sent`, SimTax) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `draft_ceo_reply`, `analysis_only`, `sent` de envios anteriores ou `decision: no_reply` — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo. SHA dos três ledgers idênticos ao ciclo anterior (1808Z).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Varredura em 21:08Z, paginada com `--max 400` e `--page <token>` até `nextPageToken` vazio; threads lidas com `threads get -a <conta> <threadId>` e mensagens ordenadas pelo header `Date` em UTC. Só threads cuja última mensagem é externa, não automática e tem Kleber/Carlos em To/Cc entram como candidatas.

### Janelas de cobertura

- **24h** (`newer_than:24h`): **544 mensagens / 443 threads / 7 candidatos / 0 erros**; 2 páginas (400 + 144) / token vazio.
- **2h** (`newer_than:2h`): **15 mensagens / 13 threads / 2 candidatos / 0 erros**; 1 página.
- **1h** (`newer_than:1h`): **6 mensagens / 5 threads / 0 candidatos / 0 erros**; 1 página.
- Reconciliação por ids: `1h ⊆ 2h ⊆ 24h`; `missing_in_24h = 0`, `missing_in_2h = 0`.
- O scan de 18:08Z registrava 608 mensagens / 499 threads / 6 candidatos. O delta 608→544 é **recorte de janela deslizante** (24h de 18:08Z → 24h de 21:08Z), não truncamento: as duas páginas do scan novo foram lidas até token vazio.
- Reconciliação de candidatos por threadId: saiu `1a2a90b77a475113` (Airbnb/Bianco, última 25/12 18:10:58Z, fora da nova janela de 24h); entraram `1a2b3df5d3755021` (Samsung promo, 26/12 16:41:28Z) e `1a2b27876ef2bfe7` (CajamarTec, 26/12 19:01:26Z). 6 − 1 + 2 = 7. Não é erro de scan.

### Classificação das 7 threads com última mensagem externa não automática

1. **Samsung** (`1a2b2e91a5a8e899`, 1 msg) — newsletter "Comece 2027 cuidando mais de você". Marketing automatizado. Sem ação.
2. **Samsung** (`1a2b3df5d3755021`, 1 msg) — "Papai Noel te deu só mais essa chance". Promoção. Sem ação.
3. **Mariana Pimentel** (`1a2adb40a90a6acb`, 11 msgs) — thread interna para Carlos (cc commercial/sdm), última 25/12 21:02:47Z "Favor não fazer o envio de e-mail ao técnico". Kleber não é participante; rotear a Carlos/SDM. Sem envio do Kleber.
4. **Mariana Pimentel** (`1a2add56aa0645f7`, 3 msgs) — thread interna Candelária (Z3415.FGV.20261225), última 25/12 21:03:32Z "Favor manter essas respostas apenas internamente". Roteiar a Carlos/SDM. Sem envio do Kleber.
5. **AMM Solutions / Armando Mouaness** (`1a2ae004865ad391`, 5 msgs) — ack 26/12 12:33:13Z "Totalmente compreendido..." após Kleber 02:11:30Z e Carlos 02:30:36Z. Thread do Carlos, Kleber só em Cc; fechada. Roteiar a Carlos/Commercial.
6. **Airbnb / Juliana** (`1a2a87ddd9b9d865`, 6 msgs) — última 26/12 15:33:23Z "Ok" da Denise. Reserva app-mediated; resposta/liberação no app/booking. Não reenviar.
7. **CajamarTec** (`1a2b27876ef2bfe7`, 8 msgs) — última 26/12 19:01:26Z de Marcos Cardoso: aceita faturamento individual por atendimento com NF após execução e pagamento em 30 dias, confirma alinhamento prévio de acesso/equipamentos/materiais/suporte remoto/janela e documentação, e diz "permanecemos à disposição". Não há pergunta pendente. Thread do Carlos (TO Carlos, CC commercial/sdm); Kleber não é participante. Sem envio do Kleber; permanece com Carlos/Commercial para a análise interna. A thread reabriu depois do scan de 18:08Z (mensagens 18:48:14Z e 19:01:26Z); nesse scan a última mensagem era o outbound do Carlos às 17:15:47Z, por isso não aparecia como candidata.

**Nenhum inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber.** As 7 são marketing, thread interna de terceiro, thread do Carlos, reserva app-mediated ou ack de encerramento.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (pré-existente):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio.
- **Roteamento para terceiros:** AMM → Carlos/Commercial; Mariana/Leonard e Mariana/Candelária → Carlos/SDM; Airbnb → app/booking; Samsung → marketing/ignorizar.

## Backlog

- Nenhum item novo do Kleber. O CajamarTec é atualização de status de thread existente: reaberto 26/12 18:48Z/19:01Z, última mensagem é ack de encerramento sem pergunta; fica com Carlos/Commercial para análise interna. Não é ação nova do Kleber.
- Backlog existente: confirmação/liberação das reservas Airbnb 15–20 jan 2027 (entrada após 16h no 15/01) antes de 15/01; consultas Sthefany/Ana Laura/Fernanda/Denise respondidas no app; AMM e Mariana apenas roteamento.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 24h = 544 msgs / 443 threads / 7 candidatos / 0 erros; 2h = 15 / 13 / 2 / 0; 1h = 6 / 5 / 0 / 0; 1h ⊆ 2h ⊆ 24h com `missing_in_24h=0` e `missing_in_2h=0`.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 4b8922fc89` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 4b8922fc89` (concorrente sanity em 21:00Z).

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail paginado até token vazio, slices incrementais verificados como subconjuntos do 24h, triagem por remetente real e assunto (não por domínio de automação).
- Melhor: ordenar cada thread pelo header `Date` em UTC antes de decidir a última mensagem — isso manteve AMM/Mariana fechadas e separou marketing de reply. O scan de 21:08Z capturou a reabertura do CajamarTec (18:48Z/19:01Z) que o scan de 18:08Z não via; o relatório de 18:08Z estava correto para aquele instante.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; o campo `date` da listagem carrega offset do remetente, então a ordenação por mensagem foi feita no header `Date` da thread.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.