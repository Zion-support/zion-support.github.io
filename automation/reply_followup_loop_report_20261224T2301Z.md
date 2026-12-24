# Reply-followup loop — 2026-12-24T2301Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T23:01:17.113057+00:00",
  "run_id": "20261224-230117",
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

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e não tem caminho de leitura do Gmail. Nenhum registro tem status em `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real. O `sent_map` (união dos três ledgers) cobre qualquer destinatário que aparecesse como reply.

| Ledger | Linhas | Status |
|---|---:|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 20 | `sent` 18, vazias 2 |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `send_blocked_analysis` 1 |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `already_sent_ceo_reply` 3, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `sent_found` 1, vazias 3 |

Portanto `reply_signals_found=0` é o resultado do ledger, não prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Janela `newer_than:4h` com `--max 400`: **75 mensagens / 41 threads / `nextPageToken` vazio / rc 0** (sem truncamento: 75 < 400). Diff por conjunto de IDs contra o baseline `.gmail_scan_20261224T2001Z.json` (20:01Z): **52 IDs novos**, 72 que saíram da janela.

Filtros aplicados: self (`ziontechgroup.com`), notificações/automação (`notifications@github.com`, `github-actions[bot]`, `kilo-code-bot[bot]`, `noreply@tm.openai.com`, `messages-noreply@linkedin.com`, `mailer-daemon@googlemail.com`), e leitura por thread de cada ID novo para conferir a última mensagem real.

Distribuição dos 75 mensagens da janela por remetente (9 domínios):

| Remetente | Msgs | Natureza |
|---|---:|---|
| `notifications@github.com` | 26 | automação GitHub/CI |
| `carlos@ziontechgroup.com` | 22 | interno (Carlos) |
| `noreply@tm.openai.com` | 12 | automação (task updates) |
| `kleber@ziontechgroup.com` | 9 | self, `SENT` (outbound) |
| `mailer-daemon@googlemail.com` | 2 | bounces/delays |
| `messages-noreply@linkedin.com` | 1 | automação |
| `richard.tktkshop@gmail.com` | 1 | externo — 20:00:48Z (antes da janela do delta) |
| `samsunglatam@br.email.samsung.com` | 1 | externo — 19:35Z, promoção |
| `shriparna.bhatt@hcltech.com` | 1 | externo — 19:11Z, thread fechada por Carlos 19:13Z |

Resultado: **0 mensagens externas humanas novas depois de 20:01Z**. As 41 threads do delta foram lidas individualmente (última mensagem por `Date`/UTC): todas terminam em notificação de GitHub/CI, task update da OpenAI, LinkedIn, bounce do Google, mensagem interna do Carlos ou `SENT` do Kleber. Nenhuma exige resposta.

Correção de escopo do ciclo anterior: o relatório de 22:00Z usou a varredura de 20:01Z e por isso não viu **9 envios outbound do Kleber entre 21:27:55Z e 21:49:44Z** (VISCORP, Calbrac, Top Locadora, MPCD, Usimeg, Setormec, Copaso, Barbosa Solda e Corte, Teixeiranet), todos `SENT`, n=1, com `Cc: commercial@ziontechgroup.com`. Um deles, **MPCD**, voltou como hard bounce (`Zion/Suppression/Hard Bounce` + `Zion/Delivery Failure - Review`). Esses envios não estão em nenhum dos três ledgers — são gap de registro, não backlog de reply. Não houve resposta de nenhum deles ainda.

## Ações manuais

Nenhum envio. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`).

## Backlog

- **Richard Vieira / Praia Digital** (`1a2a9a457104d126`): última mensagem 20:00:48Z, prospecção a frio sobre páginas de imóveis para imobiliárias em Bertioga. Sem reply; continua no backlog manual, fora do escopo do loop.
- **BTX Systems** (`1a264691f3666abc`): ack 22:22Z após o parecer do Kleber 22:08Z; thread fechada, aguardando parecer interno do Kleber sobre a minuta revisada.
- **Rei dos HDs** (`1a2a7f9a48617d15`): 12:33Z — fora de estoque do Crucial X9 Pro 4 TB; thread do Carlos, Kleber em Cc; rotear a Carlos/Commercial. Sem resposta do Kleber.
- **Airbnb operacional** (7 threads): notificações/reservas/pagamentos/avisos; verificar no app. Não responder por email.
- **Lanworks** (`1a2a7bb1093b08b3`): 11:06Z é duplicata do fio atendido 11:06:20Z (`1a2a2db2c9af084c`, mensagem `1a2a7bb02b08acfc`). Não reenviar.
- **FoxTI** (`1a2a6a6c36d29f9e`), **MOMENT** (`1a28b378edb26f1d`), **CoelhoLog** (`1a160b2f556fa5d1`), **Calriz** (`1a2a3d41da710f39`), **Projeto Multi Vendor/HCLTech** (`1a2652de1144f688`), **Loja Daniele** (`1a2a6eb6e924e68c`), **Renewtech** (`1a2a765df69446a1`): threads do Carlos (Kleber em Cc), fechadas por última mensagem interna do Carlos; rotear a Carlos/Commercial.
- **EBS Soldas** (`1a2a21fb5e1e5dd7`): resposta do Kleber 02:26Z; thread encerrada.
- **Outbound do Carlos** (pipeline interno, 22 mensagens na janela): não é backlog do Kleber.
- **9 outbound do Kleber** (21:27:55–21:49:44Z, listado acima): novos, sem reply; MPCD em hard bounce. Sem ação de reply; possivelmente checar validação de lista antes do próximo envio.
- **GitHub/CI** (notificações de actions/bots): ruído de automação; sem ação.
- **Bounces/delays** (`mailer-daemon@googlemail.com`): MPCD hard bounce + 1 delay; sem ação neste ciclo, mas registrar para validação de lista.
- **Ruído** (LinkedIn, Samsung e demais promos): sem ação.
- **Novos itens comerciais neste ciclo: nenhum.** O backlog não ganhou itens.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail delta: 75 mensagens / 41 threads na janela; 52 IDs novos; 41 threads lidas e última mensagem conferida por `Date`/UTC; 0 externas humanas após 20:01Z; 9 `SENT` do Kleber + 1 hard bounce identificados.
- `git status`: apenas `outreach-send-log.jsonl` modificado (pré-existente) e artefatos de scan não rastreados; relatório explícito; ledgers limpos.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit).

## Post-mortem

Loop healthy e sem envios, como esperado em fim de ano. A varredura delta (4h, `--max 400`, `nextPageToken` vazio) e a leitura das 41 threads mostraram que não houve nenhuma resposta comercial humana do Kleber desde 20:01Z. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. Dois achados de processo: (a) o relatório de 22:00Z ficou preso à varredura de 20:01Z e não viu 9 envios outbound do Kleber 21:27–21:49Z, inclusive um hard bounce; (b) esses 9 envios não estão registrados em nenhum ledger, o que é gap de rastreabilidade para o próximo ciclo. Nenhum envio é o resultado correto; o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T2301Z.md`
- Commit: `chore(reply-followup): report 20261224T2301Z (0 sends, Gmail delta scan)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261224T2301Z`
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.