# Reply-followup loop — 2026-12-27T11:00Z

## Command / exit / JSON

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`automation/reports/reply-followup-loop-latest.json`, run_id `20261227-110108`, ts `2026-12-27T11:01:08Z`):

```json
{"ts": "2026-12-27T11:01:08.066535+00:00", "run_id": "20261227-110108", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Why the ledger shows 0 (and why that is not proof)

`reply_signals_found=0` comes only from three blind ledgers; the script has no Gmail read path.

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, all non-reply statuses (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `no_reply`, `draft_ceo_reply`), last row 2026-07-12.
- `lead-crm/outreach_sent_history.jsonl` — 1 line, one 2026-07-07 send row.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 lines: 21 `status: sent` manual sends (latest 2026-12-26T11:14:40Z, SimTax) + 2 marker rows. No inbound-reply status row.

Therefore 0 here is a ledger-label result, not evidence of no replies. Independent Gmail scans below cover the window.

## Independent Gmail scan (read-only)

All scans use `gog gmail messages list -j --max 400` with pagination until `nextPageToken` empty; candidates are re-fetched with `gog gmail threads get -a kleber@ziontechgroup.com <threadId> -j` and ordered by parsed `Date`/internalDate, not list order.

- `newer_than:1h` (09:59Z–11:02Z): **11 messages, 11 threads, 0 candidate threads**, `nextPageToken` empty.
- `newer_than:2h` (09:02Z–11:02Z): **35 messages, 30 threads, 0 candidate threads**, `nextPageToken` empty. Manual review of all 30 thread last messages: 19 GitHub bot notifications (kilo-code-bot / github-actions), 9 Carlos Alcatrão outbound prospect emails (efigesistemas, demander, sgasoft, odoo360, priorizatec, agr-sistemas, gwsistemas, paethus, salttecnologia), 1 Kleber GitHub notification, 1 ChatGPT `[Task Update]` digest. No Kleber-directed external inbound.
- `newer_than:24h` at 11:00Z (26/12 11:02Z → 27/12 11:02Z): **338 messages, 285 threads, 9 candidate threads**, `nextPageToken` empty. The candidate set is identical to the 10:00Z scan (348/295/9): the 1-hour window shift removed 10 older messages and added none after 10:00Z. The nine are:
  1. Samsung — `Comece 2027 cuidando mais de você` (newsletter).
  2. Samsung — `Papai Noel te deu só mais essa chance` (newsletter).
  3. Armando Mouaness / AMM Solutions — `Re: Zion | Consulta urgente de suporte IBM Storwize V7000 no RJ`, 2026-12-26T12:33:13Z, 5 messages, addressed to `carlos@ziontechgroup.com` (Kleber only in Cc). Last message is an acknowledgment quoting Carlos; Carlos owns the thread after 26/12 02:30Z.
  4. Google Calendar — weekly market/competitor radar notification.
  5. Google Calendar — daily CEO-ops checkpoint notification.
  6. Airbnb — `RE: Pré-aprovação para Casa com 5 suítes na Riviera de São Lourenço., 16–20 de jan.`, 2026-12-26T15:33:23Z, 6 messages; last snippet is a reservation confirmation (`Denise Responsável pela reserva Ok`). Transactional Airbnb notification, not a reply request.
  7. CajamarTec — `Re: CajamarTec e Zion | qualificação para visitas avulsas de TI`, 2026-12-26T19:01:26Z, 8 messages, addressed to `carlos@ziontechgroup.com` (Kleber only in Cc). Commercial qualification; Carlos-owned.
  8. Instagram — posts recaps notification.
  9. Conceito Tecnologia — helpdesk auto-ack `Recebido … protocolo Nº 40816`, 2026-12-27T04:44:26Z, 1 message, addresses only `kleber@`; acknowledges Kleber's 2026-12-27T01:43:29Z proposal, no new question or commercial/phone decision.

### Backlog reconciliation

The 09:00Z 48h scan (`newer_than:2d`, 985 messages / 235 external threads / 43 classified / 17 backlog / 26 closed) remains the authoritative backlog snapshot; this run's 24h scan reproduces its 9 recent candidates and its 2h scan shows no new external last message and no Kleber/Carlos outbound that would answer a backlog item in 09:02–11:02Z. Backlog unchanged: **17 actionable by owner, no Kleber reply sent**:

1. **Airbnb guest inquiries (5)** — Ana Laura Canale (27 Feb–1 Mar 2027), Fernanda (4–6 Jun 2027), Denise (16–20 Jan 2027), Sthefany (1–5 Sep 2027), Mariana (7–11 Sep 2027); single-message `automated@airbnb.com` notifications dated 2026-12-25, 24h windows expired 12/26. Owner: Airbnb/property ops; respond through Airbnb, not email. (The Denise reservation confirmation seen in this run is the same case.)
2. **Bounces (8)** — Astral Cloud (454 relay denied, final 26/12 21:06:41Z), Aletech (timeout, final 26/12 08:38:58Z), Novisistemas (550 invalid), Nexfar (550 invalid), Biofibra (451 full, final 25/12 23:51:55Z), ComandosVR (550 invalid), Aciel (554 relay denied, final 25/12 12:39:52Z), Infonet-ISP (550 invalid). Owner: list hygiene / retry later; no send.
3. **Auto-acks (2)** — Conceito Tecnologia protocolo 40816 (27/12 04:44:26Z) and FL Tecnologia auto-reply `não há necessidade de respondê-la` (25/12 21:45:03Z). Not replies; no send.
4. **External thread owned by Carlos (2)** — CajamarTec (last 26/12 19:01:26Z) and AMM Solutions (last 26/12 12:33:13Z, acknowledgment). Kleber is not the owner; route to Carlos/Commercial; no Kleber send.

Verified closed / no action: 26 items from the 09:00Z scan (Airbnb transactional 6, internal 6, marketing 14), including the Jan Nielsen and Rohan Krishna threads closed by Kleber's own messages, and the FoxTI Carlos-owned thread.

## Manual actions

None. No email sent, no ledger append in this run.

## Verification

- Loop report JSON parsed, exit 0, all counters 0, `errors: []`.
- Ledger state unchanged (sha256 / lines before == after):
  - `lead-crm/ceo_outreach_ledger.jsonl` — `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, 23 lines
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 lines
  - `lead-crm/outreach_sent_history.jsonl` — `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 line
- `grep -c followup_sent` across the three ledgers: 0 / 0 / 0 (by design; manual sends are logged with `status: sent`).
- Script integrity: 235 lines, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` on disk and equal to `git show HEAD:automation/scripts/reply_followup_loop.py`.
- Every scan window single or fully paginated with `nextPageToken` empty; thread classification uses full thread bodies and `internalDate`, not list order.
- `git branch --show-current`: `deliver-homepage-sanity-20261114`.
- Pre-existing dirty/untracked files (`automation/lead_forge.py` modified, `outreach-send-log.jsonl` modified, scan/cache JSONs) left untouched; only explicit report/tracker paths staged.

## Post-mortem

- What went well: exact command run; exit 0; the 24h scan reproduced every known candidate with original timestamps, so the zero is corroborated rather than assumed; the 2h enumeration is message-by-message and shows only bot/Carlos outbound; window pagination proven complete on all three sizes; ledger shas unchanged before/after.
- What could be better: the loop still has no Gmail read path, so `reply_signals_found` remains a label count. The incremental helper scripts are scratch files outside `automation/reports/` and are not committed; the scan logic is duplicated between them. A future improvement would let the loop read Gmail threads and classify last-message author/in-reply-to before sending, and would let the report be generated from the scan instead of hand-written.

## Delivery

- This report is committed on `deliver-homepage-sanity-20261114` by explicit path.
- Its full SHA is appended to `automation/.cron_last_commit_tracker` (full) and `/Users/miami2/zion.app/.cron_last_commit_tracker` (full), followed by a `chore(sync): tracker sync reply-followup 20261227T1100Z` commit.
- Push is fast-forward only after re-reading `git ls-remote` immediately before it (concurrent sanity jobs have committed at 10:30Z and 11:00Z).
- Four-way check after push: local HEAD == branch tip == `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` == GitHub API.