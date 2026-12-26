# Reply-followup loop — 2026-12-26T1101Z

Status: concluído. Loop com 0 sinais de ledger; varredura Gmail independente de 24h (644 mensagens / 517 threads / 26 candidatos) mais janelas incrementais de 1h e 2h; 1 inbound humano externo genuíno (Rita Alves, SimTax, 25/12 23:37Z); 1 envio manual de ack; ledger de CEO 22 → 23 linhas; push FF, sem amend/force.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T11:01:14.833707+00:00",
  "run_id": "20261226-110114",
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
| `lead-crm/ceo_outreach_ledger.jsonl` | 22 antes / 23 depois | `70ce4c35…079` antes / `7878f1b2…04` depois | 2026-12-26T11:14:40Z (`sent`, SimTax) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093…81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53…b6` | 2026-07-16T00:48:23Z (`sent`) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_replied_in_thread`, `already_sent_ceo_reply` ou `send_blocked_analysis` — não são inbound. O loop não appenda nada; o único append foi o envio manual de SimTax, feito depois do loop, na triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janela de 24h (fonte principal da triagem)

`newer_than:24h`, paginado com `--max 400` e `--page` até `nextPageToken` vazio: **644 mensagens / 517 threads / 1 página adicional vazia** (rc 0, sem truncamento). Aplicando filtro de automáticos, notificações, bounces e spam, restaram **26 threads com último mensagem externo** envolvendo Kleber (ou Carlos, no caso de fios internos). Todos foram lidos e classificados.

| Thread | Remetente | Última (-03) | Classificação |
|---|---|---|---|
| `1a2afc81ce263b1e` | Rita Alves <comercial@simtax.com.br> | 25/12 21:37 | **Resposta inbound genuína** — aviso de férias (21/12–03/01/2027, retorno 04/01/2027) e e-mail alternativo para urgentes. Respondido por ack manual. |
| `1a2ad0145132cc03` | Hemmersbach Partner Management | 25/12 08:36 | Solicitação de assinatura digital (BC 09.12.2026). Não é reply; aguardando assinatura. |
| `1a2ace930c65e03b` | Geekflare | 25/12 08:14 | Newsletter (50% off). Ignorar. |
| `1a2ad117b999953e` | Portal de Compras Públicas | 25/12 08:58 | Alerta de licitações/marketing. Ignorar. |
| `1a2ad20ad4928114` | Alex do Homer | 25/12 09:15 | Obrigado pela parceria (automático Homer). Sem ação. |
| `1a2ad6d37178a302` | Mariana (Airbnb) | 25/12 10:39 | Lembrete de consulta de hospedagem. Notificação de plataforma; resposta vai pelo Airbnb, não por e-mail. |
| `1a2adae29f8523ec` | Google Calendar | 25/12 11:50 | Notificação de checkpoint CEO-ops. Automação. |
| `1a2ae1e9845520b0` | Airbnb | 25/12 13:52 | Pagamento recebido (R$ 5.636,77). Notificação. |
| `1a2ae2d05e87a098` | Airbnb | 25/12 14:08 | Consulta de hospedagem (Sthefany). Plataforma. |
| `1a2a90b77a475113` | Airbnb | 25/12 15:10 | Resposta de hóspede (Bianco) sobre reserva. Plataforma. |
| `1a2aeb804f17cbdf` | Airbnb | 25/12 16:40 | Lembrete de check-in. Notificação. |
| `1a2aeebb3e82030f` | Airbnb | 25/12 17:36 | Consulta de hospedagem (Denise). Plataforma. |
| `1a2adb40a90a6acb` | Mariana Pimentel <mariana.pimentel@ziontechgroup.com> | 25/12 18:02 | Fio interno Carlos/Mariana/SDM — não é do Kleber. Roteiro a Carlos/SDM. |
| `1a2add56aa0645f7` | Mariana Pimentel | 25/12 18:03 | Fio interno Carlos/Mariana/SDM — não é do Kleber. Roteiro a Carlos/SDM. |
| `1a2af15317124b6a` | Daniel Esteves no TikTok | 25/12 18:22 | Notificação de TikTok. Ignorar. |
| `1a2af30c91d75b17` | Airbnb | 25/12 18:52 | Consulta de hospedagem (Fernanda). Plataforma. |
| `1a2af8ad934159e8` | Airbnb | 25/12 20:30 | Consulta de hospedagem (Ana Laura). Plataforma. |
| `1a2afb93b9205428` | Airbnb | 25/12 21:21 | Comentário de Melina. Plataforma. |
| `1a2a87ddd9b9d865` | Airbnb | 25/12 21:48 | Resposta de hóspede (Juliana) sobre pré-aprovação. Plataforma. |
| `1a2affa20f587e98` | TikTok | 25/12 22:32 | Notificação de TikTok. Ignorar. |
| `1a2ace578b551bd3` | Mail Delivery Subsystem | sem data | DSN: contato@infonet-isp.com.br não encontrado (550). Higiene/retry. |
| `1a2ada54cb465241` | Mail Delivery Subsystem | sem data | DSN: contato@comandosvr.com.br não encontrado (550). Higiene/retry. |
| `1a2b002ad5146810` | Mail Delivery Subsystem | sem data | DSN: contato@nexfar.com.br não encontrado (550). Higiene/retry. |
| `1a2b046a88eccf39` | Mail Delivery Subsystem | sem data | DSN: comercial@novisistemas.com.br não encontrado (550). Higiene/retry. |
| `1a2b1cd856c8f7e0` | Gate <no-reply@notice.gate.com> | sem data | Spam/oferta ("Get Your First Gate Card… 2 USDT"). Ignorar. |
| (fio ChatGPT) `1a2ada40a97642be` | ChatGPT <noreply@tm.openai.com> | 26/12 05:41 | Digest de "Task Update" (26 mensagens, último 08:41Z). Automação interna; não é reply. |

Distribuição das 26 candidatas: 11 Airbnb, 4 bounce/DSN, 2 automação de calendário, 2 fios internos do Carlos, 2 notificações do TikTok, 1 solicitação de assinatura, 1 newsletter, 1 marketing de licitações, 1 obrigado do Homer, 1 resposta genuína (SimTax). Soma 26.

### Janelas incrementais (cobertura do ciclo)

- **2h (09:01–11:01Z):** 61 mensagens / 49 threads / `nextPageToken` vazio. 7 threads com último externo: 1 spam do Gate (sem data) e 6 notificações automáticas do GitHub (PR #1060 09:02Z, #1061 09:23Z, #1062 09:49Z, #1063 10:21Z, #1064 10:27Z, #1065 10:52Z). Nenhum humano.
- **1h anterior (09:01–10:01Z, ciclo 1000Z):** 41 mensagens / 4 threads — 3 notificações GitHub + Rohan Krishna (`1a2b0a98e0a7d7ea`, 09:58Z). Rohan foi respondido por ack manual às 10:02:35Z; o fio deixou de ser externo-last na varredura de 11:01Z.
- **Gap 08:01–09:01Z:** coberto pela varredura de 24h; nenhum inbound humano novo além do SimTax (25/12 23:37Z) e do Rohan (25/12 23:58Z).
- **Fio ChatGPT `1a2ada40a97642be`:** 26 mensagens, última 26/12 08:41Z (Aletech — entrega não realizada, em pausa técnica). É digest automatizado de task updates, não mensagem de cliente; não entra como backlog de reply.

## Ação manual

- **Envio realizado:** reply para `comercial@simtax.com.br`, CC `commercial@ziontechgroup.com`, assunto `Re: SimTax + Zion | apoio de TI aos projetos de sistemas no setor farma`, thread `1a2afc81ce263b1e`, message id `1a2b20f5b9fbe5ce` (data 2026-12-26 06:14:40 -0500 = 11:14:40Z).
- Conteúdo: agradeceu o aviso; anotou as férias de 21/12/2026 a 03/01/2027 e o retorno em 04/01/2027; encaminhou demandas urgentes para `financeiro@simtax.com.br`; manteve a proposta de colaboração da Zion para apoio de TI aos projetos de sistemas no setor farma aberta para retomada após a volta, sem prazo definido. Sem termos comerciais, sem reserva, sem despacho, sem aprovação.
- Verificação por `gog gmail threads get -a kleber@ziontechgroup.com 1a2afc81ce263b1e -j` após o envio: 3 mensagens, última `1a2b20f5b9fbe5ce`, de Kleber; `To: comercial@simtax.com.br`; `Cc: commercial@ziontechgroup.com`; `In-Reply-To` e `References` presentes (apontando para as mensagens anteriores do fio). O reply é o último mensagem do fio.
- SimTax aparecia no backlog do ciclo 1000Z como "não responder agora" com base em snippet truncado. A leitura do corpo completo mostrou um aviso claro de férias com endereço alternativo; por isso o ack foi apropriado e o fio ficou encerrado pelo ack, com proposta reaberta para após 04/01/2027.

## Ledger de CEO (append manual)

- Antes: 22 linhas / SHA `70ce4c352f742ed8890466862f7b2e09fdbb2960b06b58d1bb75e46bbc123079`.
- Depois: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`.
- `git diff -- lead-crm/ceo_outreach_ledger.jsonl`: exatamente `1 insertion(+)`; linha nova com CRLF preservado; sem outras linhas alteradas.
- Linha appended: `ts=2026-12-26T11:14:40+00:00`, `to=comercial@simtax.com.br`, `cc=["commercial@ziontechgroup.com"]`, `subject="Re: SimTax + Zion | apoio de TI aos projetos de sistemas no setor farma"`, `thread_id=1a2afc81ce263b1e`, `message_id=1a2b20f5b9fbe5ce`, `status=sent`, `purpose=reply_simtax_vacation_notice_ack`, `trigger=inbound_reply`, `source=gog_gmail`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Backlog

- **SimTax** (`1a2afc81ce263b1e`): respondido 26/12 11:14:40Z; aguardando retorno de Rita em 04/01/2027. Thread encerrada pelo ack; proposta reaberta para após a volta.
- **Rohan Krishna** (`1a2b0a98e0a7d7ea`): respondido 26/12 10:02:35Z; aguardando evento futuro de vaga 2027. Sem ação imediata.
- **BTX Systems** (`1a264691f3666abc`): última mensagem do Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral). Thread encerrada pelo Kleber; aguardando documento do cliente.
- **AMM Solutions** (`1a2ae004865ad391`): respondido 26/12 02:11:30Z; aguardando reserva escrita dos 900 GB/7 dias e estimativa comercial após diagnóstico. A última mensagem é a nota interna do Carlos. Sem nova ação.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): thread interna Carlos/Mariana/Leonardo (última 25/12 21:02:47Z); não é do Kleber. Seguir com Carlos/SDM.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono. Rotear a Carlos/Commercial se houver follow-up.
- **LogBrew** (`1a2ad709c2cb6724`): última mensagem do Kleber 25/12 18:51:47Z. Encerrada.
- **FL Tecnologia** (`1a2af2a0e52b9b6a`): resposta automática de caixa postal. Sem ação.
- **Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`; não é do Kleber. Sem ação.
- **Hemmersbach** (`1a2ad0145132cc03`): solicitação de assinatura digital BC 09.12.2026; aguardando assinatura, não é reply.
- **Airbnb (11 threads):** notificações/consultas de hospedagem; respostas ocorrem pela plataforma, não por e-mail. Sem ação no reply-followup.
- **Bounces (4 DSN):** endereços inexistente/bloqueado/misconfigurado; higiene de lista ou retry posterior; nenhum item comercial novo.
- **Newsletters/TikTok/marketing de licitações:** automação/comercial de terceiros; ignorar.
- **Saídas novas do ciclo anterior** (H2J, Arpa, Flex Smart — Kleber; Instituto Patris, FAPED, CRCCE — Carlos): envios outbound sem resposta ainda; a regra de 7 dias completos para follow-up ainda não corre. Não são backlog de reply; acompanhar no próximo ciclo.

## Ações manuais

- **1 envio:** ack para Rita Alves/SimTax (resposta a aviso de férias, não conversa comercial em andamento). O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); o envio foi da triagem manual.
- Ledger de CEO appendado: 22 → 23 linhas, SHA `70ce4c35…079` → `7878f1b2…04`, diff 1 insertion(+).
- `grep -c followup_sent` permanece `0` nos três ledgers por design.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; diff exatamente `1 insertion(+)`; CRLF na linha nova.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 24h = 644 msgs / 517 threads / 1 página, `nextPageToken` vazio; 26 candidatos (soma por categoria = 26); 2h = 61 msgs / 49 threads / 7 external-last (1 spam + 6 GitHub bots); 1h anterior = 41 msgs / 4 threads (3 GitHub + Rohan). 1 envio manual verificado (message id `1a2b20f5b9fbe5ce`, thread com 3 mensagens, headers de reply presentes).
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `__pycache__`/arquivos `.gmail_*`/relatórios antigos não rastreados pré-existentes, não adicionados; relatório e ledger são os únicos artefatos novos/alterados commitados.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`).

## Post-mortem

- O que funcionou: a varredura de 24h paginada com token esgotado capturou o inbound genuíno do SimTax, 10h37Z após a mensagem, que as janelas horárias de 08:00Z/10:00Z não cobriam; a leitura do corpo completo corrigiu a classificação anterior (snippet truncado sugeria "não responder agora") e o append binário manteve o diff em 1 insertion com CRLF.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Uma varredura completa de 24h a cada hora custa ~2 min e 644 mensagens; uma alternativa é scan completo diário + janelas incrementais horárias. Também: decisões de backlog devem usar o corpo completo, não o snippet, para não classificar um ack de férias como "não responder".

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.
- GAP: o envio manual acontece após o scan, então a próxima janela deve lê-lo como `SENT`, não como inbound; está registrado no ledger e no fio.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T1101Z.md`
- Commit: `chore(reply-followup): report 20261226T1101Z (0 loop signals, Gmail 24h scan, 1 genuine inbound Rita Alves/SimTax, 1 manual ack, ledger 22->23)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T1101Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
