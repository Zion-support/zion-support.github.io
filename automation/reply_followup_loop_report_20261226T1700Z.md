# Reply-followup loop — 2026-12-26T1700Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 24h + janelas incrementais 2h/1h; 0 envios manuais; ledgers inalterados.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T17:00:46.584070+00:00",
  "run_id": "20261226-170046",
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

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_manual_send`, `draft_ceo_reply`, `analysis_only` ou `sent` de envios anteriores — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo. SHA dos três ledgers idênticos ao ciclo anterior (1600Z).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janelas de cobertura

- **24h** (`newer_than:24h`), paginado com `--max 400` e `--page <token>` até `nextPageToken` vazio: **624 mensagens / 2 páginas (400 + 224) / token vazio**.
- **2h** (`newer_than:2h`): **35 mensagens / 1 página / token vazio**.
- **1h** (`newer_than:1h`): **23 mensagens / 1 página / token vazio**.
- Reconciliação por ids: `1h ⊆ 2h ⊆ 24h`; `1h not in 2h = 0`, `2h not in 24h = 0`, `1h not in 24h = 0`. Os 12 ids de 2h que não estão em 1h são as mensagens entre 15:09Z e 16:00Z (CajamarTec, Airbnb, envios do Carlos, notificações GitHub/OpenAI), ou seja, a faixa entre as janelas — não perda.
- O scan anterior de 16:00Z registrava 615 mensagens / 501 threads em janela 25/12 16:00Z→26/12 16:00Z. O delta 615→624 é **recorte de janela deslizante** (perde 16/12 16:00Z→17/12 16:00Z, ganha 26/12 16:00Z→17:00Z), não truncamento: as duas páginas do 24h foram lidas até `nextPageToken` vazio e os slices incrementais estão contidos no 24h.
- **Nenhuma mensagem externa de cliente no intervalo 16:00Z→17:00Z**: as 23 mensagens da janela 1h são 15 notificações GitHub (`notifications@github.com`), 1 do OpenAI (`noreply@tm.openai.com`) e 7 envios/saídas do próprio time (`carlos@ziontechgroup.com`, `kleber@ziontechgroup.com`) — nenhum inbound de cliente.

### Classificação das threads com mensagem externa (124)

- **116 threads com última mensagem externa**; dessas, **7 são DSN/bounce** (higiene, não reply): `1a2a0274833071df`, `1a2a163598da9514`, `1a2b002ad5146810`, `1a2b0113e21a62a4`, `1a2b01318b394aee`, `1a2b046a88eccf39`, `1a2b087741e832fe`.
- **17 threads têm ao menos um remetente Zion** (intermediadas/internas) e **86 têm remetente GitHub/notificação**.
- **4 candidatos externos não automáticos** (após filtrar domínios de GitHub/Airbnb/Google/LinkedIn/TikTok/X/Xing/Wincher/Gate/Google Play/OpenAI/Samsung/Fidelidade/mailer-daemon):
  1. **HPE** (`1a2b27063afb7fff`, 26/12 13:00:37Z) — "Complete your partnership application": aplicação/nutrição, não reply. Sem ação.
  2. **Moi Perez / Colorado Computer Techs** (`1a2ae9de74716ecd`, 25/12 14:11:49 -0500) — cartão de felicitação endereçado a `ana.martinez@ziontechgroup.com`, não ao Kleber. Sem ação.
  3. **FL Tecnologia** (`1a2af2a0e52b9b6a`, 25/12 21:45Z) — mensagem automática de resposta automática; Kleber já enviou às 21:44Z. Fechado, sem resposta.
  4. **AMM Solutions / Armando Mouaness** (`1a2ae004865ad391`, 26/12 12:33:13Z) — "Totalmente compreendido... confidencialidade e parceria", ack após Kleber 02:11Z e Carlos 02:30Z. Fio do Carlos/Commercial, fechado; rotear a Carlos/Commercial. Sem envio do Kleber.
- **CajamarTec** (`1a2b27876ef2bfe7`): externo 26/12 15:09Z ("Re: ... qualificação ..."), resposta do Carlos às 15:13Z. Fechado, sem ação.
- **Mariana Pimentel** (`1a2adb40a90a6acb`, 11 msgs; `1a2add56aa0645f7`, 3 msgs): thread interna do time, última 25/12 21:02Z/21:03Z; Kleber não é participante (rota Carlos/SDM). Não é reply do Kleber.
- **Airbnb (app-mediated, sem reply por Gmail)**: `1a2a87ddd9b9d865` (Juliana / 5 suítes, última 26/12 15:33:23Z "Ok" de Denise; pedido anterior de entrada 15/01 após 16h e liberação da data na plataforma), `1a2a90b77a475113` (Bianco / 3 andares, última 25/12 18:10:58Z) e 4 notificações de consulta nova (Sthefany `1a2ae2d05e87a098`, Ana Laura `1a2af8ad934159e8`, Fernanda `1a2af30c91d75b17`, Denise `1a2aeebb3e82030f` = `duplicate_thread` de Juliana). Resposta/liberação no app; não reenviar.
- **Demais**: notificações/marketing/bounces (HPE, Samsung, LinkedIn, TikTok, Grok, XING, Gate, Google Play, digest OpenAI, Google Calendar, Mailchimp/Fidelidade, GitHub Actions/kilo-code-bot) — ignorar ou higiene de lista.

### Threads fechadas por resposta do Kleber/Carlos (não reabertas)

CajamarTec (`1a2b27876ef2bfe7`), AMM (`1a2ae004865ad391`, ack), FL Tecnologia (`1a2af2a0e52b9b6a`, auto-reply), FoxTI (`1a2a6a6c36d29f9e`), SimTax (`1a2afc81ce263b1e`), Ameta (`1a2aee384827db38`), Rohan (`1a2b0a98e0a7d7ea`, gap do 2º envio), LogBrew (`1a2ad709c2cb6724`), BTX (`1a264691f3666abc`), FoxTI Storwize (`1a2ae7a57f5117ea`). Sem ação imediata.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (pré-existente):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio.
- **Roteamento para terceiros:** AMM → Carlos/Commercial; Mariana/Leonard e Mariana/FGV → Carlos/SDM; Airbnb → app/booking; 7 DSN → higiene/retry posterior.
- **Backlog:** confirmação/liberação das reservas Airbnb 15–20 jan 2027 (entrada após 16h no 15/01) antes de 15/01; consultas Sthefany/Ana Laura/Fernanda/Denise respondidas no app; AMM e Mariana apenas roteamento.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 24h = 624 msgs / 2 páginas / token vazio; 2h = 35 / 1 página; 1h = 23 / 1 página; todos subsets do 24h (`missing_in_24h = 0`); 12 ids de 2h fora de 1h explicados por faixa temporal.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__` e relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == b56d0319e1` (commit de tracker sync da sanity em 17:01Z, concorrente) e `git merge-base --is-ancestor` do remote ok.

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail paginado até token vazio, slices incrementais verificados como subconjuntos do 24h, triagem por remetente real (não por domínio de automação).
- Melhor: separar "última mensagem externa" de "última mensagem do fio" e filtrar por domínio de automação apenas depois de classificar assunto/corpo; isso manteve CajamarTec, AMM e FL visíveis.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14Z); relatórios por disparo acumulam sem poda; `pyc` rastreado e modificado por runs; commits concorrentes da sanity no mesmo branch.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.