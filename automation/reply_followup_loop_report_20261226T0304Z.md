# Reply-followup loop — 2026-12-26T0304Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T03:01:37.679334+00:00",
  "run_id": "20261226-030137",
  "mode": "reply_followup",
  "reply_signals_found": 0,
  "send_attempted": 0,
  "send_succeeded": 0,
  "send_failed": 0,
  "selected": [],
  "errors": []
}
```

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e é cego ao Gmail. Portanto `reply_signals_found=0` é o resultado do ledger, **não** prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Por que 0 sinais no ledger

No momento do loop, `lead-crm/ceo_outreach_ledger.jsonl` tinha 21 linhas e SHA-256 `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6` (igual ao `HEAD` e ao working tree). O último registro era o envio manual do AMM em `2026-12-26T02:11:30Z` com `status: sent`; nenhum registro tinha status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. O loop não appenda nada e o ledger ficou byte-a-byte idêntico antes e depois.

| Ledger | Linhas | SHA-256 | Último ts | Diff |
|---|---:|---|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 21 | `b4988c96…fdb6` | 2026-12-26T02:11:30Z (`sent`, AMM) | vazio |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093…d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) | vazio |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53…0b97b6` | — (linha mais recente 2026-12-23T23:10:30Z) | vazio |

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h` paginada com `--max 400` + `--page`: **588 mensagens únicas em 2 páginas, `nextPageToken` vazio, rc 0** (sem truncamento; 2 páginas consumidas, token esgotado). A janela anterior (02:07Z) tinha 558; a diferença é o deslocamento da janela, não perda de mensagens. A listagem tem 447 threads.

Filtros: `SENT`, self (`kleber@ziontechgroup.com`), Carlos (`carlos@ziontechgroup.com`), automações/bounces (`notifications@github.com`, `noreply@tm.openai.com`, `mailer-daemon@…`, `no-reply@wincher.com`, Airbnb, LinkedIn, Duolingo, PlayStation, Xing, job alerts, newsletters, etc.), internos `commercial@`/`mariana.pimentel@`. Leitura por thread de cada remetente externo, com a última mensagem ordenada por `Date`/UTC (não pela ordem da listagem).

Distribuição das 588 mensagens:

| Categoria | Msgs | Natureza |
|---|---:|---|
| `kleber@ziontechgroup.com` (`SENT`) | 184 | enviados pelo Kleber |
| `carlos@ziontechgroup.com` | 192 | interno (Carlos) |
| externos humanos | 55 | 10 threads de resposta (tabela abaixo) + avisos eventuais |
| automações | 137 | GitHub/CI, OpenAI task updates, LinkedIn, Duolingo, PlayStation, Xing, job alerts, newsletters, etc. |
| bounces | 15 | `mailer-daemon` / entenda falhas de outbound antigo |
| internos outros (`commercial@`, `mariana.pimentel@`) | 5 | interno |

Resultado: **nenhum inbound humano novo que exigia ação** no período desde o ciclo 0212Z. Foram lidas **10 threads externas humanas** (todas as mensagens dos 10 remetentes externos) e **15 threads de bounce**. Thread por thread (última mensagem em UTC/offset original, remetente da última):

| Thread | Remetente externo | Última | Quem fechou / ação |
|---|---|---|---|
| `1a264691f3666abc` | BTX Systems (`systemsbtx@gmail.com`) | Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral) | Thread encerrada pelo Kleber; aguardando documento do cliente. Sem resposta do Kleber. |
| `1a2aac8844821afc` | Otto's (`contato@ottosti.com.br`) | Carlos 25/12 15:46:24Z | Thread do Carlos; Kleber não é o dono. Sem ação. |
| `1a2ad709c2cb6724` | LogBrew — Furkan Erday (`hello@logbrew.co`) | Kleber 25/12 18:51:47Z (avaliação com docs/sintéticos; sem integração/assinatura) | Encerrada pelo Kleber. Sem ação. |
| `1a2adb40a90a6acb` | Leonard Fuchs (`leonardofuchs@gmail.com`) | Mariana/Carlos (thread interna FGV, última 25/12 21:02:47Z) | Thread interna Carlos/Mariana/Leonardo; não é do Kleber. Seguir com Carlos/SDM. |
| `1a2ae004865ad391` | AMM Solutions — Armando Mouaness (`amohamed@ammsolutions.com.br`) | Carlos 25/12 23:30:00Z (nota interna: toda comunicação deve ser intermediada pela Zion) | Kleber respondeu 26/12 02:11:30Z (`1a2b01e11a42afc3`); a mensagem final é interna do Carlos, não reply externo. Sem nova ação do Kleber. |
| `1a2afc81ce263b1e` | SimTax — Rita Alves (`comercial@simtax.com.br`) | 26/12 00:37:40Z (férias 21/12–03/01/2027) | Automática/ausência. Não responder agora; reavaliar após 04/01/2027 se houver nova demanda. |
| `1a2af2a0e52b9b6a` | FL Tecnologia (`contato@fltecnologia.com`) | 25/12 21:45:03Z (resposta automática de caixa postal: "não há necessidade de responder") | Automática. Sem ação. |
| `1a2ae9de74716ecd` | Colorado Computer Techs (`coloradocomputertechs@gmail.com`) | 25/12 19:11:49Z (felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`) | Não é do Kleber. Sem ação. |
| `1a2ad20ad4928114` | Homer (`ajuda@homer.com.br`) | 25/12 12:15:28Z (marketing/password-reset com linha de agradecimento) | Prospecção/assinatura, não reply. Sem ação. |
| `1a2ace930c65e03b` | Geekflare (`hello@updates.geekflare.com`) | 25/12 11:14:52Z (newsletter "50% off… ends Dec 26") | Newsletter. Sem ação. |

Observação de ordem: a listagem do `gog` não é cronológica e os `date` vêm com o offset do remetente; a última mensagem foi determinada por `Date`/UTC em cada thread. Em `1a2adb40a90a6acb`, por exemplo, as mensagens internas de Mariana (21:02:47Z) são a última, depois das trocas com Leonardo.

Mensagens novas depois do ciclo 0212Z (36, a partir de 23:12 local): 18 do Carlos (interno), 11 do Kleber (`SENT`), 4 de atualizações de tarefas da OpenAI, 1 de bot do GitHub, 1 bounce do `mailer-daemon` e 1 do Wincher. **Nenhuma é inbound humano externo.**

## Ações manuais

- **Nenhum envio.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`) e a triagem de Gmail não encontrou inbound humano novo. O ledger de CEO não foi appendado: continua com 21 linhas e SHA `b4988c96…fdb6`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Backlog

- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente. Sem resposta do Kleber.
- **SimTax** (`1a2afc81ce263b1e`): resposta automática de férias (21/12–03/01/2027). Não responder agora; reavaliar após 04/01/2027 se houver nova demanda.
- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. A última mensagem é a nota interna do Carlos. Sem nova ação até o retorno.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z. Encerrada.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Homer** (`1a2ad20ad4928114`): e-mail de marketing/password-reset com linha de agradecimento; prospecção/assinatura, não reply. Sem ação.
- **Geekflare** (`1a2ace930c65e03b`): newsletter. Sem ação.

Bounces operacionais (15 threads, todos envios outbound antigos; nenhum reply): higiene de lista/retry posterior para os temporários; não responder por e-mail. Nenhum item comercial novo entrou no backlog por reply.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 21 linhas / SHA `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6` antes e depois; `git diff` vazio (sem append).
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; manual send é `status: sent`).
- Gmail: 588 mensagens / 2 páginas / `nextPageToken` vazio; 447 threads; 123 threads com mensagem externa não-Zion; 15 de bounce; 10 de resposta humana lidas; última mensagem de cada thread conferida por `Date`/UTC.
- `git status`: somente `outreach-send-log.jsonl` modificado (pré-existente, não tocado); o relatório é o único artefato novo; ledgers limpos.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit); `HEAD` 933305a61c antes do commit, igual ao tip remoto da branch.

## Post-mortem

Loop healthy e sem envios, como esperado no ledger. A varredura independente de 24h (2 páginas, token esgotado) e a leitura das 10 threads humanas mostraram **nenhum inbound humano novo** desde o ciclo 0212Z: as 36 mensagens do período são internas do Carlos/Kleber ou automações (OpenAI, GitHub, bounce, Wincher). O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só; a varredura manual é o que fecha a triagem e evita tratar 0 como ausência de respostas. Achados de processo: (a) o ledger de CEO segue sem append, o que é o resultado correto aqui — não há reply para processar; (b) `outreach_sent_history.jsonl` e `hot_followup_reply_ledger.jsonl` continuam com 1 e 11 linhas, sem diffs, indicando que só o ledger de CEO é appendado — gap de rastreabilidade menor, mas real; (c) o commit concorrente de sanity `933305a61c` já estava no `HEAD`/remote antes deste run, e o tip da branch foi conferido igual ao `HEAD` imediatamente antes do push. Nenhum envio é duplicado; o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T0304Z.md`
- Commit: `chore(reply-followup): report 20261226T0304Z (0 loop signals, Gmail 24h scan, 10 threads, no sends)` — inclui o report explícito.
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T0304Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.