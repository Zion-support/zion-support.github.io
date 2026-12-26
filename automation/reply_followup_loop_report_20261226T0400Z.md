# Reply-followup loop — 2026-12-26T0400Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T04:00:34.851505+00:00",
  "run_id": "20261226-040034",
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

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h` paginada com `--max 400` + `--page`: **609 mensagens em 2 páginas, `nextPageToken` vazio, rc 0** (sem truncamento; 2 páginas consumidas, token esgotado). A listagem tem **470 threads**.

Filtros: `SENT`, self (`kleber@ziontechgroup.com`), Carlos (`carlos@ziontechgroup.com`), Mariana (`mariana.pimentel@`), `commercial@`, `ana.martinez@`; bounces (`mailer-daemon`, `Delivery Status Notification`, `Undelivered Mail Returned`); notificações de calendário; e automações confirmadas por headers (`Precedence: bulk`, `List-Unsubscribe`, `Return-Path: bounces+…@emailmkt.…`, domínios de newsletter/job alert/alerta de licitação). Leitura por thread de cada remetente externo, com a última mensagem ordenada por `Date`/UTC (não pela ordem da listagem).

Distribuição das 609 mensagens:

| Categoria | Msgs | Natureza |
|---|---:|---|
| `kleber@ziontechgroup.com` (`SENT`) | 199 | enviados pelo Kleber |
| internos (`carlos@` 201, `mariana.pimentel@`/`commercial@` 5) | 206 | internos |
| automações/marketing | 176 | GitHub/CI, Airbnb, LinkedIn, Duolingo, PlayStation, Xing, job alerts, newsletters, alertas de licitação, lembretes de parceiro |
| bounces | 15 | `mailer-daemon` / falhas de outbound antigo (13 threads) |
| notificações de calendário | 2 | automações internas |
| **humanos externos** | **11** | **8 threads** (tabela abaixo) |

Resultado: **nenhum inbound humano novo sem resposta** no período. Foram lidas **8 threads humanas** (todas as mensagens dos remetentes externos) e **13 threads de bounce**; as demais threads externas são avisos automáticos/assíncronos.

Thread por thread (última mensagem em UTC/offset original, remetente da última):

| Thread | Remetente externo | Última | Quem fechou / ação |
|---|---|---|---|
| `1a264691f3666abc` | BTX Systems (`systemsbtx@gmail.com`) | Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral da Receita) | Thread encerrada pelo Kleber; aguardando documento do cliente. Sem resposta nova. |
| `1a2aac8844821afc` | Otto's (`contato@ottosti.com.br`) | Carlos 25/12 15:46:24Z | Thread do Carlos; Kleber não é o dono. Sem ação. |
| `1a2ad709c2cb6724` | LogBrew — Furkan Erday (`hello@logbrew.co`) | Kleber 25/12 18:51:47Z (avaliação com docs/sintéticos; sem integração/assinatura) | Encerrada pelo Kleber. Sem ação. |
| `1a2adb40a90a6acb` | Leonard Fuchs (`leonardofuchs@gmail.com`) | Mariana 25/12 21:02:47Z ("favor não fazer o envio de e-mail ao técnico") | Thread interna Carlos/Mariana/Leonardo (FGV); não é do Kleber. Seguir com Carlos/SDM. |
| `1a2ae004865ad391` | AMM Solutions — Armando Mouaness (`amohamed@ammsolutions.com.br`) | Carlos 26/12 02:30:36Z (nota interna: comunicação intermediada pela Zion) | Kleber respondeu 26/12 02:11:30Z (`1a2b01e11a42afc3`, no ledger); a mensagem final é interna do Carlos. Sem nova ação. |
| `1a2ae9de74716ecd` | Colorado Computer Techs (`coloradocomputertechs@gmail.com`) | 25/12 19:11:49Z (felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`) | Não é do Kleber. Sem ação. |
| `1a2af2a0e52b9b6a` | FL Tecnologia (`contato@fltecnologia.com`) | 25/12 21:45:03Z (resposta automática de caixa postal: "não há necessidade de responder") | Automática. Sem ação. |
| `1a2afc81ce263b1e` | SimTax — Rita Alves (`comercial@simtax.com.br`) | 26/12 00:37:40Z (férias 21/12/2026–03/01/2027) | Ausência/automática. Não responder agora; reavaliar após 04/01/2027 se houver nova demanda. |

Observação de ordem: a listagem do `gog` não é cronológica e os `date` vêm com o offset do remetente; a última mensagem foi determinada por `Date`/UTC em cada thread. Em `1a2adb40a90a6acb`, por exemplo, as mensagens internas de Mariana (21:02:47Z) são a última, depois das trocas com Leonardo. Em `1a2ae004865ad391`, a mensagem final é a nota interna do Carlos (02:30:36Z), depois do envio do Kleber (02:11:30Z).

Outras threads externas lidas e classificadas como automáticas/avisos (sem reply): `1a2ad117b999953e` (alerta de licitações do Portal de Compras Públicas), `1a2ad0145132cc03` (lembrete automático do Hemmersbach), `1a2ac8c9fa4b6880` (aviso de certificado digital — marketing), `1a2acbc53b45a62b` (job alert do PostJobFree), `1a2abca27fe887d9` (Duolingo), `1a2ace930c65e03b` (newsletter da Geekflare), `1a2ad20ad4928114` (mensagem automática da Homer, `Precedence: bulk`/`List-Unsubscribe` — não é reply), `1a2af082f1543391` (newsletter da Fidelidade/Atlântica), `1a2ad209308b42ec` (marketing do Telcabos, destinado a `commercial@`), `1a2aee3426629c36` (LinkedIn — insights de vagas), mais 2 threads de notificação de calendário. Nenhuma pede resposta.

Bounces operacionais (15 msgs / 13 threads, todos envios outbound antigos; nenhum reply): 8 endereços inválidos (`novisistemas`, `nexfar`, `machineengenharia`, `allfastinfo`, `infonet-isp`, `comandosvr`, `gtsicorporate` — domínio sem MX, `wdevsistemas`); 2 temporários (`biofibra` — caixa cheia 451; `astralcloud` — relay access denied 454, retry em até 30h); 1 por cota (`cybertechnet` — 552 5.2.2); 1 mal configurado (`estokar` — 554 5.7.1 relay access denied); 1 bloqueado (`gruppy` — 550 5.4.1 access denied). Tratar como higiene de lista/retry posterior; não responder por e-mail.

## Ações manuais

- **Nenhum envio.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`) e a triagem de Gmail não encontrou inbound humano novo. O ledger de CEO não foi appendado: continua com 21 linhas e SHA `b4988c96…fdb6`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Backlog

- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente. Sem resposta do Kleber.
- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. A última mensagem é a nota interna do Carlos. Sem nova ação até o retorno.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **SimTax** (`1a2afc81ce263b1e`): ausência/automática de férias (21/12–03/01/2027). Não responder agora; reavaliar após 04/01/2027 se houver nova demanda.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z. Encerrada.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Bounces**: 8 inválidos, 2 temporários, 1 de cota, 1 mal configurado, 1 bloqueado — higiene de lista/retry posterior; nenhum item comercial novo.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 21 linhas / SHA `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6` antes e depois; `git diff` vazio (sem append).
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; manual send é `status: sent`).
- Gmail: 609 mensagens / 2 páginas / `nextPageToken` vazio; 470 threads; 11 mensagens humanas externas em 8 threads (todas lidas); 13 threads de bounce; última mensagem de cada thread conferida por `Date`/UTC.
- `git status`: apenas `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); o relatório é o único artefato novo; ledgers limpos.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit); `HEAD` 50bc25442a antes do commit, igual ao tip remoto da branch.

## Post-mortem

Loop healthy e sem envios, como esperado no ledger. A varredura independente de 24h (2 páginas, token esgotado) e a leitura das 8 threads humanas mostraram **nenhum inbound humano sem resposta** desde o ciclo 0212Z: as 11 mensagens humanas do período são de BTX, Otto's, LogBrew, Leonard/AMM (já respondidas por Kleber/Carlos), Colorado (destinada à Ana), FL (auto-ack) e SimTax (ausência). O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só; a varredura manual é o que fecha a triagem e evita tratar 0 como ausência de respostas. Achados de processo: (a) o ledger de CEO segue sem append, o que é o resultado correto — não há reply para processar; (b) `outreach_sent_history.jsonl` e `hot_followup_reply_ledger.jsonl` continuam com 1 e 11 linhas, sem diffs, indicando que só o ledger de CEO é appendado — gap de rastreabilidade menor, mas real; (c) a filtragem de automações precisa de evidência por mensagem: `homer.com.br` é empresa real, mas a mensagem tem `Precedence: bulk`/`List-Unsubscribe`/`Return-Path: bounces+…`, então é automática; (d) o tip da branch foi conferido igual ao `HEAD` imediatamente antes do push, após commits concorrentes de sanity nesta mesma hora; nada foi forçado. Nenhum envio é duplicado; o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T0400Z.md`
- Commit: `chore(reply-followup): report 20261226T0400Z (0 loop signals, Gmail 24h scan, 8 human threads, no sends)` — inclui o report explícito.
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T0400Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
