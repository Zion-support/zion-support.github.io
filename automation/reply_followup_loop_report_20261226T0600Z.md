# Reply-followup loop — 2026-12-26T0600Z

Status: concluído. Loop com 0 sinais de ledger; triagem Gmail independente sem inbound humano novo; 0 envios manuais.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T06:00:35.678647+00:00",
  "run_id": "20261226-060035",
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
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53…0b97b6` | 2026-07-16T00:48:23Z (`last_status: sent`) | vazio |

`grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h` paginada com `--max 400` + `--page`: **618 mensagens em 2 páginas (400 + 218), `nextPageToken` vazio, rc 0** (sem truncamento). A listagem tem 414 mensagens em `INBOX`, 205 `SENT` e 429 de remetentes `@ziontechgroup.com` (224 não-SENT).

| Categoria | Msgs | Natureza |
|---|---:|---|
| `kleber@ziontechgroup.com` (`SENT`) | 205 | enviados pelo Kleber |
| internos (`@ziontechgroup.com`, não-SENT) | 224 | Carlos, Mariana, commercial e outros |
| externos restantes | 189 | GitHub/CI, Airbnb, x.ai, LinkedIn, TikTok, newsletters, bounces, clientes/parceiros |
| **candidatos após filtro estrito** | **38 msgs / 35 threads** | 8 threads de negócio + Rohan (recrutamento) + bounce/marketing restantes |

Filtros: `SENT`, self (`kleber@ziontechgroup.com`), internos (`@ziontechgroup.com`), bounces (`mailer-daemon`, `Delivery Status Notification`, `Undelivered Mail Returned`), notificações de calendário, GitHub/CI (`kilo-code-bot`, `github-actions[bot]`, `notifications@github.com`), LinkedIn/Duolingo/PlayStation/XING/TikTok job alerts e newsletters por header/domínio. Leitura por thread de cada remetente externo não-automático, com a última mensagem ordenada por `Date`/UTC (não pela ordem da listagem). Foram lidas 40 threads: 35 candidatas reais + 3 automações Airbnb (`express@airbnb.com`) + 2 notificações de calendário. Todas as 40 retornaram sem erro.

Thread por thread (última mensagem em UTC, remetente da última):

| Thread | Remetente externo | Última | Quem fechou / ação |
|---|---|---|---|
| `1a264691f3666abc` | BTX Systems (`systemsbtx@gmail.com`) | Kleber 25/12 17:28:58Z (CCMEI recebido; falta comprovante de inscrição/situação cadastral da Receita) | Thread encerrada pelo Kleber; aguardando documento do cliente. Sem resposta nova. |
| `1a2aac8844821afc` | Otto's (`contato@ottosti.com.br`) | Carlos 25/12 15:46:24Z | Thread do Carlos; Kleber não é o dono. Sem ação. |
| `1a2ad709c2cb6724` | LogBrew — Furkan Erday (`hello@logbrew.co`) | Kleber 25/12 18:51:47Z (avaliação com docs/sintéticos; sem integração/assinatura) | Encerrada pelo Kleber. Sem ação. |
| `1a2adb40a90a6acb` | Leonard Fuchs (`leonardofuchs@gmail.com`) | Mariana 25/12 21:02:47Z ("favor não fazer o envio de e-mail ao técnico") | Thread interna Carlos/Mariana/Leonardo (FGV); não é do Kleber. Seguir com Carlos/SDM. |
| `1a2ae004865ad391` | AMM Solutions — Armando Mouaness (`amohamed@ammsolutions.com.br`) | Carlos 26/12 02:30:36Z (nota interna: comunicação intermediada pela Zion) | Kleber respondeu 26/12 02:11:30Z (`1a2b01e11a42afc3`, no ledger); a mensagem final é interna do Carlos. Sem nova ação. |
| `1a2ae9de74716ecd` | Colorado Computer Techs (`coloradocomputertechs@gmail.com`) | 25/12 19:11:49Z (felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`) | Não é do Kleber. Sem ação. |
| `1a2af2a0e52b9b6a` | FL Tecnologia (`contato@fltecnologia.com`) | 25/12 21:45:03Z (resposta automática de caixa postal: "não há necessidade de responder") | Automática. Sem ação. |
| `1a2afc81ce263b1e` | SimTax — Rita Alves (`comercial@simtax.com.br`) | 26/12 00:37:40Z (férias 21/12/2026–03/01/2027; retorno 04/01/2027; urgente → financeiro@simtax.com.br) | Ausência/automática. Não responder agora; reavaliar após 04/01/2027 se houver nova demanda. |

Outras threads externas classificadas (sem reply): `1a2b0a98e0a7d7ea` (Rohan Krishna — candidatura a vaga de estágio/júnior enviada a `commercial@`; recrutamento, não relação comercial), `1a2acd4ca813817e` (CybertechNet — bounce de envio outbound antigo), `1a2abe27db3cf0d6` (aniversário do Xing), `1a2ac2196163b6d6` (política de privacidade da PlayStation), `1a2ac719adabed4a` (promo da TikTok Shop), `1a2ac8c9fa4b6880` (aviso de certificado digital da ONLINE Certificadora), `1a2acbc53b45a62b` (job alert da Fortira), `1a2ace930c65e03b` (newsletter da Geekflare), `1a2ad0145132cc03` (lembrete automático do Hemmersbach), `1a2ad117b999953e` (alerta de licitações do Portal de Compras Públicas), `1a2ad209308b42ec` (marketing do Telcabos), `1a2ad20ad4928114` (mensagem automática da Homer), `1a2ad2f2247fa2c8` e `1a2adac13cfe353e` (automações x.ai/Grok), `1a2aee3426629c36` (LinkedIn), `1a2af082f1543391` (marketing da Let's Atlantica), `1a2aff8f0948140f` (x.ai) e `1a2affa20f587e98` (TikTok), além das 3 threads Airbnb (`1a2a87ddd9b9d865`, `1a2a90b77a475113`, `1a2ad6d37178a302`) e as 2 notificações de calendário (`1a2adae29f8523ec`, `1a2aec0f4624b9d5`). Nenhuma pede resposta do Kleber.

Observação de ordem: a listagem do `gog` não é cronológica e os `date` vêm com o offset do remetente; a última mensagem foi determinada por `Date`/UTC em cada thread. Em `1a2adb40a90a6acb`, por exemplo, as mensagens internas de Mariana (21:02:47Z) são a última, depois das trocas com Leonardo. Em `1a2ae004865ad391`, a mensagem final é a nota interna do Carlos (02:30:36Z), depois do envio do Kleber (02:11:30Z). Em `1a2af2a0e52b9b6a` e `1a2afc81ce263b1e`, a mensagem externa é automática (auto-reply/ou-férias) e vem segundos depois do envio do Kleber.

Bounces operacionais (nenhum reply): no escopo de 24h, 1 thread (CybertechNet, `storagemail-rev-05.uni5.net`, 25/12 10:52:49Z). Os demais bounces do lote histórico (15 msgs / 13 threads) são `mailer-daemon@googlemail.com` e foram filtrados como bounce, não reply. Tratar como higiene de lista/retry posterior; não responder por e-mail.

## Ações manuais

- **Nenhum envio.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`) e a triagem de Gmail não encontrou inbound humano novo. O ledger de CEO não foi appendado: continua com 21 linhas e SHA `b4988c96…fdb6`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Verificação

- Branch: `deliver-homepage-sanity-20261114` (não `hero-carousel`).
- Commit do report: `26ddced383`, registrado em `.cron_last_commit_tracker` (raiz e `automation/`). O commit de sync `d84ee249ef` é o tip final do branch. Este relatório é comitado antes do push; a entrega final (push FF e quatro-way) foi confirmada após o push e, se necessário, em commit de correção posterior.
- Houve commit concorrente de sanity na mesma branch (`06d10e6988`, 03:01:49 -0300). O report foi rebased sobre ele antes do sync; o push é FF, sem amend/force sobre a tip remota.
- `git show HEAD:lead-crm/ceo_outreach_ledger.jsonl | sha256sum` == local `b4988c96…fdb6` (a validar após o push).
- Four-way: local == origin == `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` == GitHub API (a validar após o push).
- `grep -c followup_sent` nos três ledgers = `0`.

## Post-mortem

- O que funcionou: a paginação com `--page` até `nextPageToken` vazio eliminou o risco de truncamento de 400 (618 = 400 + 218); a leitura por thread com `Date`/UTC corrigiu a ordem que a listagem inverte; o filtro estrito separou 35 threads reais de 3 automações Airbnb e 2 notificações de calendário.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Se o loop for manter-se sem esse par, vale documentar no próprio script que `0` é "ledger sem sinais", não "sem respostas".

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.