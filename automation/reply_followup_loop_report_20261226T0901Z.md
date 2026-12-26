# Reply-followup loop — 2026-12-26T0901Z

Status: concluído. Loop com 0 sinais de ledger; varredura Gmail incremental de 1h (08:01Z–09:01Z) com 0 respostas inbound de terceiros; 0 envios manuais.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T09:01:06.573198+00:00",
  "run_id": "20261226-090106",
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

Conta: `kleber@ziontechgroup.com`. Janela incremental `newer_than:1h` (08:01Z–09:01Z), sem `--all`, `--max 400` com `--page` até `nextPageToken` vazio (rc 0, 1 página, 12 mensagens, sem truncamento). A varredura completa de 24h do ciclo 0801Z tinha 618 mensagens em 2 páginas e 35 threads candidatas; esta janela só acrescentou as 12 abaixo.

| Thread | Remetente | Última (-03) | Classificação |
|---|---|---|---|
| `1a2b1633bde3c098` | Kleber (SENT) | 05:06:40 | Novo outbound para `comercial@flexsmart.com.br` (Flex Smart), 1 mensagem. Sem resposta. |
| `1a2b16340272670c` | Kleber (SENT) | 05:06:41 | Novo outbound para `contato@arpasistemas.com.br` (Arpa), 1 mensagem. Sem resposta. |
| `1a2b16346b385952` | Kleber (SENT) | 05:06:43 | Novo outbound para `contato@h2j.com.br` (H2J), 1 mensagem. Sem resposta. |
| `1a2b1688d0331b4f` | Carlos | 05:12:25 | Saída do Carlos para `compras@institutopatris.org.br` (Dispensa 89/2026), CC commercial@. Não é reply; segue com Carlos/Procurement. |
| `1a2b16fe40568c9a` | Carlos | 05:20:28 | Saída do Carlos para `compras@faped.org.br` (FAPED, cotações 87738/2026 e 88826/2026), CC commercial@. Não é reply. |
| `1a2b16fddbb85e06` | `kilo-code-bot[bot]` | 05:20:27 | CI GitHub — PR #98 (sports reference map), notificação automática. Não pede resposta. |
| `1a2b175cb53f8bcd` | `kilo-code-bot[bot]` | 05:26:55 | CI GitHub — PR #98 (homepage copy), notificação automática. Não pede resposta. |
| `1a2b17edd127a78f` | Carlos | 05:36:49 | Saída do Carlos para `licitacoes@crc-ce.org.br` (CRCCE Dispensa 030/2026), CC commercial@. Não é reply. |
| `1a2a163598da9514` | Mail Delivery Subsystem | 05:38:58 | Bounce de falha na thread Aletech (última mensagem do Kleber: 22/12 17:32:52Z). Higiene de lista/retry posterior; não é reply. |
| `1a2b18a69da71b74` | `kilo-code-bot[bot]` | 05:49:27 | CI GitHub — PR #74 (legal reference map), notificação automática. Não pede resposta. |
| `1a2ada40a97642be` | `noreply@tm.openai.com` | 05:41:52 | Digest automatizado de tarefas (26 mensagens na thread). Não é reply e não pede resposta do Kleber. |
| `1a2b18efaf022f24` | `kilo-code-bot[bot]` | 05:54:26 | CI GitHub — PR #74 (spotlight links), notificação automática. Não pede resposta. |

Distribuição das 12: 3 `SENT` do Kleber, 3 saídas do Carlos para fornecedores, 4 notificações GitHub, 1 digest OpenAI e 1 bounce. **0 mensagens de resposta inbound de terceiros** (nenhum remetente externo humano escrevendo para Kleber/Carlos).

As três saídas do Kleber em 08:06Z (H2J, Arpa, Flex Smart) e as três do Carlos (Instituto Patris, FAPED, CRCCE) são novas conversas de 1 mensagem, fora dos três ledgers; não são replies e não geram sinal no loop.

## Backlog

Sem itens novos; o backlog permanece o do ciclo 0801Z:

- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente.
- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. A última mensagem é a nota interna do Carlos. Sem nova ação.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **SimTax** (`1a2afc81ce263b1e`): ausência/automática de férias (21/12–03/01/2027). Não responder agora; reavaliar após 04/01/2027 se houver nova demanda.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z. Encerrada.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Bounces**: 15 msgs / 13 threads históricas, todas envios outbound antigos (inválidos, temporários, cota, mal configurado, bloqueado). Higiene de lista/retry posterior; nenhum item comercial novo.
- **Novas saídas de 08:06–08:54Z** (não backlog de reply): H2J, Arpa, Flex Smart (Kleber) e Instituto Patris, FAPED, CRCCE (Carlos). Sem resposta ainda; acompanhar no próximo ciclo.

## Ações manuais

- **Nenhum envio.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`) e a triagem de Gmail não encontrou inbound humano novo. O ledger de CEO não foi appendado: continua com 21 linhas e SHA `b4988c96…fdb6`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 21 linhas / SHA `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6` antes e depois; `git diff` vazio (sem append).
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: janela 1h = 12 msgs / 12 threads / 1 página / `nextPageToken` vazio; 0 inbound humano externo. Varredura 24h anterior (0801Z) = 618 msgs / 2 páginas / token vazio.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); o relatório é o único artefato novo commitado; `__pycache__`/arquivos `.gmail_*` não rastreados pré-existentes, não adicionados.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`). HEAD antes do commit `394f7f599a` (sync sanity 0900Z de job concorrente, ainda não no push).

## Post-mortem

- O que funcionou: a janela incremental de 1h paginada com token esgotado cobre exatamente o intervalo 08:01Z–09:01Z e mostra 0 respostas inbound de terceiros; a comparação contra a varredura completa de 24h (618 msgs) manteve a triagem sem regredir. O loop rodou limpo, sem append e sem erro.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Se o loop for manter-se sem esse par, vale documentar no próprio script que `0` é "ledger sem sinais", não "sem respostas". Além disso, seis saídas novas (3 Kleber + 3 Carlos) em ~50 min indicam outro job de envio ativo; ele não aparece nos ledgers do reply-followup e vale confirmar que está registrado em outro ledger antes do próximo ciclo.

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T0901Z.md`
- Commit: `chore(reply-followup): report 20261226T0901Z (0 loop signals, Gmail 1h scan, 0 external inbound, no sends)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T0901Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.