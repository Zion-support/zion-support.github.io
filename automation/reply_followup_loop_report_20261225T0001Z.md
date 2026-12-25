# Reply-followup loop — 2026-12-25T0001Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-25T00:01:00.580486+00:00",
  "run_id": "20261225-000100",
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

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Os três existem na raiz do repo e não foram alterados nesta execução — nenhum registro novo depois do último envio manual (Lanworks, 2026-12-24T11:06:20Z). Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real.

| Ledger | Linhas | SHA-256 (16) | Último ts | Diff |
|---|---:|---|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 20 | `74021a7ccc118754` | 2026-12-24T11:06:20Z | vazio |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9f` | 2026-07-15T14:48:34Z | vazio |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec` | — (linha mais recente 2026-12-23) | vazio |

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:24h` paginada com `--max 400` + `--page`: **567 mensagens únicas em 2 páginas, `nextPageToken` vazio, rc 0** (sem truncamento: 2 páginas consumidas, token esgotado).

Filtros: self (`kleber@ziontechgroup.com`), `SENT`, notificações/automação (`notifications@github.com`, `noreply@tm.openai.com`, `mailer-daemon@googlemail.com`, `calendar-notification@google.com`, `messages-noreply@linkedin.com`, `notification@service.tiktok.com`, `sc-noreply@google.com`, `noreply@email.openai.com`, `noreply@mail.lineup.surf`, `noreply@x.ai`, `no-reply@wincher.com`, Airbnb automático/edição). Leitura por thread de cada remetente externo, com a última mensagem ordenada por `Date`/UTC (não pela ordem da listagem).

Distribuição dos 567 mensagens por remetente (32 remetentes externos não-automáticos + 11 internos/automação):

| Categoria | Msgs | Natureza |
|---|---:|---|
| `carlos@ziontechgroup.com` | 199 | interno (Carlos) |
| `notifications@github.com` | 168 | automação GitHub/CI |
| `noreply@tm.openai.com` | 57 | automação (task updates) |
| `commercial@ziontechgroup.com` | 2 | interno (Commercial) |
| `airbnb` (express/automated) | 7 | reservas/operacional |
| `samsunglatam@br.email.samsung.com` | 1 | promoção |
| `hello@updates.geekflare.com` | 2 | newsletter |
| `hello@duolingo.com` | 1 | newsletter |
| `edm@ripcurl.com` | 1 | newsletter |
| 24 remetentes externos comerciais | 25 msgs / 25 threads | ver abaixo |

Total de threads externas humanas lidas: **25** (todas as mensagens dos 24 remetentes externos).

Resultado: **0 mensagens externas humanas novas que exijam resposta**. Todas as 25 threads terminam em (a) mensagem do Kleber ou do Carlos, ou (b) conteúdo informacional/promoção que não pede ação.

Thread por thread (última mensagem em UTC, remetente da última):

| Thread | Remetente externo | Última | Quem fechou |
|---|---|---|---|
| `1a2a21fb5e1e5dd7` EBS Soldas | vendas@ebssoldas.com.br | 24/12 02:26Z | Kleber (02:26Z) — encerrada |
| `1a2a3d41da710f39` Calriz | carlos@calriz.com | 24/12 02:39Z | Kleber (02:39Z) — encerrada |
| `1a160b2f556fa5d1` CoelhoLog | bruno@coelholog.com.br | 24/12 04:01Z | Carlos (04:01Z) — encerrada |
| `1a2a690c449e0a56` Equilab | contato@equilabsolucoes.com.br | 24/12 05:40Z | automática ("Resposta automática") — sem ação |
| `1a2a6b5784ca79c0` Metalsulitajuba | orcamento@metalsulitajuba.ind.br | 24/12 06:20Z | "Recesso de fim de ano" — informacional |
| `1a2a74977a71e3aa` Makeitfuture | contact@makeitfuture.com | 24/12 09:02Z | e-mail de marketing ("The 32 deals our CRM missed") — sem ação |
| `1a2a763532f29f36` OMC Cloud | lavie@omc.cloud | 24/12 09:30Z | felicitação de fim de ano — sem ação |
| `1a2a765df69446a1` Renewtech | sales@renewtech.com | 24/12 09:40Z | Carlos (09:40Z) — encerrada |
| `1a2a7829fc7c3034` Restaurante Jangada | atendimento@restaurantejangada.com.br | 24/12 10:04Z | oferta de ceia de Natal — sem ação |
| `1a2a7b060085b85e` Performax | airan@performax.com.br | 24/12 10:54Z | notícia da Res. Cofeci 1.582/2026 — informacional |
| `1a2a7bb1093b08b3` Lanworks (duplicata) | loja@lanworks.com.br | 24/12 11:06Z | duplicata do fio atendido 11:06:20Z (`1a2a2db2c9af084c`, msg `1a2a7bb02b08acfc`) — não reenviar |
| `1a2a6eb6e924e68c` Loja Daniele | sac@lojadaniele.com.br | 24/12 11:19Z | Carlos (11:19Z) — encerrada |
| `1a2a7ec918e47fcc` Homer | ajuda@homer.com.br | 24/12 12:00Z | newsletter/prospecção — sem ação |
| `1a2a7f9a48617d15` Rei dos HDs | reidoshds@reidoshds.com.br | 24/12 12:33Z | externo (12:33Z), fora de estoque — decisão comercial pendente, rotear a Carlos/Commercial |
| `1a2a82547a25635f` Canary | hello@canary.is | 24/12 13:01Z | lembrete promocional — sem ação |
| `1a2a82d4edf489fc` Legalys | comunicaciones@legalys.com.pa | 24/12 13:11Z | boletim/felicidades — sem ação |
| `1a2a832692016f21` ICRO Digital | rodolfo.camargos@icrodigital.com | 24/12 13:16Z | felicitação de fim de ano — sem ação |
| `1a2a83b581ddf145` YKP | marketing@ykp.com.br | 24/12 13:26Z | felicitação de fim de ano — sem ação |
| `1a2a85a8ae7da30f` D2W | vendas@d2w.ind.br | 24/12 14:00Z | felicitação — sem ação |
| `1a2a862d06b7c508` Qatar Airways | discover@qrgroup.qatarairways.com | 24/12 14:09Z | promoção festiva — sem ação |
| `1a2a8e377ba98633` Homer (2) | ajuda@homer.com.br | 24/12 16:30Z | prospecção de site para corretor — sem ação |
| `1a28b378edb26f1d` MOMENT | atendimento@momentsolucoesdigitais.com.br | 24/12 17:45Z | Carlos (17:45Z) — encerrada |
| `1a2a6a6c36d29f9e` FoxTI | atendimento@foxti.com.br | 24/12 18:27Z | Carlos (18:27Z) — encerrada |
| `1a2652de1144f688` HCLTech | shriparna.bhatt@hcltech.com | 24/12 19:13Z | Carlos (19:13Z) — encerrada |
| `1a2a9a457104d126` Richard Vieira | richard.tktkshop@gmail.com | 24/12 20:00Z | externo (20:00Z), prospecção a frio de imóveis — fora do escopo do loop |

Observação de ordem: a listagem do `gog` não é cronológica e os `date` vêm com o offset do remetente; a última mensagem foi determinada por `Date`/UTC em cada thread. Em `1a2a7f9a48617d15` o fio do Carlos (04:14:44 -0800 = 12:14:44Z) vem antes do retorno do Rei dos HDs (09:33:36 -0300 = 12:33:36Z).

## Ações manuais

Nenhum envio. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` nos três ledgers por design (sends manuais usam `status: sent`, não `followup_sent`).

## Backlog

- **Rei dos HDs** (`1a2a7f9a48617d15`): 12:33Z — não têm o modelo solicitado (Crucial X9 Pro 4 TB, PN CT4000X9PROSSD9). Thread do Carlos com Kleber como remetente da cotação; decisão de alternativa/compra é comercial. Rotear a Carlos/Commercial. Sem resposta do Kleber.
- **Lanworks** (`1a2a7bb1093b08b3`): 11:06Z é duplicata do fio atendido 11:06:20Z. Logar `duplicate_thread`; não reenviar.
- **Airan Pires / Performax** (`1a2a7b060085b85e`): notícia normativa (Cofeci 1.582/2026), sem pergunta ou pedido. Sem resposta.
- **Richard Vieira / Praia Digital** (`1a2a9a457104d126`): 20:00Z, prospecção a frio sobre páginas de imóveis para imobiliárias em Bertioga. Não é cliente e não é pedido comercial; fora do escopo do loop, segue no backlog manual.
- **CoelhoLog** (`1a160b2f556fa5d1`), **MOMENT** (`1a28b378edb26f1d`), **FoxTI** (`1a2a6a6c36d29f9e`), **HCLTech** (`1a2652de1144f688`), **Loja Daniele** (`1a2a6eb6e924e68c`), **Renewtech** (`1a2a765df69446a1`), **Calriz** (`1a2a3d41da710f39`): threads fechadas por última mensagem interna do Carlos (Kleber em Cc/remetente); rotear a Carlos/Commercial.
- **EBS Soldas** (`1a2a21fb5e1e5dd7`): resposta do Kleber 02:26Z; thread encerrada.
- **Informacionais/promoções** (Equilab, Metalsulitajuba, Makeitfuture, OMC Cloud, Restaurante Jangada, Homer ×2, Canary, Legalys, ICRO, YKP, D2W, Qatar Airways): sem ação.
- **Airbnb operacional** (7 msgs): reservas/avisos; verificar no app. Não responder por email.
- **GitHub/CI** (168 msgs) e **OpenAI task updates** (57): ruído de automação; sem ação.
- **Novos itens comerciais neste ciclo: nenhum.** O backlog não ganhou itens de reply.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio, última linha 2026-12-24T11:06:20Z.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 567 mensagens / 2 páginas / `nextPageToken` vazio; 32 remetentes externos não-automáticos (24 em EXTS, 8 recusados: 2 internos + Airbnb ×7 + ripcurl + duolingo + geekflare + samsung); 25 threads externas lidas e última mensagem conferida por `Date`/UTC; 0 externas humanas a responder.
- `git status`: `outreach-send-log.jsonl` modificado (pré-existente, não tocado) e artefatos de scan não rastreados; relatório explícito; ledgers limpos.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit).

## Post-mortem

Loop healthy e sem envios, como esperado em fim de ano. A varredura de 24h (2 páginas, token esgotado) e a leitura das 25 threads mostraram que não houve nenhuma resposta comercial humana do Kleber desde o último envio manual (11:06Z) — inclusive nenhum retorno a REI DOS HDS, Lanworks ou ao fio do HCLTech depois das respostas do Carlos. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só; a varredura independente é o que fecha a triagem. Um achado de processo: os dois ledgers auxiliares continuam com 1 e 11 linhas e sem diffs, o que indica que o script só appenda em `ceo_outreach_ledger.jsonl` — gap de rastreabilidade menor, mas real, para o próximo ciclo. Nenhum envio é o resultado correto; o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261225T0001Z.md`
- Commit: `chore(reply-followup): report 20261225T0001Z (0 sends, Gmail 24h scan, 25 threads)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261225T0001Z`
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
