# Reply-followup loop — 2026-12-27T08:00Z

## Command / exit / JSON

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`automation/reports/reply-followup-loop-latest.json`, run_id `20261227-080055`, ts `2026-12-27T08:00:55Z`):

```json
{"ts": "2026-12-27T08:00:55.159888+00:00", "run_id": "20261227-080055", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Why the ledger shows 0 (and why that is not proof)

`reply_signals_found=0` comes only from three blind ledgers; the script has no Gmail read path.

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, all non-reply statuses (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `no_reply`, `draft_ceo_reply`), 2026-07-12.
- `lead-crm/outreach_sent_history.jsonl` — 1 line, one 2026-07-07 send row.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 lines, all manual sends logged with `status: sent` (latest 2026-12-26T11:14:40Z, SimTax); no inbound-reply status row.

Therefore 0 here is a ledger-label result, not evidence of no replies. Independent Gmail scan was run (below).

## Independent Gmail scan (read-only)

- Query: `gog gmail messages list -j --max 400 "newer_than:24h"` → 363 messages, 1 page, `nextPageToken` empty (complete window).
- Cross-checks: `newer_than:24h to:kleber@ziontechgroup.com` → 108 messages, all within the base list, 0 extras; `from:kleber@ziontechgroup.com newer_than:24h` → 56 messages / 54 threads.
- Threads: 305 total; 111 with an external message; 80 with Kleber as recipient; 54 with Kleber as sender.
- Classification: 53 automated/newsletter, 91 promo/updates, 56 self-sent, 163 raw candidates from the naive list (mostly Carlos Alcatrão's outbound prospect campaign — not Kleber's threads).
- Threads with Kleber participation and a **non-automated external last message**: 2.

### Backlog (2) — no Kleber reply sent

1. `1a2b5d076639c953` — Conceito Tecnologia (`atendimento@conceitotecnologia.com`), 2026-12-27T04:44:26Z, 1 message: helpdesk auto-ack "Recebido … protocolo Nº 40816", addressing only `kleber@`. It confirms Kleber's 2026-12-27T04:43:29Z proposal (thread `1a2b5cf9413b7a5e`). Classification: auto-ack/backlog, not a reply; no commercial or phone decision pending. Owner: Commercial/Conceito follow-up.
2. `1a2ae004865ad391` — AMM Solutions / Armando Mouaness (`amohamed@ammsolutions.com.br`), last message 2026-12-26T12:33:13Z, addressed to `carlos@ziontechgroup.com` only. Chain: Kleber 25/12 16:19:43Z → Armando 21:37:54Z → Kleber 26/12 02:11:30Z (technical clarification: FGV client, logical disk 9, FRU 00L4568 900 GB, hot spare unvalidated, 600 GB stock not equivalent, 900 GB ETA 7 days) → Carlos 02:30:36Z (communication via Zion only, no direct client contact) → Armando 12:33:13Z (acknowledges, keeps confidentiality, thread with Carlos). Kleber's last message answered the inbound; the thread is Carlos-owned after 02:30Z. Classification: Carlos/Commercial backlog, not Kleber's to answer. No Kleber send made.

### Verified closed by Kleber (no action)

- `1a2aee384827db38` — Jan Nielsen (`jan.nielsen@ametacomputer.com`): Kleber 25/12 20:27:56Z → Jan 26/12 11:05:11Z → Kleber 26/12 11:07:12Z (last).
- `1a2b0a98e0a7d7ea` — Rohan Krishna (`rayavarapurohan2006@gmail.com`): Kleber's last message 26/12 10:02:46Z (second send 11 s after the first; ledger holds only the first row — pre-existing gap, not re-sent).
- `1a2a6a6c36d29f9e` — FoxTI: last message Carlos 26/12 (Carlos-owned, Kleber only in Cc).

## Manual actions

None. No email sent, no ledger append in this run.

## Verification

- Loop report JSON parsed, exit 0, all counters 0, `errors: []`.
- Ledger state unchanged (sha256 / lines before == after):
  - `lead-crm/ceo_outreach_ledger.jsonl` — `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, 23 lines
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 lines
  - `lead-crm/outreach_sent_history.jsonl` — `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 line
- `grep -c followup_sent` across the three ledgers: 0 / 0 / 0 (by design; manual sends are logged with `status: sent`).
- Gmail scan windows single-page with empty `nextPageToken`; thread lists ordered by parsed `Date`, not list order.
- `git branch --show-current`: `deliver-homepage-sanity-20261114`.

## Post-mortem

- What went well: exact command run; exit 0; independent scan covered the 24h window with pagination proof and reconciled counts by thread; both candidate threads classified from full thread bodies, not list order.
- What could be better: the loop still has no Gmail read path, so its `reply_signals_found` remains a label count; a future improvement would let the loop read Gmail threads and classify last-message author/in-reply-to before sending. Also the Rohan thread's second send remains unlogged in the ledger (historical gap).
- Gap: none new for this run; the known blind-ledger gap persists by design of the script.

## Delivery

- Report committed on `deliver-homepage-sanity-20261114`; SHA appended to `.cron_last_commit_tracker` (root, short) and `automation/.cron_last_commit_tracker` (full); sync commit; FF push; four-way local == origin == ls-remote == GitHub API verified.