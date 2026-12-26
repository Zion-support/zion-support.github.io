# Reply-followup loop — 2026-12-26T0212Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T02:07:59.433314+00:00",
  "run_id": "20261226-020759",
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

No momento do loop, `lead-crm/ceo_outreach_ledger.jsonl` tinha 20 linhas e SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a` (igual ao `HEAD`). Nenhum registro tinha status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real; os demais status eram `sent`, `analysis_only`, `send_blocked_analysis`, etc. O loop não appenda nada.

| Ledger | Linhas no loop | SHA-256 no loop | Último ts | Diff |
|---|---:|---|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 20 | `74021a7c…9bd8a` | 2026-12-24T11:06:20Z | vazio |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9f…2d81` | 2026-07-15T14:48:34Z | vazio |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec…331f0b97b6` | — (linha mais recente 2026-12-23T23:10:30Z) | vazio |

Depois da triagem manual (seção Ações), o ledger de CEO foi appendado com 1 linha (`status: sent`, não `followup_sent`), ficando em 21 linhas e SHA `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6` no working tree; após o commit, o `HEAD` passa a ter esse mesmo SHA.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h` paginada com `--max 400` + `--page`: **558 mensagens únicas em 2 páginas, `nextPageToken` vazio, rc 0** (sem truncamento; 2 páginas consumidas, token esgotado). A janela anterior (00:01Z) tinha 567; a diferença é o deslocamento da janela, não perda de mensagens.

Filtros: `SENT`, self (`kleber@ziontechgroup.com`), Carlos (`carlos@ziontechgroup.com`), automações/bounces (`notifications@github.com`, `noreply@tm.openai.com`, `mailer-daemon@…`, `calendar-notification@google.com`, Airbnb, LinkedIn, Duolingo, PlayStation, Xing, job alerts, newsletters, etc.), internos `commercial@`/`mariana.pimentel@`. Leitura por thread de cada remetente externo, com a última mensagem ordenada por `Date`/UTC (não pela ordem da listagem).

Distribuição das 558 mensagens:

| Categoria | Msgs | Natureza |
|---|---:|---|
| `carlos@ziontechgroup.com` | 173 | interno (Carlos) |
| `SENT` | 171 | enviados pelo Kleber |
| automações/bounces | 193 | GitHub/CI, OpenAI task updates, mailer-daemon, Airbnb, LinkedIn, etc. |
| externos humanos | 16 | 13 threads (tabela abaixo) |
| `mariana.pimentel@ziontechgroup.com` | 3 | interno (Mariana) |
| `commercial@ziontechgroup.com` | 2 | interno (Commercial) |

Total de threads externas humanas lidas: **13** (todas as mensagens dos 13 remetentes externos). Foram lidas também **14 threads de bounce** e **1 thread de spam report** interno — 28 threads no total.

Resultado: **1 resposta externa humana nova que exigia ação** (AMM Solutions), respondida manualmente; as outras 12 threads terminam em mensagem do Kleber/Carlos, em resposta automática, em marketing/alerta, ou são de outra pessoa (ana.martinez/Carlos) — sem ação do Kleber.

Thread por thread (última mensagem em UTC, remetente da última):

| Thread | Remetente externo | Última | Quem fechou / ação |
|---|---|---|---|
| `1a2ae004865ad391` | AMM Solutions — Armando Mouaness (`amohamed@ammsolutions.com.br`) | 25/12 21:37:54Z (inbound) | **Kleber respondeu 26/12 02:11:30Z** (`1a2b01e11a42afc3`) — enviado e verificado |
| `1a264691f3666abc` | BTX Systems (`systemsbtx@gmail.com`) | 25/12 17:28:58Z | Kleber (CCMEI recebido; comprovante de inscrição solicitado) — encerrada |
| `1a2ad709c2cb6724` | LogBrew — Furkan Erday (`hello@logbrew.co`) | 25/12 18:51:47Z | Kleber (avaliação com docs/sintéticos; sem integração) — encerrada |
| `1a2aac8844821afc` | Otto's (`contato@ottosti.com.br`) | 25/12 15:46:24Z | Carlos (thread do Carlos, Kleber não é o dono) — sem ação |
| `1a2adb40a90a6acb` | Leonard Fuchs (`leonardofuchs@gmail.com`) | 25/12 21:02:47Z | Mariana/Carlos (thread interna FGV, não é do Kleber) — sem ação |
| `1a2afc81ce263b1e` | SimTax — Rita Alves (`comercial@simtax.com.br`) | 26/12 00:37:40Z | automática (férias 21/12–03/01/2027) — backlog até 04/01/2027 |
| `1a2af2a0e52b9b6a` | FL Tecnologia (`contato@fltecnologia.com`) | 25/12 21:45:03Z | automática ("não há necessidade de responder") — sem ação |
| `1a2ad20ad4928114` | Homer (`ajuda@homer.com.br`) | 25/12 12:15:28Z | marketing/password-reset com linha de agradecimento — sem ação |
| `1a2ae9de74716ecd` | Colorado Computer Techs (`coloradocomputertechs@gmail.com`) | 25/12 19:11:49Z | para `ana.martinez@ziontechgroup.com`, não Kleber — sem ação |
| `1a2ad0145132cc03` | Hemmersbach Partner Management (`partnermanagement@hemmersbach.com`) | 25/12 11:41:10Z | pedido de assinatura de background check (expira 08/01/2027) — item de ação, não reply |
| `1a2ad209308b42ec` | Telcabos (`marketing@telcabos.com.br`) | 25/12 12:15:20Z | newsletter para `commercial@ziontechgroup.com` — sem ação |
| `1a2ad117b999953e` | Portal de Compras Públicas (`falecom@portaldecompraspublicas.com.br`) | 25/12 11:58:51Z | alerta de licitações/assinatura — newsletter, sem ação |
| `1a2ac8c9fa4b6880` | ONLINE Certificadora (`website@onlinesolucoesdigitais.com.br`) | 25/12 09:33:46Z | aviso de certificado vencendo (automático) — sem ação |

Observação de ordem: a listagem do `gog` não é cronológica e os `date` vêm com o offset do remetente; a última mensagem foi determinada por `Date`/UTC em cada thread. Em `1a2adb40a90a6acb`, por exemplo, as mensagens internas de Mariana (21:02:47Z) são a última, depois das trocas com Leonardo.

## Ações manuais

- **AMM Solutions** (`1a2ae004865ad391`): reply enviado em 2026-12-26T02:11:30Z, message id `1a2b01e11a42afc3`.
  - Para: `amohamed@ammsolutions.com.br`; CC: `commercial@ziontechgroup.com`, `carlos@ziontechgroup.com`, `sdm@ziontechgroup.com`.
  - Assunto: `Re: Zion | Consulta urgente de suporte IBM Storwize V7000 no RJ`.
  - Verificação: thread com 3 mensagens; última é Kleber (SENT); `In-Reply-To` = `<RI1P284MB34891C85DAD9EE0C1EB97D248625A@RI1P284MB3489.BRAP284.PROD.OUTLOOK.COM>`; `References` inclui o original e o inbound; To/Cc conferem.
  - Conteúdo: esclareceu que a solicitação é do cliente FGV (V7000 Gen1), disco lógico ID 9 em falha/offline com FRU IBM 00L4568 (900 GB SAS 10K), redundância/rebuild e hot spare ainda em validação, um disco disponível; pediu acesso remoto ao web admin ou log por canal seguro; esclareceu que 600 GB não é equivalente ao original de 900 GB e pediu reserva da entrega em 7 dias; estimativa comercial após diagnóstico/prazo; sem reserva, despacho, aprovação ou compra.
  - Ledger: append em `lead-crm/ceo_outreach_ledger.jsonl` com `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`, `purpose: reply_amm_v7000_diagnostic_context`, `thread_id` e `message_id` acima.
- **Nenhum outro envio.** O loop não enviou; `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Backlog

- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. Sem nova ação até o retorno.
- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente. Sem resposta do Kleber.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z (avaliação com docs/sintéticos; sem integração/assinatura). Encerrada.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **SimTax** (`1a2afc81ce263b1e`): resposta automática de férias (21/12–03/01/2027). Não responder agora; reavaliar após 04/01/2027 se houver nova demanda.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal ("não há necessidade de responder"). Sem ação.
- **Hemmersbach** (`1a2ad0145132cc03`): pedido de assinatura/background check (expira 08/01/2027). Item de ação para Kleber/Commercial completar o formulário no Zoho Sign; não é reply por e-mail.
- **Homer** (`1a2ad20ad4928114`): e-mail de marketing/password-reset com linha de agradecimento; prospecção/assinatura, não reply. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Telcabos** (`1a2ad209308b42ec`): newsletter para `commercial@ziontechgroup.com`. Sem ação.
- **Portal de Compras Públicas** (`1a2ad117b999953e`): alerta de licitações/assinatura; newsletter, não pedido. Sem ação (pode ser revisado separadamente pelo time de licitações).
- **ONLINE Certificadora** (`1a2ac8c9fa4b6880`): aviso automático de certificado vencendo. Sem ação.

Bounces operacionais (14 threads, todas envios outbound antigos; nenhum reply):

| Destinatário | Status | Observação |
|---|---|---|
| `contato@gruppy.com.br` | 550 5.4.1 Access denied | bloqueado pelo receptor |
| `contato@estokar.com.br` | servidor mal configurado | recusa temporária/permanent a confirmar |
| `contato@nexfar.com.br` | 5.1.1 user not found | endereço inexistente |
| `vendas@biofibra.com.br` | recipient inbox full | caixa cheia; retry possível |
| `contato@allfastinfo.com.br` | 5.1.1 user not found | endereço inexistente |
| `contato@comandosvr.com.br` | 5.1.1 user doesn't exist | endereço inexistente |
| `comercial@aciel.com.br` | servidor mal configurado | recusa a confirmar |
| `contato@astralcloud.com.br` | delivery incomplete (30h) | temporário; Gmail retry |
| `vendas@teleinfo.com.br` | 550 5.4.1 Access denied | bloqueado pelo receptor |
| `contato@infonet-isp.com.br` | 5.1.1 user doesn't exist | endereço inexistente |
| `contato@cybertechnet.com.br` | undelivered mail | falha de entrega a confirmar |
| `contato@gtsicorporate.com.br` | address not found | endereço inexistente |
| `contato@machineengenharia.com.br` | 5.1.1 user unknown | endereço inexistente |
| `contato@wdevsistemas.com.br` | 5.1.1 user unknown | endereço inexistente |

Ação: higiene de lista/retry posterior para os temporários (Astral Cloud, Biofibra); não responder por e-mail. Nenhum item comercial novo entrou no backlog por reply.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: no loop 20 linhas / SHA `74021a7c…9bd8a`; após append manual 21 linhas / SHA local `b4988c962316afc5ca506e513ec2cdd08808e9b53c35cfbddcf79aca6ed5fdb6`; `git diff` exatamente `1 insertion(+)` com CRLF preservado; após commit, `git show HEAD:<ledger> | sha256sum` deve igualar o local.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; manual send é `status: sent`).
- Gmail: 558 mensagens / 2 páginas / `nextPageToken` vazio; 13 threads externas humanas; 14 threads de bounce; 1 thread de spam report; 28 threads lidas no total; última mensagem de cada thread conferida por `Date`/UTC.
- `git status`: `lead-crm/ceo_outreach_ledger.jsonl` modificado (append manual) e `outreach-send-log.jsonl` modificado (pré-existente, não tocado); artefatos de scan não rastreados; relatório explícito; ledgers limpos após commit.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit).

## Post-mortem

Loop healthy e sem envios, como esperado no ledger. A varredura independente de 24h (2 páginas, token esgotado) e a leitura das 28 threads mostraram **um único inbound humano real que pedia resposta**: o AMM, que chegou 25/12 21:37:54Z e ficou ~4h50m sem resposta. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só; a varredura manual é o que fecha a triagem e evitou deixar o AMM parado. O envio manual foi registrado com `status: sent` (não `followup_sent`) e o ledger tem exatamente 1 inserção, sem duplicar. Achados de processo: (a) 14 bounces de outbound antigo, com vários endereços inexistente/bloqueado — higiene de lista necessária; (b) `outreach_sent_history.jsonl` e `hot_followup_reply_ledger.jsonl` continuam com 1 e 11 linhas, sem diffs, indicando que só o ledger de CEO é appendado — gap de rastreabilidade menor, mas real; (c) os commits concorrentes de sanity (`26221b9528`, `f81752f2dd`) já estavam no `HEAD`/remote antes deste run, e o remote conferido igual ao `HEAD` imediatamente antes do push. Nenhum envio é duplicado; o backlog não ganhou itens comerciais além do AMM já respondido.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T0212Z.md`
- Commit: `chore(reply-followup): report 20261226T0212Z (1 manual send, Gmail 24h scan, 13 threads)` — inclui o report e o append explícito do ledger `lead-crm/ceo_outreach_ledger.jsonl`.
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T0212Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
