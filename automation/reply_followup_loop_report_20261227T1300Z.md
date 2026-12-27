# Reply-followup loop — 2026-12-27T13:00Z

## Command / exit / JSON

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`automation/reports/reply-followup-loop-latest.json`, run_id `20261227-130039`, ts `2026-12-27T13:00:39.183696+00:00`):

```json
{"ts": "2026-12-27T13:00:39.183696+00:00", "run_id": "20261227-130039", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Why the ledger shows 0 (and why that is not proof)

`reply_signals_found=0` comes only from three blind ledgers; the script has no Gmail read path.

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, no inbound-reply status in this window (last row 2026-07-12).
- `lead-crm/outreach_sent_history.jsonl` — 1 line, one 2026-07-07 analysis-only row.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 lines: 21 `status: sent` manual sends (latest 2026-12-26T11:14:40Z, SimTax) + 2 rows without status/old outbound markers. No inbound-reply row.

Therefore 0 here is a ledger-label result, not evidence of no replies. The independent Gmail scan below covers the window.

## Independent Gmail scan (read-only)

Windows run with `gog gmail messages list -j --max 400 "<query>"`, each paginated until `nextPageToken` was empty, then `threads get -j -a kleber@ziontechgroup.com <threadId>` per thread, ordered by `internalDate` (not list order, not the `Date` header). A `newer_than:4h` window was added after the 3h window to close the 10:00:44Z→10:01Z gap left by the earlier scan's watermark.

| Window | Messages | Threads | `nextPageToken` |
|---|---|---|---|
| `newer_than:4h` (09:01→13:01Z) | 65 | 54 | `''` (complete) |
| `newer_than:3h` (10:01→13:01Z) | 41 | 35 | `''` (complete) |
| `newer_than:2h` (11:01→13:01Z) | 29 | 24 | `''` (complete) |
| `newer_than:1h` (12:01→13:01Z) | 15 | — | `''` (complete) |
| `newer_than:24h` (12/26 10:00Z→12/27 10:00Z, last full 24h scan file) | 348 | 295 | `''` (complete; 9 `candidate_threads`) |

Gap reconciliation (4h vs 3h by message id, not by count): 0 ids missing from the 3h set; 24 ids present only in the 4h set, all with last-message timestamps between `2026-12-27T09:17:12Z` and `2026-12-27T09:57:20Z`. Those are exactly the Carlos outbound proposals and GitHub CI notifications the 10:00Z report already enumerated for that last hour (Efige 09:17:16Z, Demander 09:33:06Z, SGASoft 09:41:10Z, Odoo360/Robsolution 09:48:26Z, Prioriza Tec 09:56:27Z, plus `kilo-code-bot`/`github-actions[bot]` CI notifications at 09:17–09:57Z). No external client or supplier inbound falls in that gap.

### Classification of the 54 unique threads fetched (264 messages)

| Category | Threads | Notes |
|---|---:|---|
| GitHub bot notifications (`kilo-code-bot[bot]`, `github-actions[bot]`) | 31 | PR/Issue/CI activity, Kleber in Cc or repo subscriber |
| Carlos outbound (`carlos@ziontechgroup.com`) | 19 | new proposals/qualification emails to partners; Kleber not the author |
| Kleber outbound | 1 | `1a29b9c3db6e1aa8` → Anderson.Pinheiro@ingrammicro.com, 12:57:39Z, ZTG-BR27-20261222 |
| ChatGPT task-update digest (`noreply@tm.openai.com`) | 1 | `1a2ada40a97642be`, last 10:34:49Z, 44 messages; body only repeats a GitHub Actions failure summary |
| Airbnb automated review notification | 1 | `1a2b74bf8007383d`, "Natalia deixou uma avaliação de 5 estrelas!", 11:38:59Z |
| Hemmersbach partner-portal signature reminder | 1 | `1a2b74e09eb86b47`, "reminder to sign Zion Comercio E Servicos...", 11:41:11Z |
| **External inbound needing a Kleber reply** | **0** | — |

54 unique threads (55 fetches; the 95-message GitHub thread `1a292f426c7a493f` appears in both windows). Max last message: `2026-12-27T13:01:09Z`.

### The 9 candidate threads from the 24h window — all unchanged

Each was re-fetched and its last message re-read by `internalDate`; every timestamp equals the value in the 10:00Z report. No thread gained a message after 10:00:44Z.

1. `1a2b5d076639c953` — Conceito Tecnologia, 04:44:26Z: helpdesk auto-ack, protocolo Nº 40816. Not a reply.
2. `1a2ae004865ad391` — AMM / Armando Mouaness, 12/26 12:33:13Z: Kleber is CC-only; thread is Carlos-owned.
3. `1a2b27876ef2bfe7` — CajamarTec, 12/26 19:01:26Z: Kleber is not a participant; commercial qualification, route to Carlos/Commercial.
4. `1a2a87ddd9b9d865` — Airbnb `express@`, 12/26 15:33:23Z: reservation/pre-approval status notifications; no human reply needed.
5–6. `1a2b2e91a5a8e899` (Samsung, 12/26 15:12:30Z) and `1a2b3df5d3755021` (Samsung, 12/26 19:41:28Z) — marketing promos.
7. `1a2b5133e7ba1107` — Instagram recap notification, 12/27 01:17:46Z.
8–9. `1a2b2d46ad469a27` / `1a2b2d4a6dc91b7c` — Google Calendar automation digests, 12/26 14:49:54Z / 14:50:09Z.

## Backlog (unchanged from 10:00Z; no new Kleber reply)

- Airbnb guest inquiries (5, from 12/25, 24h windows expired): Ana Laura Canale `1a2af8ad934159e8`, Fernanda `1a2af30c91d75b17`, Denise `1a2aeebb3e82030f`, Sthefany `1a2ae2d05e87a098`, Mariana `1a2acfc92fcf7970`. Owner: Airbnb/property ops; respond through Airbnb, not email.
- Bounces (8, hygiene, never replies): Astral Cloud, Aletech, Novisistemas, Nexfar, Biofibra, ComandosVR, Aciel, Infonet-ISP. Owner: list hygiene / retry later.
- Auto-acks (2): Conceito (above) and FL Tecnologia `1a2af2a0e52b9b6a` (12/25 21:45:03Z, auto-reply "não há necessidade de respondê-la").
- Carlos-owned external threads (2): AMM and CajamarTec.
- New this cycle, not replies (no action): Hemmersbach signature reminder (contract signature status unverified), Airbnb 5-star review, ChatGPT digest (only repeats a CI failure).
- No new thread in the 10:00:44Z→13:01Z interval.

## Manual actions

None. No email sent, no ledger append in this run, no reply sent or logged.

## Verification

- Loop report JSON parsed, exit 0, all counters 0, `errors: []`.
- Ledger state unchanged (sha256 / lines before == after):
  - `lead-crm/ceo_outreach_ledger.jsonl` — `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, 23 lines
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 lines
  - `lead-crm/outreach_sent_history.jsonl` — `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 line
- `grep -c followup_sent` across the three ledgers: 0 / 0 / 0 (by design; manual sends are logged with `status: sent`).
- Script integrity: 235 lines, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` on disk and equal to `git show HEAD:automation/scripts/reply_followup_loop.py`.
- `git branch --show-current`: `deliver-homepage-sanity-20261114`.
- Every window paginated to `nextPageToken` empty; the 4h/3h id diff is 0 missing and 24 extras confined to ≤09:57:20Z; candidate threads re-dumped with `internalDate` and length asserted per thread; classification uses full thread headers, not list order.
- Pre-existing dirty/untracked files (`automation/lead_forge.py` modified, `outreach-send-log.jsonl` modified, scan/cache JSONs) left untouched; only explicit report/tracker paths staged.

## Post-mortem

- What worked: the 4h window caught the boundary gap the 3h window would have missed (24 messages, 09:17–09:57Z) and every one of them was already accounted for by the 10:00Z enumeration, so the zero is corroborated rather than assumed; all 9 candidates re-read with their original timestamps; no external inbound in 54 unique threads.
- What could be better: the loop still has no Gmail read path, so `reply_signals_found` remains a label count. The incremental window logic is still duplicated between the script and the scratch scan scripts, and a moving window needs the explicit 4h/3h id reconciliation used here. A future improvement: let the loop read Gmail threads, classify last-message author/references before sending, and carry a watermark instead of re-scanning 24h.

## Delivery

- This report is committed on `deliver-homepage-sanity-20261114` by explicit path.
- Its SHA is appended to `automation/.cron_last_commit_tracker` (full) and `/Users/miami2/zion.app/.cron_last_commit_tracker` (full), followed by a `chore(sync): tracker sync reply-followup ...` commit.
- Push is fast-forward only after re-reading `git ls-remote` immediately before it (a concurrent sanity job committed at 13:00Z).
- Four-way check after push: local HEAD == branch tip == `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` == GitHub API.