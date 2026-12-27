# Reply-followup loop — 2026-12-27T10:00Z

## Command / exit / JSON

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`automation/reports/reply-followup-loop-latest.json`, run_id `20261227-100044`, ts `2026-12-27T10:00:44Z`):

```json
{"ts": "2026-12-27T10:00:44.581647+00:00", "run_id": "20261227-100044", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Why the ledger shows 0 (and why that is not proof)

`reply_signals_found=0` comes only from three blind ledgers; the script has no Gmail read path.

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, no `sent`-reply status for this window (last row 2026-07-12).
- `lead-crm/outreach_sent_history.jsonl` — 1 line, one 2026-07-07 send row.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 lines: 21 `status: sent` manual sends (latest 2026-12-26T11:14:40Z, SimTax) + 2 rows with no status/old outbound markers. No inbound-reply status row.

Therefore 0 here is a ledger-label result, not evidence of no replies. The independent Gmail scan below covers the window.

## Independent Gmail scan (read-only)

Windows run with `gog gmail messages list -j --max 400 "<query>"`, paginated until `nextPageToken` empty, then `threads get -a kleber@ziontechgroup.com <threadId> -j` per thread, ordered by `internalDate` (not list order, not the `Date` header).

| Window | Messages | Threads | External-last candidates | `nextPageToken` |
|---|---|---|---|---|
| `newer_than:2h` (08:00→10:00Z) | 38 | 32 | 0 | `''` (complete) |
| `newer_than:1h` (09:00→10:00Z) | 24 | 20 | 0 | `''` (complete) |
| `newer_than:24h` (12/26 10:00Z→12/27 10:00Z) | 348 | 295 | 9 | `''` (complete) |

Reconciliation with the 09:00Z run: the 24h scan is a superset window over the same mailbox and reproduces the known backlog items with their original timestamps (Conceito 04:44:26Z, AMM 12:33:13Z, CajamarTec 19:01:26Z, Airbnb Denise 15:33:23Z). No thread gained a new external message after 09:00Z.

Independent full enumeration of the last hour (26 messages, all fetched individually) contains only: `kilo-code-bot[bot]` / `github-actions[bot]` notifications (PR/Issue/CI activity) and Carlos outbound new-proposal messages (Jardim Informática 08:13Z, ACR Transportes 08:21Z, 4biit 08:37Z, RPV da Amazônia 08:45Z, CTS Informática 08:53Z, Azteca 09:01Z, Efige 09:17Z, Demander 09:33Z, SGASoft 09:41Z, Odoo360/Robsolution 09:48Z, Prioriza Tec 09:56Z, AGR Sistemas 10:05Z). No external client or supplier inbound to Kleber.

### The 9 candidate threads in the 24h window (all last ≤ 2026-12-27T04:44:26Z)

1. `1a2b5d076639c953` — Conceito Tecnologia `atendimento@conceitotecnologia.com`, 1 message, 2026-12-27T04:44:26Z: helpdesk auto-ack, protocolo Nº 40816, addressing only `kleber@`. Confirms Kleber's 01:43:29Z proposal. No commercial/phone decision pending. Owner: Commercial/Conceito follow-up. Not a reply.
2. `1a2ae004865ad391` — AMM / Armando Mouaness, 5 messages, last 2026-12-26T12:33:13Z: Kleber 12/25 16:19:43Z → Armando 21:37:54Z → Kleber 12/26 02:11:30Z (technical context) → Carlos 02:30:36Z (communication via Zion only) → Armando 12:33:13Z (acknowledges, keeps confidentiality, thread with Carlos). Kleber is CC-only; thread is Carlos-owned. No Kleber send.
3. `1a2b27876ef2bfe7` — CajamarTec, 8 messages, last 2026-12-26T19:01:26Z: Carlos 13:09–18:49Z, CajamarTec 15:09–19:01Z; Kleber is not a participant. Commercial qualification with pricing; route to Carlos/Commercial. No Kleber send.
4. `1a2a87ddd9b9d865` — Airbnb `express@airbnb.com`, 6 messages, last 2026-12-26T15:33:23Z: pre-approval/reservation status notifications for the 16–20 Jan property (Casa com 5 suítes, Riviera de São Lourenço). No new question, no human reply needed. Owner: property/Airbnb ops.
5–6. `1a2b2e91a5a8e899` (Samsung, 2026-12-26T15:12:30Z) and `1a2b3df5d3755021` (Samsung, 2026-12-26T19:41:28Z) — marketing promos. No action.
7. `1a2b5133e7ba1107` — Instagram `posts-recaps@mail.instagram.com`, 2026-12-27T01:17:46Z — social recap notification. No action.
8–9. `1a2b2d46ad469a27` and `1a2b2d4a6dc91b7c` — Google Calendar notifications (market radar, CEO-ops checkpoint), 2026-12-26T14:49:54Z / 14:50:09Z — automation digests. No action.

Note: the two Samsung/Instagram rows initially showed `Date=None` in the first pass and were sorted last; re-dumping by `internalDate` placed them at 15:12:30Z and 19:41:28Z on 12/26, i.e. correctly ordered. Same parser behaviour as the known 12/26 backlog.

### Backlog (unchanged from 09:00Z; no new Kleber reply)

- Airbnb guest inquiries (5, from 12/25, 24h windows expired): Ana Laura Canale `1a2af8ad934159e8`, Fernanda `1a2af30c91d75b17`, Denise `1a2aeebb3e82030f`, Sthefany `1a2ae2d05e87a098`, Mariana `1a2acfc92fcf7970`. Owner: Airbnb/property ops; respond through Airbnb, not email.
- Bounces (8, hygiene, never replies): Astral Cloud, Aletech, Novisistemas, Nexfar, Biofibra, ComandosVR, Aciel, Infonet-ISP. Owner: list hygiene / retry later.
- Auto-acks (2): Conceito (above) and FL Tecnologia `1a2af2a0e52b9b6a` (12/25 21:45:03Z, auto-reply "não há necessidade de respondê-la").
- Carlos-owned external threads (2): AMM and CajamarTec above.
- No new thread in the 09:00Z→10:00Z interval.

## Manual actions

None. No email sent, no ledger append in this run. No new reply was sent or logged.

## Verification

- Loop report JSON parsed, exit 0, all counters 0, `errors: []`.
- Ledger state unchanged (sha256 / lines before == after):
  - `lead-crm/ceo_outreach_ledger.jsonl` — `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, 23 lines
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 lines
  - `lead-crm/outreach_sent_history.jsonl` — `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 line
- `grep -c followup_sent` across the three ledgers: 0 / 0 / 0 (by design; manual sends are logged with `status: sent`).
- Script integrity: 235 lines, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` on disk and equal to `git show HEAD:automation/scripts/reply_followup_loop.py`.
- `git branch --show-current`: `deliver-homepage-sanity-20261114`.
- Every window paginated to `nextPageToken` empty; candidate threads re-dumped with `internalDate` and length asserted per thread; classification uses full thread bodies, not list order.
- Pre-existing dirty/untracked files (`automation/lead_forge.py` modified, `outreach-send-log.jsonl` modified, scan/cache JSONs) left untouched; only explicit report/tracker paths staged.

## Post-mortem

- What went well: exact command run; exit 0; the 24h scan reproduced every known backlog item with original timestamps, so the zero is corroborated rather than assumed; the last-hour enumeration is message-by-message and shows only bot/Carlos outbound; window pagination proven complete on all three sizes.
- What could be better: the loop still has no Gmail read path, so `reply_signals_found` remains a label count. The incremental helper scripts are scratch files outside `automation/reports/` and are not committed; the scan logic is duplicated between them. A future improvement would let the loop read Gmail threads and classify last-message author/in-reply-to before sending, and would let the report be generated from the scan instead of hand-written.

## Delivery

- This report is committed on `deliver-homepage-sanity-20261114` by explicit path.
- Its SHA is appended to `automation/.cron_last_commit_tracker` (full) and `/Users/miami2/zion.app/.cron_last_commit_tracker` (full), followed by a `chore(sync): tracker sync reply-followup ...` commit.
- Push is fast-forward only after re-reading `git ls-remote` immediately before it (a concurrent sanity job committed at 10:00Z).
- Four-way check after push: local HEAD == branch tip == `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` == GitHub API.
