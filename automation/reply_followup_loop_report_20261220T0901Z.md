# Reply-followup loop — run report 20261220T0901Z

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit code: 0
- run_id: 20261220-090148
- ts: 2026-12-20T09:01:48.429204+00:00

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
2. `homer-contact` — subject "Re: Re: Oportunidade para homer.com.br...", `from` kleber@ziontechgroup.com.
3. `kleber@ziontechgroup.com` — subject "Re: NORMA | SPECIFICATION SUPERMARKET...".

Each is present in `sent_map` because `_load_jsonl_sent_emails()` loads the same
signal ledger into the dedupe map (self-referential dedupe). Every candidate is
therefore skipped by construction; `send_attempted` stays 0.

Structural defect (unchanged since references/reply-followup-loop-20261216.md):
the signal ledger is also treated as proof of outbound sends, and the detector
matches any status/body containing "reply" without checking direction.

Detection misses in this run:
- `john@tsit.com` / `already_replied_in_thread` — `\breplied\b` does not match
  across `_` (underscore is a word char), so the signal is not even extracted.
- `api@heygen.com` / `draft_ceo_reply` — the flag lives in `action`, not
  `status`/`label`, so it is never read.
- `rsingh@solyssey.com` / `decision: no_reply`, `to_addr` list — script reads
  `to`, not `to_addr`; and `no_reply` is not a reply.

## Gmail window (independent check; the loop does not read Gmail)

- `gog gmail ls newer_than:14d -j`: 10 threads. 2 are GitHub notifications,
  1 is Metainox `vendas@metainox.com.br` / "Ausência Temporária"
  (2026-12-20 08:50Z, UNREAD/INBOX), and the remaining 7 are SENT or older
  outreach.
- Metainox thread body: collective vacation 21/12/2026–04/01/2027, return
  05/01/2027, holiday greeting. It is an out-of-office notice, not a sales
  reply — no follow-up was sent, and none should be sent before 05/01/2027.
- The thread is absent from `discovered_leads.json`, both `lead-crm` ledgers and
  the hot-followup ledger, i.e. the loop has no path to it at all.

## Post-run verification

- Ledger line counts (before = after): hot_followup_reply_ledger 11,
  outreach_sent_history 1, ceo_outreach_ledger 5 (total 17).
- Ledger sha256 unchanged: `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`
  (hot_followup_reply_ledger); `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`
  (outreach_sent_history); `6986a8421893666a6b1d0fe5f11598effbe70d102b14ac031a091aa9999ab141`
  (ceo_outreach_ledger).
- `followup_sent` entries: 0.
- `automation/reports/body-*.txt`: 0.
- Script sha256: `700bb77703185416ca705dc626578ce4add3077d543a41cb5c6d9bd362ac7ee7`
  (unchanged, 210 lines / 7415 B).
- JSON report sha256: `b4f71786629c0f04b4c5e64194c078b5db5230c42c5a628ce522c079b1c14828`.
- Working tree: pre-existing dirty/untracked (~206 entries, incl.
  `M outreach-send-log.jsonl` and probe scripts); the run touched none of them.

## Delivery / git state

- Commit `77ad146474` ("chore(reply-followup): run report 20261220T0901Z — 3 signals, 0 sends (no-op)") on `deliver-homepage-sanity-20261114`.
- First push was rejected: the branch had moved to `498a7aed94` ("chore(sanity): tracker sync 2026-12-20T0901Z") while the run was in flight. Rebased onto it (`git rebase --autostash`, no force), then pushed `498a7aed94..77ad146474`.
- Verified local == origin == ls-remote == GitHub API = `77ad146474ea30ec607c18a536835ab9107497f6`.
- `.cron_last_commit_tracker` unchanged (homepage-sanity tracker only).
