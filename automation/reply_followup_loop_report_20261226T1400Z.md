# Reply-followup loop — 2026-12-26T1400Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 24h (647 mensagens / 521 threads / 19 candidatos com último externo) + incrementais 1h (12/11/0) e 2h (41/39/1) → 0 envios manuais; ledger de CEO inalterado (23 linhas / SHA `7878f1b2…`); backlog/roteiro de 8 fios (1 AMM Carlos-owned, 2 internos Mariana/Carlos, 1 Airbnb 5 suítes app/verify, 4 consultas Airbnb app-side — 1 duplicada) + 3 DSN de bounce como higiene, não reply.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T14:00:52.359930+00:00",
  "run_id": "20261226-140052",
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

| Ledger | Linhas | SHA-256 | Último ts / status |
|---|---:|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z (`sent`, SimTax) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z (`sent`) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_manual_send`, `draft_ceo_reply`, `analysis_only` ou `sent` de envios anteriores — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janelas de cobertura

- **24h** (`newer_than:24h`), paginado com `--max 400` e `--page` até `nextPageToken` vazio: **647 mensagens / 521 threads / 19 candidatos** com último externo. Duas páginas (400 + 247), token vazio; sem truncamento.
- **1h** (`newer_than:1h`): 12 mensagens / 11 threads / **0 candidatos**; token vazio. Fecha 13:00–14:00Z.
- **2h** (`newer_than:2h`): 41 mensagens / 39 threads / **1 candidato** (AMM, 12:33Z, já classificado como backlog Carlos-owned); token vazio.

A janela de 24h cobriu 25/12 14:00Z–26/12 14:00Z; o 1h fechou a última hora; o 2h incluiu o AMM de 12:33Z, já conhecido. Nenhum inbound novo clara entre 13:00Z e 14:00Z.

### 19 candidatos com último externo

| Thread | Último (-03) | Remetente | Classificação | Ação |
|---|---|---|---|---|
| `1a2ada54cb465241` | — | Mail Delivery Subsystem <mailer-daemon@googlemail.com> | DSN bounce — higiene, não reply | List hygiene / retry later; never reply |
| `1a2b002ad5146810` | — | Mail Delivery Subsystem <mailer-daemon@googlemail.com> | DSN bounce — higiene, não reply | List hygiene / retry later; never reply |
| `1a2b046a88eccf39` | — | Mail Delivery Subsystem <mailer-daemon@googlemail.com> | DSN bounce — higiene, não reply | List hygiene / retry later; never reply |
| `1a2adae29f8523ec` | 25/12 11:50 | Google Calendar <calendar-notification@google.com> | Google Calendar automation | Ignorar |
| `1a2ae1e9845520b0` | 25/12 13:52 | Airbnb <automated@airbnb.com> | Airbnb payment notification | Ignorar |
| `1a2ae2d05e87a098` | 25/12 14:08 | Airbnb <automated@airbnb.com> | Airbnb guest inquiry notification | App-side reply; no email send |
| `1a2a90b77a475113` | 25/12 15:10 | Airbnb <express@airbnb.com> | Airbnb existing guest thread — closed by guest | No action |
| `1a2aeb804f17cbdf` | 25/12 16:40 | Airbnb <automated@airbnb.com> | Airbnb check-in reminder | Ignorar |
| `1a2aec0f4624b9d5` | 25/12 16:50 | Google Calendar <calendar-notification@google.com> | Google Calendar automation | Ignorar |
| `1a2aeebb3e82030f` | 25/12 17:36 | Airbnb <automated@airbnb.com> | Airbnb guest inquiry notification | App-side reply; no email send |
| `1a2adb40a90a6acb` | 25/12 18:02 | Mariana Pimentel <mariana.pimentel@ziontechgroup.com> | Internal Mariana/Carlos thread | Route to Carlos/SDM; not Kleber reply |
| `1a2add56aa0645f7` | 25/12 18:03 | Mariana Pimentel <mariana.pimentel@ziontechgroup.com> | Internal Mariana/Carlos thread | Route to Carlos/SDM; not Kleber reply |
| `1a2af15317124b6a` | 25/12 18:22 | Daniel Esteves no TikTok <notification@service.tiktok.com> | TikTok social notification | Ignorar |
| `1a2af30c91d75b17` | 25/12 18:52 | Airbnb <automated@airbnb.com> | Airbnb guest inquiry notification | App-side reply; no email send |
| `1a2af8ad934159e8` | 25/12 20:30 | Airbnb <automated@airbnb.com> | Airbnb guest inquiry notification | App-side reply; no email send |
| `1a2afb93b9205428` | 25/12 21:21 | Airbnb <automated@airbnb.com> | Airbnb review comment notification | Ignorar |
| `1a2a87ddd9b9d865` | 25/12 21:48 | Airbnb <express@airbnb.com> | Airbnb existing guest thread — app/verify backlog | Verify reply/date release in Airbnb app |
| `1a2affa20f587e98` | 25/12 22:32 | TikTok <notification@service.tiktok.com> | TikTok social notification | Ignorar |
| `1a2ae004865ad391` | 26/12 09:33 | Armando  Mouaness <amohamed@ammsolutions.com.br> | AMM thread — Carlos-owned backlog | Route to Carlos/Commercial; no Kleber send |

Distribuição das 19: 3 DSN; 2 Google Calendar; 1 pagamento Airbnb; 4 consultas Airbnb (Sthefany, Denise, Fernanda, Ana Laura); 2 threads Airbnb existentes (Bianco fechado pelo hóspede, Juliana app/verify); 1 lembrete de check-in; 1 comentário de review; 2 internos Mariana/Carlos; 2 TikTok; 1 AMM. Soma 19.

### Bounces / DSN (higiene, não reply)

3 threads `Delivery Status Notification (Failure)` de `mailer-daemon@googlemail.com` na janela: `1a2ada54cb465241` (contato@comandosvr.com.br, 550 address not found), `1a2b002ad5146810` (contato@nexfar.com.br, address not found), `1a2b046a88eccf39` (comercial@novisistemas.com.br, address not found). Classificar como invalid/blocked/misconfigured/temporary e tratar como higiene de lista ou retry posterior; nunca como reply.

### Correção vs 13:00Z

A varredura de 08:08Z incluía 4 notificações de consulta Airbnb (`automated@airbnb.com`: Sthefany, Denise, Fernanda, Ana Laura) que o relatório de 13:00Z omite por filtro de domínio. A leitura dos corpos confirma que são consultas reais: 2 factuais (Sthefany — distância da praia; Fernanda — serviço de praia/piscina aquecida) e 2 de preço para 20 pessoas (Mariana, Ana Laura); Denise é duplicata da thread Juliana/5 suítes (mesma família, datas e propriedade). Não houve envio; ficam no backlog app-side. Regra: não filtrar domínio de empresa real como automático; classificar por remetente/automação/assunto/corpo.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO.
- **Gap de ledger (ciclo anterior):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira. Registrar o gap, não duplicar envio.
- **Roteiro para terceiros:** AMM → Carlos/Commercial; Mariana/FGV e Mariana/Leonard → Carlos/SDM; 4 consultas Airbnb → app/booking; Denise → duplicata de Juliana. Nenhum envio do Kleber neste ciclo.

## Ledger de CEO (sem alteração)

- 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff (`git status` limpo para o arquivo).
- Última linha: `ts=2026-12-26T11:14:40+00:00`, `to=comercial@simtax.com.br`, `thread_id=1a2afc81ce263b1e`, `message_id=1a2b20f5b9fbe5ce`, `status=sent` (envio manual do ciclo 1101Z, anterior a esta execução).
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).

## Backlog / roteiro

- **AMM Solutions** (`1a2ae004865ad391`): último inbound 26/12 12:33:13Z TO `carlos@`, Kleber em Cc; Kleber respondeu 02:11:30Z (ledger line 21) e Carlos 02:30:36Z. Fio atual do Carlos; rotear a Carlos/Commercial. Sem envio do Kleber.
- **FGV / Mariana Pimentel** (`1a2add56aa0645f7`): fio interno Carlos/Mariana, última 25/12 21:03:32Z ("Favor manter essas respostas apenas internamente"). Kleber não é dono; rotear a Carlos/SDM.
- **Leonard Fuchs / Mariana** (`1a2adb40a90a6acb`): fio interno Carlos/Mariana/Leonard, última 25/12 21:02:47Z ("Favor não fazer o envio de e-mail ao técnico"). Kleber não é participante; rotear a Carlos/SDM.
- **Airbnb — Casa com 5 suítes / Juliana** (`1a2a87ddd9b9d865`): última mensagem 25/12 21:48:41Z "Okkkk / Obrigada"; hóspede pediu confirmação de entrada no dia 15/01 após 16:00 e liberação da data na plataforma. Resposta/liberação deve ser feita no app do Airbnb; e-mail é notificação. Verificar antes de 15/01.
- **Airbnb / Sthefany** (`1a2ae2d05e87a098`): consulta inicial 25/12 14:08:34Z — "a casa é pé na areia? quantos metros da praia?". Pergunta factual; precisa de dado/dados da propriedade ou verificação antes de responder. Resposta no app do Airbnb; sem preço/estoque/reserva.
- **Airbnb / Denise** (`1a2aeebb3e82030f`): consulta 25/12 20:36:50Z — irmã de Juliana, mesma possibilidade de entrada no dia 15 após 16h. `duplicate_thread` da thread Juliana/5 suítes; não reenviar, incorporar ao backlog de Juliana.
- **Airbnb / Fernanda** (`1a2af30c91d75b17`): consulta 25/12 21:52:18Z — "dentro do condomínio de Riviera? tem serviço de praia? a piscina é aquecida?". Pergunta factual; precisar de dado/dados da propriedade ou verificação antes de responder. Resposta no app; sem compromisso.
- **Airbnb / Ana Laura Canale** (`1a2af8ad934159e8`): consulta 25/12 23:30:40Z — "acréscimo de valor para 20 pessoas?". Pergunta comercial; cotação pendente, sem preço sem aprovação. Resposta no app; sem reserva/despacho/aprovação.
- **Fechados por resposta do Kleber/Carlos (não reabertos):** FoxTI (`1a2a6a6c36d29f9e`), SimTax (`1a2afc81ce263b1e`), Ameta (`1a2aee384827db38`), Rohan (`1a2b0a98e0a7d7ea`, gap do 2º envio), FL Tecnologia (`1a2af2a0e52b9b6a`), LogBrew (`1a2ad709c2cb6724`), BTX (`1a264691f3666abc`), Otto's (`1a2aac8844821afc`), Bianco (`1a2a90b77a475113`). Sem ação imediata.
- **Notificações/marketing/bounce:** Google Calendar checkpoint/cadência, pagamento Airbnb, lembrete de check-in, comentário Melina, TikTok Daniel/iskey, 3 DSN. Ignorar/higiene.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 24h = 647 msgs / 521 threads / 19 candidatos (2 páginas, token vazio); 1h = 12/11/0; 2h = 41/39/1 (AMM); soma por categoria = 19.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `__pycache__`/arquivos `.gmail_*`/relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`).

## Post-mortem

- O que funcionou: a paginação por token (400 + 247, token vazio) capturou as 647 mensagens sem truncamento; a leitura do thread corrigiu a visão de To/Cc que o `messages list` omitia; a classificação por último remetentente/horário, não por snippet, distinguiu consultas reais de notificações e agradecimentos; a leitura dos corpos dos 4 fios Airbnb revelou 2 factuais, 2 de preço e 1 duplicata.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `0` só é confiável porque a triagem independente roda no mesmo ciclo. Uma varredura completa de 24h a cada hora custa ~2 min e 647 mensagens; alternativa é scan completo diário + janelas incrementais horárias. Também: o filtro de domínio `automated@airbnb.com` no relatório de 13:00Z omitiu 4 consultas reais; a classificação deve usar remetente/automação/assunto/corpo, não só o domínio.

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.
- GAP: relatório de 13:00Z omitiu 4 notificações de consulta Airbnb por filtro de domínio. Ação: corrigir a classificação e registrar as 4 no backlog app-side; sem reenvio.
- GAP: Rohan — segundo envio manual fora do ledger. Ação: registrar toda mensagem manual (ou reconciliar por thread/Message-ID) antes do próximo ciclo; sem reenvio.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T1400Z.md`
- Commit: `chore(reply-followup): report 20261226T1400Z (0 loop signals, Gmail 24h scan 647/521, 19 candidates, 1h/2h 0/1, 0 manual sends, ledger unchanged)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T1400Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API após o push.