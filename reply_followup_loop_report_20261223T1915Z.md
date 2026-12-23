# Reply-followup loop — 2026-12-23T1915Z

Run: `20261223-190100` · host Miami2-5.local · UTC 19:15 (-03 16:15)

## 1. Command and result

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-23T19:01:00.228163+00:00", "run_id": "20261223-190100",
 "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0,
 "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Report written to `automation/reports/reply-followup-loop-latest.json` (same content, exit 0, gitignored).

**Why 0 ledger signals:** the loop reads only three ledgers and is blind to Gmail. Every row it sees is already classified as "not an inbound reply":

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, all from 2026-07-12/16; statuses `sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply` (3), plus 3 malformed/unknown rows with no `to`/`status`. No `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 line, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 14 lines, latest `2026-12-23T13:08:00Z` (`consultor13@pauta.com.br`, status `sent`, manual ack of the 5-switch quote). All rows are outbound `sent` / non-reply.

So `reply_signals_found=0` is a statement about ledger vocabulary, **not** about the inbox. Independent Gmail scan run.

## 2. Independent Gmail scan (read-only, account kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 --all "newer_than:24h"
```

- 1168 messages in 24h, `nextPageToken` empty (full pagination, no 400 truncation).
- 237 distinct non-Zion threads in the window; 73 after excluding `notifications@github.com`, `github-actions[bot]`, `kilo-code-bot[bot]`, `noreply@github`, newsletters, CRM auto-responders, calendar/Google Play/LinkedIn/TikTok/Samsung/Meta marketing and bounces.
- Every candidate thread was re-read with `gog gmail threads get -j`; `From`/`Subject` taken from message payload headers (top-level JSON omits them), timestamps from `internalDate` → UTC, last message compared with Kleber/Carlos outbound in the same thread.
- Also reconciled against `lead-crm/ceo_outreach_ledger.jsonl` (12 `sent` rows: SYSTEM, Átomo, Pauta, Espigão, FoxTI, TCE-GO, Veritas, plus older) — those threads are already closed and none of the backlog addresses appears in the ledger.

## 3. Manual actions

**0 sends.** No `gog gmail send` was invoked; no message id to log; no ledger append (the ledger stays at 14 lines).

During the scan, AmbarTec (`1a21f0e4e2feb3a9`) was closed by a Kleber outbound at 19:08Z — after this loop started and outside it. Not a loop action, but it removes that thread from the backlog.

## 4. Backlog — external last message with no Zion reply after it (commercial)

| # | Thread | Counterparty (last message) | What arrived | Why no send |
|---|---|---|---|---|
| 1 | `1a2a3d4abd42b6af` | G.I SOLUÇÕES TECNOLÓGICAS — licitacoes@gisoltec.com, 23/12 18:53Z | Adjusted proposal: keeps R$ 6.300,00 for 7 xFusion 4U servers, no advance payment, stable until April 2027, plus two PDF attestations (UnB/Latitude and Prefeitura de Goiânia) with third-party data hidden; execution still only from April 2027 | Commercial decision: compare with other quotes, validate OEM/firmware support and elevator option, then answer. Carlos owns the thread; a generic reply would lose the 04/01 deadline |
| 2 | `1a267699c4065787` | Sensitiva Transportes — Nadya Toledo, 23/12 15:45Z | Asks for minimum data before sending the freight quote: dimensions, weight, declared value, addresses, payer CNPJ | Pending internal data (Carlos's 15:30Z reply already gave partial data); no send, Carlos owns follow-up |
| 3 | `1a2a3248d995b771` | ScanSource — Pamella Lopes, 23/12 14:44Z | Vendor resale quote: SQL Server 2025 Standard Core, 4 packs, R$ 32.135,68/unit, R$ 128.542,72 total, valid to 31/12 | Resale/commercial decision for Zion, not a customer reply; Carlos owns the thread |
| 4 | `1a2652de1144f688` | HCL Tech — Shriparna Bhattacharyya, 23/12 11:48Z | 34-message "Projeto Multi Vendor" thread; last external message 11:48Z, Kleber's last outbound 22/12 07:53Z | Live project thread requiring a human reply with project context; no template appropriate |

## 5. Not actionable (same window, excluded from backlog)

- **Closed by our own outbound or a courtesy close:** AmbarTec (`1a21f0e4e2feb3a9`, Kleber 19:08Z — after this loop started), CLS/Nicodemos (`1a2239c0dc35e8d9`, Carlos 16:31Z closure, client 17:56Z "seguimos à disposição"), FUNTEC (`1a2a21a56782baa4`, Carlos 11:18Z), Delbras (`1a2580a9e82a1f10`, Carlos 10:46Z), Pauta (`1a2a2e1608c951bb`, Kleber 14:16Z), Átomo (`1a2886a33b88d6fa`, Kleber 14:05Z), CoelhoLog (`1a160b2f556fa5d1`, Kleber 21:39Z), RPTECH (`1a2893041f5a828a`, Carlos 21:33Z), ScraBrazil ribbons (`1a2a04fe93613f4e`, Carlos 12:16Z), J&T / Deyse (`1a1888364fd1470a`, Carlos 12:58Z), Edna (`1a292e164c698427`, Kleber 12:53Z), SND/Polyana (`1a281404f5120205`, Carlos 12:53Z), Nielson/Epson (`1a27f355894ad543`, Carlos 13:11Z), Maqprint (`1a261965784d33fe`, Carlos 15:01Z), SND notebooks (`1a2a36850d5e3e4d`, Carlos 15:21Z), A Casa do Nobreak (`1a23face67d58066`, Carlos 13:30Z), Agis (`1a29d527382378db`, Carlos 13:43Z), Veritas (`1a2874749c4c13d0`, Kleber 23:04Z per ledger).
- **Vendor answered / no reply needed:** Primex (`1a255a1ccef449d8`, vendas28@primexdistribuidora.com.br 12:32Z — suppliers on collective holiday, Force Line 636 unavailable, NHS is 120V not 115V), MANS Network (André Malige, 12:27Z — Brocade G610 not available), Elvis Martins/2mdigital (13:07Z — holiday courtesy close), C&F Plásticos (10:44Z — recess notice 16/12–05/01/2027), Thomas Groves/v2jets (18:05Z — sales follow-up on travel, not a reply to an outreach), Lanworks (12:23Z — vendor pricing procedure, states no resale), Waiken (14:44Z — tax reform notice), Riviera (`1a29f96bfc08adf1`, `1a29f2812955f522` — monthly invoices, billing).
- **Marketing / newsletters / auto-acknowledgements / monitoring:** Itaú, ALOC, Bradesco, Samsung, Meta, TikTok Shop, HeyGen, Geekflare, Semrush, Homer, Duolingo, LinkedIn Jobs, Instagram, Wikiloc, Google Play, Google Calendar, Wincher, ByteSize, NiceHash, Supermemory, Exa, Channel Insider, Revista Empreende, EngCabling, AmbarTec promo, Primex, Restaurante Jangada, Marbella, Aepio, CBTEI, Sigma, SKID, Brcompressores, pH Cientifica, Claro, Lineup, Veloe, Portal de Compras Públicas, Hemmersbach CRM reminder.
- **System noise:** GitHub/CI notifications (237-thread set includes ~40 CI failure/disabled-workflow alerts) — not leads.

## 6. Verification

- `automation/reports/reply-followup-loop-latest.json`: exit 0, `reply_signals_found=0`, `send_attempted=0`, `selected=[]`, `errors=[]`.
- Ledgers unchanged (nothing sent): `lead-crm/ceo_outreach_ledger.jsonl` 14 lines, sha256 `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c`, `grep -c followup_sent` = 0 (no matches, exit 1).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 lines, sha256 `21872e53b58374ec…`; `lead-crm/outreach_sent_history.jsonl` 1 line, sha256 `78633093146e9b9f…`.
- Branch `deliver-homepage-sanity-20261114`; HEAD `3fbae9842c` before this report's commit (re-checked immediately before push — concurrent crons commit the same branch).
- No body files created by the loop (it only writes bodies when it sends); no manual send, so nothing to verify in a thread.

## 7. Post-mortem

- What worked: `--all` pagination plus thread-level `internalDate` ordering prevented the false zero and caught Kleber's 19:08Z AmbarTec reply that the ledger does not know; the ledger reconciliation closed SYSTEM/Átomo/Pauta without duplicate risk.
- What could be better: `reply_followup_loop.py` still has no Gmail read path, so it keeps reporting "healthy 0" on days with real inbound. A read-only Gmail adapter (list threads, compare last message vs outbound, emit `replied`/`inbound_reply`) would make the loop self-verifying and remove the need for a 237-thread scan every run.
- Rules:
  - `[loop reports 0 signals] → always run an independent Gmail scan before treating 0 as "no replies"` (observed 2026-12-23: 1168 messages, 237 threads, 4 commercial backlog).
  - `[inbound thread ends on an external quote/availability/acknowledgement] → backlog with reason, never send the generic template` (G.I, ScanSource, HCL, Nadya all require a commercial or internal-data decision).
  - `[thread has a recent Kleber/Carlos outbound after the external last message] → close it, do not backlog it` (CLS, FUNTEC, Delbras, Átomo, SYSTEM, Pauta).

## 8. Delivery

Commit `chore(reply-followup): report 20261223T1915Z` (this report, explicit path only — pre-existing dirty/untracked probe files left untouched), then append this report SHA to `.cron_last_commit_tracker` and commit `chore(sync): tracker sync ...`, push FF, and re-verify local == origin == ls-remote == GitHub API on `refs/heads/deliver-homepage-sanity-20261114` (not the default `HEAD`).
