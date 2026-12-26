# Reply-followup loop — 2026-12-26T2200Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 24h/2h/1h em 22:0xZ; 0 envios manuais; ledgers inalterados.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T22:00:43.799247+00:00",
  "run_id": "20261226-220043",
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

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `draft_ceo_reply`, `analysis_only`, `sent` de envios anteriores ou `decision: no_reply` — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo. SHA dos três ledgers idênticos ao ciclo anterior (2108Z).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Varredura em 22:0xZ, paginada com `--max 400` e `--page <token>` até `nextPageToken` vazio; threads lidas com `threads get -a <conta> <threadId>` e mensagens ordenadas pelo header `Date` em UTC. Só threads com mensagem externa não automática entram como candidatas; a última mensagem de cada thread foi reclassificada por remetente real (Kleber, Carlos, terceiro ou notificação).

### Janelas de cobertura

- **24h** (`newer_than:24h`): **528 mensagens / 427 threads / 13 threads candidatas / 0 erros**; 2 páginas (400 + 128) / token vazio.
- **2h** (`newer_than:2h`): **18 mensagens / 15 threads / 1 página**.
- **1h** (`newer_than:1h`): **12 mensagens / 11 threads / 1 página**.
- Reconciliação por ids: `1h ⊆ 2h ⊆ 24h`; `missing_in_1h_in_2h = 0`, `missing_in_2h_in_24h = 0`.
- O scan de 21:08Z registrava 544 mensagens / 443 threads / 7 candidatos. O delta 544→528 é **recorte de janela deslizante** (início de 24h de 21:08Z → 22:00Z), não truncamento: as duas páginas do scan novo foram lidas até token vazio.
- Reconciliação de candidatas por threadId: saíram `1a2adb40a90a6acb` e `1a2add56aa0645f7` (Mariana, última 25/12 21:02:47Z/21:03:32Z, fora da janela de 24h); entraram 8 threads com mensagem externa não automática dentro da janela, sendo 5 das 7 anteriores ainda presentes (`1a2b2e91a5a8e899`, `1a2b3df5d3755021`, `1a2ae004865ad391`, `1a2a87ddd9b9d865`, `1a2b27876ef2bfe7`). 5 − 0 + 8 = 13. Não é erro de scan.

### Classificação das 13 threads com mensagem externa não automática

1. **Samsung** (`1a2b3df5d3755021`, 1 msg) — "Papai Noel te deu só mais essa chance". Promoção automatizada. Sem ação.
2. **Samsung** (`1a2b2e91a5a8e899`, 1 msg) — "Comece 2027 cuidando mais de você". Promoção. Sem ação.
3. **CajamarTec** (`1a2b27876ef2bfe7`, 8 msgs) — última 26/12 19:01:26Z de Marcos: aceita faturamento individual por atendimento com NF após execução e pagamento em 30 dias, confirma alinhamento prévio e diz "permanecemos à disposição". Thread do Carlos (TO Carlos, CC commercial/sdm); Kleber não é participante. Sem envio do Kleber; permanece com Carlos/Commercial para a análise interna. A thread reabriu depois do scan de 20:01Z (18:48:14Z/19:01:26Z); nesse scan a última era o outbound do Carlos às 17:15:47Z.
4. **Airbnb / Juliana — Riviera 16–20 jan** (`1a2a87ddd9b9d865`, 6 msgs) — última 15:33:23Z "Ok" da Denise. Thread do Kleber, mas mediated pelo Airbnb: as trocas sobre diarista e entrada após 16h no dia 15 acontecem no app/booking. Não reenviar por e-mail; conferir liberação da data no app.
5. **FoxTI / FRU 00L4568** (`1a2ae7a57f5117ea`, 3 msgs) — última 13:33:39Z do Carlos pedindo validação técnica/comercial da proposta de R$ 2.973,00 CIF RJ. Thread do Carlos; fechada nesta etapa, sem aceite/reserva. Roteiar a Carlos/Commercial.
6. **AMM / Armando Mouaness** (`1a2ae004865ad391`, 5 msgs) — última 12:33:13Z de Armando: "Totalmente compreendido..." após o Carlos 02:30:36Z. Thread do Carlos, Kleber em Cc; fechada. Roteiar a Carlos/Commercial.
7. **FoxTI / RFQ Brocade G610** (`1a2a6a6c36d29f9e`, 5 msgs) — última 11:33:13Z do Carlos pedindo melhor proposta para 4× G610. Thread do Carlos; fechada nesta etapa. Roteiar a Carlos/Commercial.
8. **SimTax / Rita Alves** (`1a2afc81ce263b1e`, 3 msgs) — última 11:14:40Z do Kleber respondendo ao aviso de férias de Rita (21/12–03/01, retorno 04/01) e ao encaminhamento para financeiro@simtax.com.br. Thread do Kleber; fechada.
9. **Jan Nielsen / AMETA** (`1a2aee384827db38`, 3 msgs) — última 11:07:12Z do Kleber confirmando preço USD 30 e reabertura na segunda, pedindo validação de frete/impostos antes da avaliação de compra. Thread do Kleber; fechada nesta etapa.
10. **Rohan Krishna / estágio 2027** (`1a2b0a98e0a7d7ea`, 6 msgs) — última 10:02:46Z do Kleber (segundo envio, 11s após o primeiro às 10:02:35Z), confirmando perfil e ausência de vaga confirmada. Thread do Kleber; fechada. **Gap de ledger:** o ledger registra apenas o primeiro envio (`1a2b1cd5b70ca772`); registrar o gap, não duplicar envio.
11. **TikTok** (`1a2affa20f587e98`, 1 msg) — notificação de post automática ("iskey publicou..."). Sem ação.
12. **Airbnb / Melina — comentário** (`1a2afb93b9205428`, 1 msg) — notificação automática de review (18–20 dez). Ação no app (escrever o comentário), não por e-mail.
13. **Airbnb / Ana Laura — consulta 27 fev–1 mar 2027** (`1a2af8ad934159e8`, 1 msg) — notificação automática de consulta inicial; responder em até 24h **no app**. Prazo ~23:30Z de 26/12; ação de app/booking, não de e-mail.

**Nenhum inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber e exija resposta por e-mail.** As 13 são marketing, notificações app-mediated, thread do Carlos, ack de encerramento ou thread do Kleber já respondida pelo próprio Kleber.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber por e-mail. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (pré-existente):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio.
- **Roteamento para terceiros:** CajamarTec, AMM e FoxTI → Carlos/Commercial; Airbnb (Riviera, Ana Laura, Melina) → app/booking; Samsung/TikTok → marketing/ignorizar.

## Backlog

- **Airbnb / app:** responder à consulta da Ana Laura (27 fev–1 mar 2027) em até 24h (~23:30Z 26/12); escrever o comentário da Melina (18–20 dez); confirmar a entrada após 16h no dia 15/01 para a reserva de 16–20 jan e a diarista solicitada pela Juliana, no app/booking.
- **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
- **Backlog existente:** confirmação/liberação das reservas Airbnb 15–20 jan 2027 (entrada após 16h no 15/01) antes de 15/01; consultas Sthefany/Ana Laura/Fernanda/Denise respondidas no app; AMM e Mariana apenas roteamento.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 24h = 528 msgs / 427 threads / 13 candidatas / 0 erros (2 páginas, token vazio); 2h = 18 / 15 / 1 página; 1h = 12 / 11 / 1 página; `1h ⊆ 2h ⊆ 24h` com `missing_in_1h_in_2h=0` e `missing_in_2h_in_24h=0`.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == cba985a67a204d8af79c95d2d1c4776444e2e464` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == cba985a67a204d8af79c95d2d1c4776444e2e464` (concorrente sanity em 22:00Z).

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail paginado até token vazio, slices incrementais verificados como subconjuntos do 24h, triagem por remetente real e assunto (não por domínio de automação) e classificação de propriedade da thread (Kleber vs Carlos vs app).
- Melhor: separar "thread com qualquer mensagem externa" de "thread cuja última mensagem é externa" — isso diferenciou as 8 novas candidatas fechadas por reply interna das 5 anteriores abertas/acks, e identificou as três notificações app-mediated do Airbnb como ações no app, não respostas por e-mail.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; o campo `date` da listagem carrega offset do remetente, então a ordenação por mensagem foi feita no header `Date` da thread.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.
