# Reply-followup loop — run report 20261220T1001Z

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit code: 0
- run_id: 20261220-100158
- ts: 2026-12-20T10:01:58.504017+00:00

## Counters

| metric | value |
|---|---|
| reply_signals_found | 3 |
| send_attempted | 0 |
| send_succeeded | 0 |
| send_failed | 0 |
| selected | [] |
| errors | [] |

## Signals and why each was masked

All three are outbound self-records with status `already_sent_ceo_reply` in
`outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (2026-07-12):

1. `tsit-quotes/rimpy` — subject "Re: //A21072705//Need AMC price - Moscow", `from` kleber@ziontechgroup.com.
2. `homer-contact` — subject "Re: Re: Oportunidade para homer.com.br: Remote Workforce Enablement", `from` kleber@ziontechgroup.com.
3. `kleber@ziontechgroup.com` — subject "Re: NORMA | SPECIFICATION SUPERMARKET — Automation + AI pilots / performance guarantee", self-addressed.

Each is present in `sent_map` because `_load_jsonl_sent_emails()` loads the same
signal ledger into the dedupe map (self-referential dedupe). Every candidate is
therefore skipped by construction; `send_attempted` stays 0. No message_id was
produced and no `followup_sent` entry was written.

## Structural defect (unchanged since references/reply-followup-loop-20261216.md)

The signal ledger is also treated as proof of outbound sends, and the detector
matches any status/body containing "reply" without checking direction. Fix
pattern: separate inbound signal ledgers from send ledgers, build the dedupe map
only from `status == sent`/`followup_sent`, add a `--dry-run` mode, and require a
proof `message_id` before writing `followup_sent`.

## Detection misses in this run

- `john@tsit.com` / `already_replied_in_thread` — `\breplied\b` does not match
  across `_` (underscore is a word char), so the signal is not even extracted.
- `api@heygen.com` / `draft_ceo_reply` — the flag lives in `action`, not
  `status`/`label`, so it is never read.
- `rsingh@solyssey.com` / `decision: no_reply`, `to_addr` list — script reads
  `to`, not `to_addr`; and `no_reply` is not a reply.

## Post-run verification

- Ledger line counts (before = after): hot_followup_reply_ledger 11,
  outreach_sent_history 1, ceo_outreach_ledger 5 (total 17).
- Ledger sha256 (before = after):
  - hot_followup_reply_ledger: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
  - outreach_sent_history: `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  - ceo_outreach_ledger: `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`
- `followup_sent` entries: 0 (grep across all three ledgers).
- `automation/reports/body-*.txt`: 0.
- Script sha256: `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7` (unchanged, 210 lines / 7415 B).
- JSON report sha256: `8419ba9f12a70dde5198fa570b9858cff5f4592f61a79da60880a359009cf27b`.

## Gmail window (independent check; the loop does not read Gmail)

- `gog gmail ls newer_than:7d -j --max=100` paginated: 1,200 threads across 12
  pages before the API hit `403 rateLimitExceeded` (Queries quota). No genuine
  human reply from any tracked outreach target.
- Non-bot external Re:/outbound items were unrelated: Tiago Oliveira/INGRAM
  (new opportunity), Adriana Ferreira/TRE-SP (formal bid registration), Mick
  Barry (greeting), plus auto-receivers (Sanctis "Férias coletivas", Aferitec,
  Symmetry, biasetec vacation notices).
- Metainox <vendas@metainox.com.br> "Ausência Temporária" (2026-12-20 05:50Z) is
  an out-of-office notice: vacation 21/12/2026–04/01/2027, return 05/01/2027.
  Not a sales reply; no follow-up sent, and none before 05/01/2027.
- A DSN bounce (`mailer-daemon`, 03:58Z) and Duolingo marketing (04:01Z) are not replies.
- The loop has no Gmail path; this is a cross-check only.

## Delivery / git state

- At run start: HEAD `f7dfc93c63` == `origin/deliver-homepage-sanity-20261114` ==
  `git ls-remote` `f7dfc93c63`, 0 ahead / 0 behind.
- Working tree pre-existing dirty: `M outreach-send-log.jsonl` (concurrent outreach
  sends) plus untracked probe/report files; this run touched none of them.
- Commit `57a53571ce` ("chore(reply-followup): run report 20261220T1001Z — 3 signals, 0 sends (no-op)")
  pushed `f7dfc93c63..57a53571ce` on `deliver-homepage-sanity-20261114`.
- Verified local == origin == ls-remote == GitHub API = `57a53571ce76689a49e2f601c6235ed0c385f230`,
  0 ahead / 0 behind after push.
- `.cron_last_commit_tracker` unchanged (homepage-sanity tracker only).
- Delivery: final cron response (Telegram destination 8435383377).