# Reply-followup loop — 2026-12-26T0801Z

Status: concluído. Loop com 0 sinais de ledger; varredura Gmail incremental (1h, pós-a varredura completa de 24h) com 0 mensagens humanas externas; 0 envios manuais.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T08:00:58.675922+00:00",
  "run_id": "20261226-080058",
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

Conta: `kleber@ziontechgroup.com`. Janela incremental `newer_than:1h` após a varredura completa de 24h do ciclo 0600Z, sem `--all`, `--max 400` com `--page` até `nextPageToken` vazio (rc 0, 1 página, sem truncamento).

| Janela | Msgs | Kleber SENT | Internas (`@ziontechgroup.com`) | Automáticas | Externas |
|---|---:|---:|---:|---:|---:|
| `newer_than:1h` (07:00Z–08:01Z) | 20 | 11 | 3 | 6 | 0 |

Distribuição das 20 mensagens: 11 `SENT` do Kleber (2 de outreach em 07:58–07:59Z + 9 anteriores), 3 internas do Carlos (`INTERNO | Alto Paraíso/GO DE 52/2026…`, `INTERNO | …`), 6 automáticas (2 GitHub `kilo-code-bot` em PR #1054 e #1055 + 2 task updates da OpenAI + 2 outros). Não houve mensagem externa humana a ler por thread.

O ciclo 0600Z já fez a varredura completa de 24h: 618 mensagens em 2 páginas (400 + 218), token vazio, 414 `INBOX`, 205 `SENT`, 224 internas não-SENT; 35 threads candidatas reais (8 de negócio + Rohan/recrutamento + bounces/marketing), todas lidas e encerradas sem inbound humano novo. Esta janela não trouxe nenhuma mensagem externa humana nova.

### Threads externas na janela (sem ação)

| Thread | Remetente | Última (-03) | Classificação |
|---|---|---|---|
| `1a2b12a3b3bd5ced` | `kilo-code-bot[bot] <notifications@github.com>` | 04:04 | CI GitHub — PR #1054, "No Issues Found", não pede resposta. |
| `1a2b1544186e8179` | `kilo-code-bot[bot] <notifications@github.com>` | 04:50 | CI GitHub — PR #1055, "No Issues Found", não pede resposta. |
| `1a2ada40a97642be` | `noreply@tm.openai.com` (task update) | 04:53 | Digest automatizado de tarefas (25 mensagens), não é reply e não pede resposta do Kleber. |

O digest da OpenAI traz apenas observações operacionais (sem resposta por e-mail): Fundação Butantan AC 093/2026 (HOLD documental, validação de atestados por categoria), Alto Paraíso/GO DE 52/2026 (HOLD documental, prazo 30/12/2026 09h BRT), bounces confirmados (ARC Tecnologia, Estokar, Gruppy, Novi Sistemas) e pendências de decisão (Santa Maria/RS, MDHC/DF, FAIFCE, Pedro Gomes/MS). Nenhum deles exige reply imediato do Kleber; os de HOLD documental seguem com Carlos/Procurement.

## Backlog

Sem itens novos; o backlog permanece o do ciclo 0701Z:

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
- Gmail: janela 1h = 20 msgs / 19 threads / 1 página / `nextPageToken` vazio; 3 threads externas last-message, todas automáticas (2 GitHub + 1 OpenAI digest); 0 humanas. Varredura 24h anterior (0600Z) = 618 msgs / 2 páginas / token vazio.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); o relatório é o único artefato novo commitado; `__pycache__`/arquivos `.gmail_*` não rastreados pré-existentes, não adicionados.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`). HEAD antes do commit `37a93b4d71` (sync sanity 0800Z de job concorrente, ainda não no remoto); commits concorrentes já estavam no `HEAD` e são incluídos no push FF.

## Post-mortem

- O que funcionou: a janela incremental de 1h paginada com token esgotado confirmou que não há truncamento e que nenhuma mensagem humana entrou entre o ciclo 0701Z e este 0801Z; a comparação contra a varredura completa de 24h (618 msgs) manteve a triagem sem regredir. O loop rodou limpo, sem append e sem erro.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Se o loop for manter-se sem esse par, vale documentar no próprio script que `0` é "ledger sem sinais", não "sem respostas". Além disso, job concorrente de sanity commitou e não fez push durante este ciclo; o push FF incluiu esses commits, o que é aceitável, mas exige re-checar o remoto imediatamente antes do push para não empurrar tip estrangeiro.

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T0801Z.md`
- Commit: `chore(reply-followup): report 20261226T0801Z (0 loop signals, Gmail 1h scan, 0 external human, no sends)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T0801Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
