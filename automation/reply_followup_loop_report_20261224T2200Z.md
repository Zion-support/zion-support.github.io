# Reply-followup loop — 2026-12-24T2200Z

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`):

```json
{
  "ts": "2026-12-24T22:00:38.570886+00:00",
  "run_id": "20261224-220038",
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

Conta: `kleber@ziontechgroup.com`. Scan de `newer_than:24h`: a primeira página com `--max 400` trouxe 400 mensagens com `nextPageToken` preenchido; usei `--all`, que retornou **560 mensagens / 422 threads / `nextPageToken` vazio / 0 erros de leitura**. 90 mensagens com label `SENT`.

Filtros aplicados: self (`ziontechgroup.com`), notificações/automação (`notifications@github.com`, `github-actions[bot]`, `kilo-code-bot[bot]`, `calendar-notification@google.com`, `automated@airbnb.com`, `mailer-daemon@googlemail.com`), newsletters/promoções por assunto. Resultado: **241 mensagens não-self/não-automáticas em 216 threads**, sendo **44 mensagens externas não automáticas em 41 threads**.

- 33 threads com última mensagem externa; 8 com última mensagem interna (7 do Carlos, 1 do Kleber).
- Última mensagem externa humana: **Richard Vieira, 2026-12-24 20:00:48Z** (prospecção a frio, já no backlog).
- **Nenhuma mensagem externa humana depois de 20:01Z** — o delta 21:01Z → 22:00Z tem 0 respostas comerciais externas.
- Nota de contagem: os totais diferem do relatório de 21:01Z (575/428) porque a janela desliza uma hora e esta passada usou `--all` com filtros consistentes; o critério de decisão é o máximo de timestamp externo parseado, não o total.

### Threads externas mais recentes (última mensagem externa, UTC)

| Thread | Última externa (UTC) | Remetente | Assunto | Ação |
|---|---|---|---|---|
| `1a2a9a4571` | 2026-12-24T20:00 | richard.tktkshop@gmail.com | interesse em um imóvel | Prospecção a frio (Praia Digital) — backlog manual; sem auto-resposta |
| `1a2a98d0d8` | 2026-12-24T19:35 | samsunglatam@br.email.samsung.com | CORRE! Natal Samsung com até 55% OFF | Promoção/newsletter/automação — sem ação |
| `1a2a90b77a` | 2026-12-24T17:13 | express@airbnb.com | RE: Reserva para Mansão espaçosa e única de 3 andares na Riviera., 29–5 jan. | Airbnb operacional — app, não email |
| `1a2a87ddd9` | 2026-12-24T17:06 | express@airbnb.com | RE: Pré-aprovação para Casa com 5 suítes na Riviera de São Lourenço., 16–20 jan. | Airbnb operacional — app, não email |
| `1a2a8f8bed` | 2026-12-24T16:53 | automated@airbnb.com | Enviamos um pagamento de R$ 7.288,21 BRL | Airbnb operacional — app, não email |
| `1a2a8e377b` | 2026-12-24T16:30 | ajuda@homer.com.br | Seu site de corretor, grátis para sempre | Promoção/newsletter/automação — sem ação |
| `1a2a8dbc89` | 2026-12-24T16:21 | express@airbnb.com | RE: Reserva para Casa com 5 suítes na Riviera de São Lourenço., 27 dez–3 jan. | Airbnb operacional — app, não email |
| `1a2a8bee74` | 2026-12-24T15:50 | calendar-notification@google.com | Notification: 💼 Zion discovery pipeline review (weekly automation) | Promoção/newsletter/automação — sem ação |
| `1a2a888005` | 2026-12-24T14:50 | calendar-notification@google.com | Notification: ⚙️ Zion CEO-ops checkpoint (daily automation) | Promoção/newsletter/automação — sem ação |
| `1a2a862d06` | 2026-12-24T14:09 | discover@qrgroup.qatarairways.com | Kleber, espalhe um pouco do espírito festivo | Promoção/newsletter/automação — sem ação |
| `1a2a85a8ae` | 2026-12-24T14:00 | vendas@d2w.ind.br | Feliz Natal! 🎄 Um recado especial da D2W | Promoção/newsletter/automação — sem ação |
| `1a2a84d2ed` | 2026-12-24T13:45 | automated@airbnb.com | 9 hóspedes estão aguardando seu comentário | Airbnb operacional — app, não email |
| `1a2a83b581` | 2026-12-24T13:26 | marketing@ykp.com.br | 🎄Kleber, desejamos um Feliz Natal e um Próspero Ano Novo! ✨ | Promoção/newsletter/automação — sem ação |
| `1a2a832692` | 2026-12-24T13:16 | rodolfo.camargos@icrodigital.com | FELIZ NATAL E BOAS FESTAS - CLIENTES E PARCEIROS ICRO DIGITAL | Enviado para outro endereço (rodolfocamargos@outlook.com), não é fio do Kleber — sem ação |
| `1a2a82d4ed` | 2026-12-24T13:11 | comunicaciones@legalys.com.pa | ¡Felices fiestas y próspero Año Nuevo! 🎄 | Promoção/newsletter/automação — sem ação |
| `1a2a825a4d` | 2026-12-24T13:02 | hello@updates.geekflare.com | Find the pages on your website, including broken ones | Promoção/newsletter/automação — sem ação |
| `1a2a82547a` | 2026-12-24T13:01 | hello@canary.is | [Reminder] Activate Video Features And Save 50% | Promoção/newsletter/automação — sem ação |
| `1a2a81fcc0` | 2026-12-24T12:56 | notification@service.tiktok.com | 👤 Você conhece luci barbosa? | Promoção/newsletter/automação — sem ação |
| `1a2a7f9a48` | 2026-12-24T12:33 | reidoshds@reidoshds.com.br | Re: Zion \| Cotação de 1 SSD portátil Crucial X9 Pro 4 TB | Cliente: fora de estoque do modelo; thread do Carlos (Kleber Cc) — rotear/encerrada |
| `1a2a7ec918` | 2026-12-24T12:00 | ajuda@homer.com.br | Kleber, aproveite as pausas para se atualizar sobre o mercado. | Promoção/newsletter/automação — sem ação |
| `1a2a7c2d60` | 2026-12-24T11:14 | hello@updates.geekflare.com | Our Christmas gift: 50% off, until Dec 26 | Promoção/newsletter/automação — sem ação |
| `1a2a7bb109` | 2026-12-24T11:06 | loja@lanworks.com.br | Procedimento para consulta de preços na Lanworks | Respondido 11:06:20Z (ledger 1a2a7bb02b08acfc); duplicata — não reenviar |
| `1a2a7b0600` | 2026-12-24T10:54 | airan@performax.com.br | Creci em outro estado sem 2ª anuidade | Promoção/newsletter/automação — sem ação |
| `1a2a78ab8d` | 2026-12-24T10:13 | automated@airbnb.com | Juliana enviou uma consulta para 16–20 de jan. de 2027 | Airbnb operacional — app, não email |
| `1a2a7829fc` | 2026-12-24T10:04 | atendimento@restaurantejangada.com.br | Últimas horas para encomendar sua ceia de Natal! | Promoção/newsletter/automação — sem ação |
| `1a2a763532` | 2026-12-24T09:30 | lavie@omc.cloud | 🎄 Merry Christmas and happy holidays from OMC Cloud | Promoção/newsletter/automação — sem ação |
| `1a2a74977a` | 2026-12-24T09:02 | contact@makeitfuture.com | The 32 deals our CRM missed | Promoção/newsletter/automação — sem ação |
| `1a2a6dac18` | 2026-12-24T07:01 | hello@duolingo.com | Oi, é o Duo. Você ainda quer aprender inglês? 🥺 | Promoção/newsletter/automação — sem ação |
| `1a2a6b5784` | 2026-12-24T06:20 | orcamento@metalsulitajuba.ind.br | Recesso de fim de ano | Promoção/newsletter/automação — sem ação |
| `1a2a690c44` | 2026-12-24T05:40 | contato@equilabsolucoes.com.br | Resposta automática: Equilab \| organização digital de solicitações laboratoriais | Auto-resposta (recesso) — sem ação |
| `1a2a650dfc` | 2026-12-24T04:30 | edm@ripcurl.com | Important update about the Rip Curl Search GPS | Promoção/newsletter/automação — sem ação |
| `1a2a519ad5` | 2026-12-23T22:50 | info@latampassmail.com | Kleber, um novo ano qualificável está chegando ⭐️ | Promoção/newsletter/automação — sem ação |
| `1a264691f3` | 2026-12-23T22:22 | systemsbtx@gmail.com | Re: Consulta de cobertura presencial avulsa em Botucatu | Ack 22:22Z após Kleber 22:08Z — encerrado |

### Threads com última mensagem interna (8)

| Thread | Última interna (UTC) | Autor | Assunto | Situação |
|---|---|---|---|---|
| `1a2652de11` | 2026-12-24T19:13 | Carlos | Re: Projeto Multi Vendor (HCLTech/LD) | Fechado por Carlos; Kleber em Cc |
| `1a2a6a6c36` | 2026-12-24T18:27 | Carlos | Re: Zion RFQ \| FoxTI \| 4 Brocade G610 | Fechado por Carlos após proposta do fornecedor |
| `1a28b378ed` | 2026-12-24T17:45 | Carlos | RES: MOMENT e Zion \| suporte presencial em Marília | Fechado por Carlos |
| `1a2a6eb6e9` | 2026-12-24T11:19 | Carlos | Re: RFQ não vinculante \| 1 HP Z2 Torre G1i \| Lavras/MG | Fechado por Carlos |
| `1a2a765df6` | 2026-12-24T09:40 | Carlos | Re: Zion RFQ \| 4 × Brocade G610 (KC#157935) | Fechado por Carlos |
| `1a160b2f55` | 2026-12-24T04:01 | Carlos | Re: CoelhoLog × Zion \| logística e atendimento técnico | Fechado por Carlos |
| `1a2a3d41da` | 2026-12-24T02:39 | Carlos | Re: Cotação instalação servidores xFusion BSB | Fechado por Carlos |
| `1a2a21fb5e` | 2026-12-24T02:26 | Kleber | RES: EBS Soldas \| ficha digital de cotação | Resposta do Kleber; thread encerrada |

## Ações manuais

Nenhum envio manual. Não houve `send_attempted`, não houve append em `lead-crm/ceo_outreach_ledger.jsonl`, e `grep -c followup_sent` permanece `0` por design (sends manuais usam `status: sent`, não `followup_sent`).

## Backlog

- **Richard Vieira / Praia Digital** (`1a2a9a457104d126`): prospecção a frio sobre páginas de imóveis para imobiliárias em Bertioga. Sem reply automático; revisar manualmente só se houver interesse. Mensagem de 20:00:48Z, antes do ciclo atual.
- **Rei dos HDs** (`1a2a7f9a48617d15`): 12:33Z — "não temos o modelo solicitado no momento" (fora de estoque do Crucial X9 Pro 4 TB). Thread do Carlos, Kleber em Cc; encerrada como indisponível, rotear a Carlos/Commercial. Sem resposta do Kleber.
- **Airbnb operacional** (7 threads): notificações/reservas/pagamentos/avisos; verificar no app se houver resposta pendente. Não responder por email.
- **Lanworks** (`1a2a7bb1093b08b3`): 11:06Z é duplicata do fio atendido 11:06:20Z (`1a2a2db2c9af084c`, mensagem `1a2a7bb02b08acfc`). Não reenviar.
- **BTX Systems** (`1a264691f3666abc`): ack 22:22Z depois do parecer do Kleber 22:08Z; thread fechada, aguardando parecer interno do Kleber sobre a minuta revisada.
- **FoxTI** (`1a2a6a6c36d29f9e`), **MOMENT** (`1a28b378edb26f1d`), **CoelhoLog** (`1a160b2f556fa5d1`), **Calriz** (`1a2a3d41da710f39`), **Projeto Multi Vendor/HCLTech** (`1a2652de1144f688`), **Loja Daniele** (`1a2a6eb6e924e68c`), **Renewtech** (`1a2a765df69446a1`): threads do Carlos (Kleber em Cc), fechadas por última mensagem interna do Carlos; rotear a Carlos/Commercial.
- **EBS Soldas** (`1a2a21fb5e1e5dd7`): resposta do Kleber 02:26Z; thread encerrada.
- **Outbound do Carlos** (pipeline interno, 33 threads no scan anterior): não é backlog do Kleber.
- **GitHub/CI** (notificações de actions/bots): ruído de automação; sem ação.
- **Bounces/delays** (`mailer-daemon@googlemail.com`): sem ação neste ciclo; checar validação de lista antes do próximo envio em massa.
- **Ruído** (promoções Homer/Samsung/Qatar/D2W/YKP/Legalys/Geekflare/Canary/TikTok/Performax/Jangada/OMC/Makeitfuture/Duolingo/Metalsul/Rip Curl/LATAM, calendários, LinkedIn): sem ação.
- **Novos itens neste ciclo:** nenhum. O backlog não ganhou itens comerciais.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: SHA-256 `74021a7ccc118754518d8eb473864a1aa796c21306fd94c5a84da32696a9bd8a`, 20 linhas, `git diff` vazio.
- Ledger `lead-crm/outreach_sent_history.jsonl`: SHA-256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 linha, sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: SHA-256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 linhas, sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 560 mensagens / 422 threads / `--all` / `nextPageToken` vazio / 0 erros; 90 SENT; 241 não-self/não-automáticas em 216 threads; 44 externas não automáticas em 41 threads; 33 com última externa, 8 com última interna; máximo externo 20:00:48Z; 0 externas humanas depois de 20:01Z.
- `git status`: apenas `outreach-send-log.jsonl` modificado (pré-existente) e artefatos de scan não rastreados (262); relatório e ledgers explícitos; ledgers limpos.
- Branch: `deliver-homepage-sanity-20261114` (verificado antes do commit).
- Remote antes do commit: `43e07f2cfdf858895d4f51ca7fb78aaa87f2ad26` = HEAD; remote é ancestral de HEAD.

## Post-mortem

O loop saiu healthy e sem envios, como esperado em fim de ano. A varredura Gmail com `--all` (sem truncamento de 400), filtros de automação e leitura por thread mostrou que, desde 20:01Z, não houve nenhuma resposta comercial humana do Kleber. O loop continua cego ao Gmail, então `reply_signals_found=0` não é prova por si só — a varredura independente é o que fecha a triagem. Nada novo operacionalmente; 0 envios é o resultado correto e o backlog não ganhou itens comerciais.

## Entrega

- Report: `automation/reply_followup_loop_report_20261224T2200Z.md`
- Commit: `chore(reply-followup): report 20261224T2200Z (0 sends, Gmail scan)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261224T2200Z`
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
