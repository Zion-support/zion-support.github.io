# Reply-followup loop — 2026-12-26T1000Z

Status: concluído. Loop com 0 sinais de ledger; varredura Gmail independente de 1h (09:00:57Z–10:00:57Z) com 1 inbound humano externo (Rohan Krishna, candidato); 1 envio manual de ack; ledger de CEO 21 → 22 linhas; push FF, sem amend/force.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T10:00:57.807776+00:00",
  "run_id": "20261226-100057",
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
| `lead-crm/ceo_outreach_ledger.jsonl` | 21 antes / 22 depois | `b4988c96…fdb6` antes / `70ce4c35…079` depois | 2026-12-26T10:02:35Z (`sent`, Rohan) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093…d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53…b97b6` | 2026-07-16T00:48:23Z (`last_status: sent`) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. O loop não appenda nada; o único append foi o envio manual de Rohan, feito depois do loop, na triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela incremental `newer_than:1h` (09:00:57Z–10:00:57Z), sem `--all`, `--max 400` com `--page` até `nextPageToken` vazio (rc 0, 1 página, 41 mensagens / 32 threads, sem truncamento). A varredura completa de 24h do ciclo 0801Z tinha 618 mensagens em 2 páginas; esta janela só acrescentou as 41 abaixo.

| Thread | Remetente | Última (-03) | Classificação |
|---|---|---|---|
| `1a2b1965ab049bd5` | `kilo-code-bot[bot]` | 06:02:29 | CI GitHub — PR #1060 (Batch 74 CX interlinks), notificação automática. Não pede resposta. |
| `1a2b1a92801eb3d2` | `kilo-code-bot[bot]` | 06:23:02 | CI GitHub — PR #1061 (Batch 74 CX clicáveis), notificação automática. Não pede resposta. |
| `1a2b1c0f3e20366d` | `kilo-code-bot[bot]` | 06:49:05 | CI GitHub — PR #1062 (Batch 99 logistics links), 1 issue não bloqueante. Notificação automática. Não pede resposta. |
| `1a2b0a98e0a7d7ea` | Rohan Krishna | 06:58:39 | Candidato a vaga de estágio/júnior (2027 batch). Inbound novo depois do reply do Kleber; triagem manual. |

Distribuição das 41 mensagens: saídas do Kleber/Carlos, notificações GitHub, digest automatizado, bounces e o fio de Rohan. **1 mensagem de resposta inbound humano externo** (Rohan, 09:58:39Z), além das duas respostas de Rohan em 09:55:08Z que completam o mesmo fio. O Kleber já havia respondido o fio às 09:28:44Z; Rohan retornou com os detalhes pedidos (graduação ~abril–maio de 2027, estágio remoto imediato, tempo integral de fevereiro de 2027, preferência por remoto). Não há decisão comercial/pendente de telefone.

O fio Rohan foi lido por `gog gmail threads get -a kleber@ziontechgroup.com 1a2b0a98e0a7d7ea -j`: 4 mensagens antes do envio, última de Rohan às 09:58:39Z. O reply do Kleber às 09:28:44Z não estava no ledger, mas está no thread; a triagem reconcile outbound com inbound no mesmo fio.

## Ação manual

- **Envio realizado:** reply para `rayavarapurohan2006@gmail.com`, CC `commercial@ziontechgroup.com`, assunto `Re: Fresher software engineer, 2027 batch`, thread `1a2b0a98e0a7d7ea`, message id `1a2b1cd5b70ca772`.
- Conteúdo: agradeceu os detalhes, confirmou que o perfil ficou em arquivo (graduação ~abril–maio/2027, estágio remoto imediato, tempo integral de fevereiro/2027, preferência remota), informou que não há vaga confirmada do batch 2027 no momento e que o perfil será mantido para oportunidades futuras; sem termos comerciais, sem reserva, sem despacho, sem aprovação.
- Verificação por `gog gmail threads get -a kleber@ziontechgroup.com 1a2b0a98e0a7d7ea -j` após o envio: 5 mensagens, última `1a2b1cd5b70ca772`, de Kleber; `To: rayavarapurohan2006@gmail.com`; `Cc: commercial@ziontechgroup.com`; `In-Reply-To` e `References` presentes; data 2026-12-26 05:02:35 -0500 (10:02:35Z).
- O envio ocorreu depois da janela de scan; a próxima janela de 1h vai ver a mensagem como `SENT`, não como inbound.

## Ledger de CEO (append manual)

- Antes: 21 linhas / SHA `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6`.
- Depois: 22 linhas / SHA `70ce4c352f742ed8890466862f7b2e09fdbb2960b06b58d1bb75e46bbc123079`.
- `git diff -- lead-crm/ceo_outreach_ledger.jsonl`: exatamente `1 insertion(+)`; CRLF preservado na linha nova; sem outras linhas alteradas.
- Linha appended: `ts=2026-12-26T10:02:35+00:00`, `to=rayavarapurohan2006@gmail.com`, `cc=["commercial@ziontechgroup.com"]`, `subject="Re: Fresher software engineer, 2027 batch"`, `thread_id=1a2b0a98e0a7d7ea`, `message_id=1a2b1cd5b70ca772`, `status=sent`, `purpose=reply_rohan_fresher_availability_received`, `trigger=inbound_reply`, `source=gog_gmail`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Backlog

- **Rohan Krishna** (`1a2b0a98e0a7d7ea`): respondido 26/12 10:02:35Z; aguardando evento futuro de vaga 2027. Sem ação imediata; thread encerrada pelo ack.
- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente.
- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. A última mensagem é a nota interna do Carlos. Sem nova ação.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **SimTax** (`1a2afc81ce263b1e`): ausência/automática de férias (21/12–03/01/2027). Não responder agora; reavaliar após 04/01/2027 se houver nova demanda.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z. Encerrada.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Bounces**: 15 msgs / 13 threads históricas, todos envios outbound antigos (inválidos, temporários, cota, mal configurado, bloqueado). Higiene de lista/retry posterior; nenhum item comercial novo.
- **Novas saídas novas** (não backlog de reply): H2J, Arpa e Flex Smart (Kleber) e Instituto Patris, FAPED e CRCCE (Carlos), na janela 08:06–08:54Z do ciclo 0901Z. Sem resposta ainda; acompanhar no próximo ciclo.
- **Notificações GitHub PR #1060/#1061/#1062**: automáticas, não são backlog; o PR #1062 tem 1 issue não bloqueante para revisão de merge, fora do escopo do reply-followup.

## Ações manuais

- **1 envio:** reply de ack para Rohan (recrutamento, não relação comercial). O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); o envio foi da triagem manual.
- Ledger de CEO appendado: 21 → 22 linhas, SHA `b4988c96…fdb6` → `70ce4c35…079`, diff 1 insertion(+).
- `grep -c followup_sent` permanece `0` nos três ledgers por design.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 22 linhas / SHA `70ce4c352f742ed8890466862f7b2e09fdbb2960b06b58d1bb75e46bbc123079`; diff exatamente `1 insertion(+)`; CRLF preservado.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: janela 1h = 41 msgs / 32 threads / 1 página / `nextPageToken` vazio; 4 threads external-last (3 GitHub bots + Rohan); 1 envio manual verificado (message id `1a2b1cd5b70ca772`, thread com 5 mensagens, headers de reply presentes).
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `__pycache__`/arquivos `.gmail_*` não rastreados pré-existentes, não adicionados; relatório e ledger são os únicos artefatos novos/alterados commitados.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`). HEAD antes do commit `611e48feab` (sync sanity 1000Z de job concorrente, igual ao tip remoto).

## Post-mortem

- O que funcionou: a janela incremental de 1h paginada com token esgotado cobre exatamente 09:00:57Z–10:00:57Z e capturou o inbound novo de Rohan que o ledger não conhece; a leitura do thread reconcile o reply do Kleber às 09:28:44Z com as duas respostas de Rohan e evitou tratá-las como fio novo. O append do ledger com CRLF e diff 1 insertion confirmou que não houve reescrito acidental.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Também: o envio manual aconteceu após o scan, então a próxima janela deve lê-lo como `SENT` e não como inbound; vale registrar isso no próprio relatório de fechamento. O PR #1062 tem 1 issue não bloqueante que fica fora do escopo e pode ir para o fluxo de code review, não para o reply-followup.

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.
- GAP: o fio Rohan era recrutamento, não comercial; a triagem manual ainda assim respondeu por ack de perfil. Se o critério for só comercial, a próxima rodada deve classificar candidatos como backlog sem reply — mas aqui o inbound era claro e sem decisão pendente, então o ack foi apropriado.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T1000Z.md`
- Commit: `chore(reply-followup): report 20261226T1000Z (0 loop signals, Gmail 1h scan, 1 external inbound Rohan, 1 manual send, ledger 21->22)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T1000Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.