# Reply-followup loop — 2026-12-26T1506Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 3h/24h; 0 envios manuais; ledgers inalterados.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T15:01:55.816061+00:00",
  "run_id": "20261226-150155",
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
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z (`sent`, SimTax) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z (`sent`) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_manual_send`, `draft_ceo_reply`, `analysis_only` ou `sent` de envios anteriores — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janelas de cobertura

- **24h** (`newer_than:24h`), paginado com `--max 400` e `--page` até `nextPageToken` vazio: **625 mensagens / 2 páginas (400 + 225) / 625 únicos**. O relatório de 14:00Z havia contado 647/521/19 com a janela iniciada em 14:00Z; a janela deslocou 1h (agora começa 15:03Z), então a diferença é de recorte, não de perda. Reconciliação por ids: `3h-not-24h = 0` e `24h-not-3h = 576`, confirmando que o slice de 3h está contido no 24h e sem truncamento.
- **3h** (`newer_than:3h`): 49 mensagens / 47 threads, todas recuperadas com `threads get` e ordenadas por `internalDate`.
- **1h** (`newer_than:1h`): 8 mensagens / 8 threads, token vazio.
- **2h** (`newer_than:2h`): 19 mensagens / 19 threads, token vazio.

### Classificação das 47 threads de 3h

- **36 time-owned**: prospecção fria do Carlos (12:13–15:01Z), uma thread FoxTI do Carlos (última 13:33:39Z) e demais fios internos. Não são respostas do Kleber.
- **8 automáticos/notificações**: GitHub (`notifications@github.com`, `kilo-code-bot[bot]`), LinkedIn Job Alerts, Google Play e 2 Google Calendar. Ignorar.
- **3 externos**:
  - `1a2ae004865ad391` — AMM Solutions, último 26/12 09:33 -03 (12:33:13Z), Armando Mouaness, TO `carlos@`, Kleber em Cc. Fio do Carlos/Commercial; rotear, não responder como Kleber.
  - `1a2ada40a97642be` — atualização de tarefa do ChatGPT (13:30:43Z), automação de ops. Ignorar.
  - `1a2b27063afb7fff` — indicação automática de onboarding HPE (13:00:37Z). Não é reply; registrar como lead de parceria para o comercial, se fizer sentido.

**Nenhum inbound humano do Kleber com ação clara entre 14:00Z e 15:03Z.** O último externo relevante é o AMM de 12:33:13Z, já roteado a Carlos/Commercial. As 19 candidatas do relatório de 14:00Z continuam válidas (3 DSN, 2 Google Calendar, 1 pagamento Airbnb, 4 consultas Airbnb app-side, 2 threads Airbnb existentes, 1 lembrete de check-in, 1 review, 2 internos Mariana/Carlos, 2 TikTok, 1 AMM); nenhuma ganhou resposta nova do Kleber/Carlos que a feche.

### Bounces / DSN (higiene, não reply)

3 threads `Delivery Status Notification (Failure)` de `mailer-daemon@googlemail.com`: `1a2ada54cb465241` (contato@comandosvr.com.br, 550 address not found), `1a2b002ad5146810` (contato@nexfar.com.br, address not found) e `1a2b046a88eccf39` (comercial@novisistemas.com.br, address not found). Classificar como invalid/blocked/misconfigured/temporary e tratar como higiene de lista ou retry posterior; nunca como reply.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (ciclo anterior):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira. Registrar o gap, não duplicar envio.
- **Roteamento para terceiros:** AMM → Carlos/Commercial; Mariana/FGV e Mariana/Leonard → Carlos/SDM; 4 consultas Airbnb → app/booking; Denise → duplicata de Juliana; 3 DSN → higiene/retry posterior.

## Backlog / roteiro

- **AMM Solutions** (`1a2ae004865ad391`): último inbound 26/12 09:33 -03 (12:33:13Z) TO `carlos@`, Kleber em Cc; Kleber respondeu 02:11:30Z e Carlos 02:30:36Z; Carlos respondeu 13:33:39Z. Fio atual do Carlos; rotear a Carlos/Commercial. Sem envio do Kleber.
- **FGV / Mariana Pimentel** (`1a2add56aa0645f7`): fio interno Carlos/Mariana, última 25/12 21:03:32Z ("Favor manter essas respostas apenas internamente"). Kleber não é dono; rotear a Carlos/SDM.
- **Leonard Fuchs / Mariana** (`1a2adb40a90a6acb`): fio interno Carlos/Mariana/Leonard, última 25/12 21:02:47Z ("Favor não fazer o envio de e-mail ao técnico"). Kleber não é participante; rotear a Carlos/SDM.
- **Airbnb — Casa com 5 suítes / Juliana** (`1a2a87ddd9b9d865`): última mensagem 25/12 21:48:41Z "Okkkk / Obrigada"; hóspede pediu confirmação de entrada no dia 15/01 após 16:00 e liberação da data na plataforma. Resposta/liberação deve ser feita no app do Airbnb; e-mail é notificação. Verificar antes de 15/01.
- **Airbnb / Sthefany** (`1a2ae2d05e87a098`): consulta inicial 25/12 14:08:34Z — "a casa é pé na areia? quantos metros da praia?". Pergunta factual; precisa de dado/dados da propriedade ou verificação antes de responder. Resposta no app do Airbnb; sem preço/estoque/reserva.
- **Airbnb / Denise** (`1a2aeebb3e82030f`): consulta 25/12 20:36:50Z — irmã de Juliana, mesma possibilidade de entrada no dia 15 após 16h. `duplicate_thread` da thread Juliana/5 suítes; não reenviar, incorporar ao backlog de Juliana.
- **Airbnb / Fernanda** (`1a2af30c91d75b17`): consulta 25/12 21:52:18Z — "dentro do condomínio de Riviera? tem serviço de praia? a piscina é aquecida?". Pergunta factual; precisar de dado/dados da propriedade ou verificação antes de responder. Resposta no app; sem compromisso.
- **Airbnb / Ana Laura Canale** (`1a2af8ad934159e8`): consulta 25/12 23:30:40Z — "acréscimo de valor para 20 pessoas?". Pergunta comercial; cotação pendente, sem preço sem aprovação. Resposta no app; sem reserva/despacho/aprovação.
- **Fechados por resposta do Kleber/Carlos (não reabertos):** FoxTI (`1a2a6a6c36d29f9e`), SimTax (`1a2afc81ce263b1e`), Ameta (`1a2aee384827db38`), Rohan (`1a2b0a98e0a7d7ea`, gap do 2º envio), FL Tecnologia (`1a2af2a0e52b9b6a`), LogBrew (`1a2ad709c2cb6724`), BTX (`1a264691f3666abc`), Otto's (`1a2aac8844821afc`), Bianco (`1a2a90b77a475113`). Sem ação imediata.
- **Notificações/marketing/bounce:** Google Calendar checkpoint/cadência, LinkedIn Job Alerts, GitHub notifications, Google Play, TikTok Daniel/iskey, 3 DSN. Ignorar/higiene.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 24h = 625 msgs / 2 páginas / token vazio; 3h = 49 msgs / 47 threads todas lidas; 1h = 8; 2h = 19; `3h-not-24h = 0`.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `__pycache__`/arquivos `.gmail_*`/relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail sem inbound novo do Kleber, loop sem erro.
- Melhor: separar o 24h anterior (647) do novo (625) e explicar o deslocamento de janela; `3h-not-24h = 0` prova que o slice não se perdeu.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16; relatórios por disparo acumulam sem poda; `pyc` rastreado e modificado por runs.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.