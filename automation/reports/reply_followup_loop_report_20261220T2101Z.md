# reply_followup_loop.py — 2026-12-20T2101Z (EXECUTED, 3 sinais / 0 envios)

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Resultado: **EXECUTED, exit 0**. Relatório de máquina: `automation/reports/reply-followup-loop-latest.json` (gitignored), `ts 2026-12-20T21:01:43.050411+00:00`, `run_id 20261220-210143`.
- Saída: `reply_signals_found 3`, `send_attempted 0`, `send_succeeded 0`, `send_failed 0`, `selected []`, `errors []`.

## Os 3 sinais (por que 0 envios)

Os 3 são linhas de **saída** de 2026-07-12 (`status=already_sent_ceo_reply`, `action=avoid_duplicate_send`), não respostas inbound. Todos estão mascarados pelo `sent_map` auto-referencial (o próprio ledger de hot follow-up é carregado no mapa de envios):

| sinal | status / ação | assunto |
|---|---|---|
| tsit-quotes/rimpy | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: //A21072705//Need AMC price - Moscow |
| homer-contact | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement |
| kleber@ziontechgroup.com | `already_sent_ceo_reply` / `avoid_duplicate_send` | Re: NORMA \| SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee |

São as linhas 5, 6 e 8 de `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 linhas, inalteradas). Nenhuma resposta inbound real nos três ledgers. `grep -c followup_sent` = **0** nos três (total 0). Linhas não contadas, por defeito latente (não alteradas):

- `john@tsit.com` / `already_replied_in_thread` (2 linhas) — o status contém `replied`, mas `'reply' in 'already_replied_in_thread'` é False (`replied` tem `i` antes de `d`) e o regex `\b(replied|reply|re)\b` falha porque `_` é word char; ficaria mascarado no `sent_map` de qualquer forma (as próprias linhas têm `to=john@tsit.com`).
- `api@heygen.com` (`action=draft_ceo_reply`) — a linha não tem `status`, e o body está vazio; não é lido como sinal.
- `rsingh@solyssey.com` (`decision: no_reply`, `to_addr` lista) — o script lê `to`, não `to_addr`; e `no_reply` não é resposta.

Os 3 sinais são os mesmos dos runs 20261220T1601Z/1701Z/1801Z/1901Z/2001Z; o hot ledger não foi alterado desde 2026-07-16.

## Gmail — scan read-only OK (independe do loop)

`gog gmail ls "newer_than:2d" -j --all --max=500` → **exit 0**, **767 threads**, `nextPageToken` vazio, janela ~2026-12-18 19:00Z → 2026-12-20 21:01Z.

Classificação dos 767:

- **INTERNAL = 96+** — `carlos@ziontechgroup.com` (RFQs internos, CREA-BA, Salvador, etc.), não são respostas de prospects.
- **NOISE** — GitHub Actions/PRs (`kilo-code-bot`, `github-actions`), LinkedIn, Instagram, Samsung, Palácio, Google Calendar, mailer-daemon, promos, automações (Typesafe, Apollo, TinyFish).
- **EXTERNAL/ACIONÁVEL** — poucos; nenhum é resposta a uma abordagem Zion rastreada: 2 dicas de Homer (`ajuda@homer.com.br`), aviso de férias do Liderbalanceamento, contato genérico de Equitec (`contato@equitecind.com.br`), MEPE (`vendas@mepesoldas.com.br`), avisos automáticos de biasetec/symmetry/aferitec, DSN do mailer-daemon, alerta de Codespaces, aviso de créditos do TinyFish, lembrete do Hemmersbach, OOF do ShelleyWen (Aten), Ingram/Tiago Oliveira (2 msgs), Meta (cryptographic risk), Surfline.
- **DRAFT** — rascunhos próprios do Kleber, não enviados.

**0 threads de leads rastreados** na janela (`app/data/discovered_leads.json`, 266 leads → interseção com remetentes = 0). **0 respostas inbound humanas acionáveis de lead rastreado.**

**Única resposta externa genuína e acionável, ainda pendente: Cheyanne Boyce** — thread `1a28bf744e9de9b9`, 1 mensagem, `cheyanne.boyce@energyandpoweradvisors.com`, assunto `should I drop this`, 2026-12-18 22:42:37Z (19:42:37 -03), `UNREAD`. Texto: "Reached out the other day about Zion Tech Group's SBA 7(a) approval. Still relevant or should I drop it? No hard feelings either way." Thread aguardando Kleber; **handoff humano/CRM — não enviar follow-up genérico do loop**. Não há nova mensagem nessa thread desde 18/12 22:42Z.

## Verificação pós-execução

- Ledgers inalterados (sha256/linhas idênticos ao run de 2001Z):
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas, `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
  - `lead-crm/outreach_sent_history.jsonl` — 1 linha `send_blocked_analysis`, `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
  - `lead-crm/ceo_outreach_ledger.jsonl` — 5 linhas, `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`.
- Script intacto: 210 linhas / 7415 bytes, sha256 `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` — sem drift.
- JSON do run: `ts 2026-12-20T21:01:43.050411+00:00`, conteúdo 3/0/0/0, sha256 `12a056b82035824b6b13b8eec6ff4f4ba1a1c162cc6b7406376454628adc17d4`.
- Nenhum `body-*.txt` em `automation/reports/` (0). Nenhum e-mail enviado: `followup_sent` = 0 e nenhum registro novo nos três ledgers.
- `M outreach-send-log.jsonl` pré-existente de outro job (`crm_auto_outreach`) — não tocado. Untracked pré-existentes — não commitados (`git add -A` não usado).

## Entrega

- Relatório local: este arquivo.
- Job `deliver: "origin"` → branch `deliver-homepage-sanity-20261114`.
- Commit de relatório: `4f5024389d` (`chore(reply-followup): run report 20261220T2101Z — 3 signals, 0 sends (no-op)`).
- Push: `4f5024389d` → `origin/deliver-homepage-sanity-20261114` (sucesso). Este commit é a única correção posterior (apenas preenche os hashes acima; nenhuma mudança de conclusão).