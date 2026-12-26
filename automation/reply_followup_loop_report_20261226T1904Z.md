# Reply-followup loop — 2026-12-26T1904Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente 24h/2h/1h em 19:04Z; 0 envios; ledgers inalterados (SHA iguais ao ciclo de 18:08Z).

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T19:00:38.092558+00:00",
  "run_id": "20261226-190038",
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

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `draft_ceo_reply`, `analysis_only`, `sent` de envios anteriores ou `decision: no_reply` — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo. SHA dos três ledgers idênticos ao ciclo anterior (18:08Z).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela 24h = 25/12 19:00Z → 26/12 19:04Z (executada em 19:04Z), paginada com `--max 400` e `--page <token>` até `nextPageToken` vazio; threads lidas com `threads get -a <conta> <threadId>` e mensagens ordenadas pelo header `Date` em UTC.

### Cobertura

- **24h** (`newer_than:24h`): **587 mensagens / 2 páginas (400 + 187) / token vazio / 484 threads / 0 erros**.
- **2h** (`newer_than:2h`): **33 mensagens / 1 página / 0 erros**.
- **1h** (`newer_than:1h`): **18 mensagens / 1 página / 0 erros**.
- Reconciliação com o scan de 18:08Z (608 mensagens / 499 threads / 6 candidatos): **571 ids em comum, 37 fora** (25/12 18:08–19:00Z, recorte da janela deslizante), **16 dentro** (26/12 18:08–19:00Z), **diferença simétrica 53**. Não é truncamento: as duas páginas do 24h foram lidas até token vazio.
- 1h/2h atuais são subconjuntos do 24h (`missing_in_24h = 0`); os 1h/2h do scan anterior também estão no 24h atual.
- Agregado: **330 threads no total, 25 remetentes externos distintos, 115 threads com mensagem externa não-SENT**. Demais notificações automáticas (GitHub 100 msgs/76 threads, calendário, Google Play, HPE, LinkedIn, Xing, Gate, Wincher, x.ai, TikTok, Samsung) sem ação.

### Classificação das threads

**Última mensagem externa não automática:**

1. **Colorado Computer Techs** (`1a2ae9de74716ecd`, 1 msg, 25/12 19:11:49Z) — "Happy Holidays" de agradecimento, sem pergunta → sem ação.
2. **Fidelidade** (`1a2af082f1543391`, 1 msg, 25/12 21:07:58Z) — newsletter de marketing, corpo vazio → sem ação.
3. **AMM Solutions / Armando** (`1a2ae004865ad391`, 5 msgs, última 26/12 12:33:13Z ack após Carlos 02:30:36Z) — thread do Carlos, Kleber só em Cc; fechada; rotear a Carlos/Commercial.
4. **CajamarTec / Marcos** (`1a2b27876ef2bfe7`, 8 msgs, última 26/12 19:01:26Z ack após Carlos 18:49:36Z) — thread do Carlos, fechada; sem ação do Kleber.
5. **FL Tecnologia** (`1a2af2a0e52b9b6a`, 2 msgs, 25/12 21:45:03Z) — auto-resposta "mensagem gerada automaticamente pela caixa postal" a envio do Kleber; não é reply humano → sem ação.
6. **Airbnb (6 threads):** Ana Laura (`1a2af8ad934159e8`), Fernanda (`1a2af30c91d75b17`) e Denise (`1a2aeebb3e82030f`) — consultas de hóspede; Melina (`1a2afb93b9205428`) — prompt de comentário; check-ins (`1a2aeb804f17cbdf`) — lembrete; express/Juliana (`1a2a87ddd9b9d865`, 6 msgs, última 26/12 15:33:23Z "Ok" da Denise) — conversa app-mediated. As notificações automáticas não trazem o corpo da mensagem do hóspede; responder/liberar no app/booking. O backlog anterior registra as consultas como respondidas no app; não reenviar por e-mail.
7. **OpenAI (2 threads):** task update (`1a2ada40a97642be`, 36 msgs, última 26/12 19:00:56Z) — digest "[Task Update] Zion | Novas respostas e pedidos de atendimento", triagem de CI interna; e renovação ChatGPT (`1a2b35cb298919c5`, 1 msg) — marketing. Sem ação.

**Inbound externo, mas última mensagem interna/outbound do Kleber/Carlos:**

8. **Mariana/Leonard** (`1a2adb40a90a6acb`, 11 msgs, última 25/12 21:02:47Z interna Mariana "Pode desconsiderar esse e-mail") — thread interna para Carlos/SDM; Kleber não é participante; rotear.
9. **Mariana/Candelária** (`1a2add56aa0645f7`, 3 msgs, última 25/12 21:03:32Z interna "Favor manter essas respostas apenas internamente") — rotear a Carlos/SDM.
10. **SimTax** (`1a2afc81ce263b1e`, 3 msgs, última Kleber 26/12 11:14:40Z) — fechada pelo ack de férias de Rita; sem ação.
11. **Rohan** (`1a2b0a98e0a7d7ea`, 6 msgs, última Kleber 26/12 10:02:46Z) — fechada; **gap de ledger**: a segunda mensagem do Kleber (10:02:46Z) não está registrada (a primeira, 10:02:35Z, está como `1a2b1cd5b70ca772`); registrar o gap, não duplicar envio.
12. **AMETA/Jan** (`1a2aee384827db38`, 3 msgs, última Kleber 11:07:12Z) — fechada pelo Kleber; sem ação.
13. **FoxTI thread 1** (`1a2a6a6c36d29f9e`, 5 msgs, última Carlos 11:33:13Z) — thread do Carlos; fechada; sem ação do Kleber.
14. **FoxTI thread 2** (`1a2ae7a57f5117ea`, 3 msgs, última Carlos 13:33:39Z) — thread do Carlos; fechada; sem ação do Kleber.

São **20 grupos de threads triados** (12 não-Airbnb/OpenAI + 6 Airbnb + 2 OpenAI) e **7 bounces** separados abaixo. Dos 115, 76 são notificações GitHub, 7 bounces, 6 Airbnb, 2 OpenAI e 12 de negócio/interno/auto-resposta; o restante são outras notificações automáticas (calendário 3, Google Play 1, HPE 1, LinkedIn 2, Xing 1, Gate 1, Wincher 1, x.ai 1, TikTok 2, Samsung 1 e demais), sem ação.

### Bounces (higiene, não respostas)

| Domínio | Status | Classificação |
|---|---|---|
| aletech.org | 4.4.1 | temporário (conexão) |
| arctecnologia.com | 5.1.2 | inválido (NXDOMAIN) |
| novisistemas.com.br | 5.1.1 | inválido (usuário inexistente) |
| gruppy.com.br | 5.4.1 | mal configurado/bloqueado (access denied) |
| estokar.com.br | 5.7.1 | bloqueado (relay access denied) |
| nexfar.com.br | 5.1.3 | inválido (caixa inexistente) |
| biofibra.com.br | 4.7.1 | temporário (caixa cheia) |

Tratar como higiene de lista; não são respostas. Retry posterior apenas para 4.4.1/4.7.1 se houver novas tentativas legitimadas.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (pré-existente):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio. O relatório de 18:08Z já registrava o mesmo gap.
- **Roteamento para terceiros:** AMM → Carlos/Commercial; Mariana/Leonard e Mariana/Candelária → Carlos/SDM; Airbnb → app/booking; Colorado/Fidelidade/FL/OpenAI → sem ação/ignorar.
- **Backlog:** nenhum item novo. O backlog existente segue: confirmação/liberação das reservas Airbnb 15–20 jan 2027 (entrada após 16h no 15/01) antes de 15/01; consultas Airbnb Sthefany/Ana Laura/Fernanda/Denise respondidas no app; AMM e Mariana apenas roteamento. O ack de CajamarTec às 19:01:26Z fecha a thread pelo Carlos; não vira item novo.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 24h = 587 msgs / 2 páginas / token vazio / 484 threads; 2h = 33 / 1 página; 1h = 18 / 1 página; subsets por id e reconciliação 18:08Z (571/37/16/53) como acima; 20 grupos de threads triados + 7 bounces; 0 envios.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == 7d5577a2a3` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 7d5577a2a3` (concorrente sanity em 19:02Z).

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail paginado até token vazio, slices incrementais verificados como subconjuntos do 24h, triagem por remetente real e assunto (não por domínio de automação), reconciliação de janela deslizante por ids e ordenação por `Date` em UTC.
- Melhor: separar Airbnb/OpenAI/bounces de replies humanos e manter o gap de ledger do Rohan registrado em vez de duplicar envio.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; o gap da segunda mensagem do Rohan permanece no ledger.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.
