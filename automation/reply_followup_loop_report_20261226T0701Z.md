# Reply-followup loop — 2026-12-26T0701Z

Status: concluído. Loop com 0 sinais de ledger; varredura Gmail incremental (1h/2h) sem nenhuma mensagem externa; 0 envios manuais.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T07:01:19.293200+00:00",
  "run_id": "20261226-070119",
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

| Ledger | Linhas | SHA-256 | Último ts |
|---|---:|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 21 | `b4988c96…fdb6` | 2026-12-26T02:11:30Z (`sent`, AMM) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093…d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53…b97b6` | 2026-07-16T00:48:23Z (`last_status: sent`) |

Nenhum registro tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. O loop não appenda nada e os três ledgers ficaram byte-a-byte idênticos antes e depois. `grep -c followup_sent` permanece `0` nos três por design (sends manuais usam `status: sent`).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janelas incrementais após a varredura completa de 24h do ciclo 0600Z, paginadas com `--max 400` + `--page` até `nextPageToken` vazio (rc 0, sem truncamento):

| Janela | Msgs | Kleber SENT | Internas (`@ziontechgroup.com`) | Automáticas (GitHub CI / OpenAI task update) | Externas |
|---|---:|---:|---:|---:|---:|
| `newer_than:1h` | 14 | 11 | 1 | 2 | **0** |
| `newer_than:2h` | 39 | 24 | 10 | 5 | **0** |

Ambas as janelas retornaram 1 página e token vazio. A janela de 2h soma 25 mensagens em relação à de 1h (13 SENT, 9 internas, 3 automáticas). Filtros: `SENT`, self (`kleber@ziontechgroup.com`), internos (`@ziontechgroup.com`), GitHub/CI (`notifications@github.com`, `kilo-code-bot`), notificação automática de task da OpenAI (`noreply@tm.openai.com`), bounces, newsletters. Não houve mensagem externa não-automática a ler por thread; a listagem também não é cronológica e os `date` carregam o offset do remetente, mas não há o que ordenar.

O ciclo 0600Z já fez a varredura completa de 24h: 618 mensagens em 2 páginas (400 + 218), token vazio, 414 `INBOX`, 205 `SENT`, 224 internas não-SENT; 35 threads candidatas reais (8 de negócio + Rohan/recrutamento + bounces/marketing), todas lidas e encerradas sem inbound humano novo. Esta janela não trouxe nenhuma mensagem externa nova.

## Threads novas (sem ação)

| Thread | Remetente | Última (-03) | Classificação |
|---|---|---|---|
| `1a2b0fdc8519745d` | carlos@ziontechgroup.com | 03:15 | Interna — "Pedido de esclarecimento \| PE 35/2026 – Processo 508/2026 – Nobreaks"; não é do Kleber. Seguir com Carlos. |
| `1a2b10637427a1e9` | notifications@github.com | 03:25 | CI GitHub — não pede resposta. |
| `1a2b11bc477adef1` | notifications@github.com | 03:48 | CI GitHub — não pede resposta. |

As 11 mensagens Kleber SENT de 03:06–03:54 são envios de outreach (DBM, UAI, Sensio, RDR, Sabium, RTSys, UNIT, Softmar, LogoSystem + 2 mensagens internas/RFQ), não replies. As 25 mensagens adicionais da janela de 2h são 13 Kleber SENT (02:04–02:59), 9 internas do Carlos e 3 automáticas (3 GitHub + a task update da OpenAI). Nenhuma pede resposta do Kleber.

## Backlog

Sem itens novos; o backlog permanece o do ciclo 0600Z:

- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente.
- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. A última mensagem é a nota interna do Carlos. Sem nova ação.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **SimTax** (`1a2afc81ce263b1e`): ausência/automática de férias (21/12–03/01/2027). Não responder agora; reavaliar após 04/01/2027 se houver nova demanda.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z. Encerrada.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Bounces**: 15 msgs / 13 threads históricas, todas envios outbound antigos (inválidos, temporários, cota, mal configurado, bloqueado). Higiene de lista/retry posterior; nenhum item comercial novo.

## Ações manuais

- **Nenhum envio.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`) e a triagem de Gmail não encontrou inbound humano novo. O ledger de CEO não foi appendado: continua com 21 linhas e SHA `b4988c96…fdb6`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 21 linhas / SHA `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6` antes e depois; `git diff` vazio (sem append).
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: janela 1h = 14 msgs / 1 página / token vazio; janela 2h = 39 msgs / 1 página / token vazio; 0 externas. Varredura 24h anterior (0600Z) = 618 msgs / 2 páginas / token vazio.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); o relatório é o único artefato novo commitado; `__pycache__`/arquivos `.gmail_*` não rastreados pré-existentes, não adicionados.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`). HEAD antes do commit `68af51bb98` igual ao tip remoto; commits concorrentes de sanity (`63c74129b6`, `68af51bb98`) já estavam no remoto.

## Post-mortem

- O que funcionou: as janelas incrementais de 1h/2h paginadas com token esgotado confirmaram que não há truncamento e que nenhuma mensagem externa entrou desde o ciclo 0600Z; a comparação contra a varredura completa de 24h (618 msgs) manteve a triagem sem regredir.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Se o loop for manter-se sem esse par, vale documentar no próprio script que `0` é "ledger sem sinais", não "sem respostas".

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T0701Z.md`
- Commit: `chore(reply-followup): report 20261226T0701Z (0 loop signals, Gmail 1h/2h scan, 0 external, no sends)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T0701Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.