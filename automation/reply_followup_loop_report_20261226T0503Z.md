# Reply-followup loop — 2026-12-26T0503Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T05:00:53.192966+00:00",
  "run_id": "20261226-050053",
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

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h` paginada com `--max 400` + `--page`: **626 mensagens em 2 páginas, `nextPageToken` vazio, rc 0** (sem truncamento; 400 + 226). A listagem tem **489 threads**.

Distribuição das 626 mensagens:

| Categoria | Msgs | Natureza |
|---|---:|---|
| `kleber@ziontechgroup.com` (`SENT`) | 208 | enviados pelo Kleber |
| internos (`carlos@` 201, `mariana.pimentel@`/`commercial@`/outros 18) | 219 | internos |
| automações/marketing/bounces externas | 199 | GitHub/CI (97), OpenAI (40), bounces `googlemail` (15), Airbnb (13), Gmail pessoal (6), x.ai (3), TikTok (2), Google (2), LogBrew (2), demais 1 cada |
| **humanos externos** | **16 threads não-ruído** | 8 threads de negócio lidas por inteiro (abaixo) + 5 de trânsito/recrutamento/lembrete + 2 de automação x.ai |

Filtros: `SENT`, self (`kleber@ziontechgroup.com`), internos (`@ziontechgroup.com`), bounces (`mailer-daemon`, `Delivery Status Notification`, `Undelivered Mail Returned`), notificações de calendário, GitHub/CI (`kilo-code-bot`, `github-actions[bot]`, `notifications@github.com`), LinkedIn/Duolingo/PlayStation/XING/TikTok job alerts e newsletters por header/domínio. Leitura por thread de cada remetente externo não-automático, com a última mensagem ordenada por `Date`/UTC (não pela ordem da listagem).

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
| `1a2afc81ce263b1e` | SimTax — Rita Alves (`comercial@simtax.com.br`) | 26/12 00:37:40Z (férias 21/12/2026–03/01/2027) | Ausência/automática. Não responder agora; reavaliar após 04/01/2027 se houver nova demanda. |

Outras threads externas classificadas (sem reply): `1a2ad117b999953e` (alerta de licitações do Portal de Compras Públicas), `1a2ad0145132cc03` (lembrete automático do Hemmersbach para assinatura), `1a2b0a98e0a7d7ea` (candidatura a vaga de estágio/júnior enviada a `commercial@` — recrutamento, não relação comercial), `1a2ad20ad4928114` (mensagem automática da Homer, `Precedence: bulk`/`List-Unsubscribe` — agradecimento de parceria, não reply), `1a2ad209308b42ec` (marketing do Telcabos, destinado a `commercial@`), `1a2ae088897079ce` (relatório de spam do grupo comercial), `1a2ac2196163b6d6` (política de privacidade da PlayStation), `1a2adac13cfe353e` e `1a2ad2f2247fa2c8` (automações x.ai/Grok), `1a2abe27db3cf0d6` (aniversário do Xing), além de 131 threads de GitHub/CI, bounces e notificações de calendário. Nenhuma pede resposta do Kleber.

Observação de ordem: a listagem do `gog` não é cronológica e os `date` vêm com o offset do remetente; a última mensagem foi determinada por `Date`/UTC em cada thread. Em `1a2adb40a90a6acb`, por exemplo, as mensagens internas de Mariana (21:02:47Z) são a última, depois das trocas com Leonardo. Em `1a2ae004865ad391`, a mensagem final é a nota interna do Carlos (02:30:36Z), depois do envio do Kleber (02:11:30Z).

Bounces operacionais (nenhum reply): 15 mensagens / 13 threads, todos envios outbound antigos — endereços inválidos (`novisistemas`, `nexfar`, `machineengenharia`, `allfastinfo`, `infonet-isp`, `comandosvr`, `gtsicorporate` — domínio sem MX, `wdevsistemas`), temporários (`biofibra` caixa cheia 451; `astralcloud` relay access denied 454, retry em até 30h), 1 por cota (`cybertechnet` 552 5.2.2), 1 mal configurado (`estokar` 554 5.7.1) e 1 bloqueado (`gruppy` 550 5.4.1). Tratar como higiene de lista/retry posterior; não responder por e-mail.

## Ações manuais

- **Nenhum envio.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`) e a triagem de Gmail não encontrou inbound humano novo. O ledger de CEO não foi appendado: continua com 21 linhas e SHA `b4988c96…fdb6`.
- `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`).

## Verificação

- Branch: `deliver-homepage-sanity-20261114` (não `hero-carousel`).
- Commit do report: `d105963244095f7ea2a13ebc5f87585c5784fdb5`; SHA-256 do arquivo nesse commit: `1379272652e212e354a43d649fc542b4dee5206e557f462bab6967d4bcead171`. Os dois `.cron_last_commit_tracker` receberam `d105963244` (convenção do repo: SHA de commit, não hash de arquivo — ver `38aaee2466`). Esta linha é correção posterior; o commit de correção e o sync são registrados nos passos seguintes.
- `git show HEAD:lead-crm/ceo_outreach_ledger.jsonl | sha256sum` == local `b4988c96…fdb6`.
- Four-way: local == origin == `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` == GitHub API (commit do report e commit de sync).

## Post-mortem

- O que funcionou: a varredura paginada (2 páginas, token esgotado) eliminou o risco de truncamento de 400; a leitura por thread com `Date`/UTC corrigiu a ordem que a listagem inverte.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `reply_signals_found=0` só é confiável porque a triagem independente roda sempre no mesmo ciclo. Se o loop for manter-se sem esse par, vale documentar no próprio script que `0` é "ledger sem sinais", não "sem respostas".

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.